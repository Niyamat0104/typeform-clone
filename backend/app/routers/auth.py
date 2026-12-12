import secrets
from datetime import timedelta

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import get_current_user
from ..models import RefreshToken, User, utcnow
from ..ratelimit import limit
from ..schemas.auth import (
    AuthOut, ChangePasswordIn, ConsentIn, LoginIn, OnboardingIn, ProfileIn, SignupIn, UserOut,
)
from ..security import (
    burn_verify,
    create_access_token,
    hash_password,
    hash_token,
    needs_rehash,
    new_refresh_token,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])

COOKIE_NAME = "refresh_token"
COOKIE_PATH = "/api/v1/auth"
REUSE_GRACE_SECONDS = 10  # tolerate two near-simultaneous refreshes (e.g. two tabs)


def _set_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        COOKIE_NAME,
        token,
        max_age=settings.refresh_token_days * 86400,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path=COOKIE_PATH,
    )


def _clear_cookie(response: Response) -> None:
    response.delete_cookie(
        COOKIE_NAME,
        path=COOKIE_PATH,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )


def _reject(detail: str, clear: bool = True) -> JSONResponse:
    res = JSONResponse({"detail": detail}, status_code=401)
    if clear:
        _clear_cookie(res)
    return res


def _revoke_family(db: Session, family_id: str) -> None:
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=utcnow())
    )
    db.commit()


def _issue_session(
    db: Session,
    user: User,
    request: Request,
    response: Response,
    family_id: str | None = None,
) -> AuthOut:
    raw = new_refresh_token()
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(raw),
            family_id=family_id or secrets.token_hex(16),
            expires_at=utcnow() + timedelta(days=settings.refresh_token_days),
            user_agent=(request.headers.get("user-agent") or "")[:255],
        )
    )
    db.commit()
    _set_cookie(response, raw)
    return AuthOut(
        access_token=create_access_token(user.id),
        expires_in=settings.access_token_minutes * 60,
        user=UserOut.model_validate(user),
    )


@router.post("/signup", response_model=AuthOut, status_code=201, dependencies=[Depends(limit("signup", 10, 60))])
def signup(
    body: SignupIn,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    email = body.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "An account with this email already exists")

    user = User(email=email, name=body.name, password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:  # two signups racing on the same email
        db.rollback()
        raise HTTPException(409, "An account with this email already exists")
    return _issue_session(db, user, request, response)


@router.post("/login", response_model=AuthOut, dependencies=[Depends(limit("login", 20, 60))])
def login(
    body: LoginIn,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    email = body.email.lower()
    bad_credentials = HTTPException(401, "Incorrect email or password")
    user = db.scalar(select(User).where(User.email == email))

    if user is None or not user.is_active:
        burn_verify(body.password)
        raise bad_credentials

    if user.locked_until and user.locked_until > utcnow():
        raise HTTPException(429, "Too many failed attempts. Please try again in a few minutes.")

    if not verify_password(body.password, user.password_hash):
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= settings.max_failed_logins:
            user.locked_until = utcnow() + timedelta(minutes=settings.lockout_minutes)
            user.failed_login_attempts = 0
        db.commit()
        raise bad_credentials

    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(body.password)
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = utcnow()
    db.commit()
    return _issue_session(db, user, request, response)


@router.post("/refresh", response_model=AuthOut)
def refresh(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    refresh_token: str | None = Cookie(default=None, alias=COOKIE_NAME),
):
    if not refresh_token:
        return _reject("Not authenticated", clear=False)

    row = db.scalar(
        select(RefreshToken).where(RefreshToken.token_hash == hash_token(refresh_token))
    )
    if row is None:
        return _reject("Session expired")

    if row.revoked_at is not None:
        # An already-used token came back. Inside the grace window it is a benign
        # race; outside it we assume theft and kill the whole family.
        if utcnow() - row.revoked_at > timedelta(seconds=REUSE_GRACE_SECONDS):
            _revoke_family(db, row.family_id)
            return _reject("Session expired")
        return _reject("Session expired", clear=False)

    if row.expires_at < utcnow():
        return _reject("Session expired")

    user = db.get(User, row.user_id)
    if user is None or not user.is_active:
        return _reject("Session expired")

    row.revoked_at = utcnow()  # rotate: the old token is single-use
    return _issue_session(db, user, request, response, family_id=row.family_id)


@router.post("/logout", status_code=204)
def logout(
    db: Session = Depends(get_db),
    refresh_token: str | None = Cookie(default=None, alias=COOKIE_NAME),
):
    if refresh_token:
        row = db.scalar(
            select(RefreshToken).where(RefreshToken.token_hash == hash_token(refresh_token))
        )
        if row:
            _revoke_family(db, row.family_id)
    res = Response(status_code=204)
    _clear_cookie(res)
    return res


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


TERMS_VERSION = "2026-12"


@router.post("/consent", response_model=UserOut)
def accept_consent(
    body: ConsentIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not body.accept_terms:
        raise HTTPException(400, "You must accept the terms to continue")
    user.terms_accepted_at = utcnow()
    user.terms_version = TERMS_VERSION
    user.marketing_emails = body.marketing_emails
    user.personalization = body.personalization
    user.data_enrichment = body.data_enrichment
    db.commit()
    return user

@router.post("/onboarding", response_model=UserOut)
def complete_onboarding(
    body: OnboardingIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not user.terms_accepted_at:
        raise HTTPException(403, "Accept the terms first")
    user.onboarding_purpose = body.purpose
    user.onboarding_goal = body.goal
    user.onboarding_completed_at = utcnow()
    db.commit()
    return user


@router.patch("/me", response_model=UserOut)
def update_profile(
    body: ProfileIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if body.name is not None:
        user.name = body.name
    if body.email is not None and body.email.lower() != user.email:
        # changing the login email needs the current password
        if not body.current_password or not verify_password(body.current_password, user.password_hash):
            raise HTTPException(403, "Enter your current password to change your email")
        new = body.email.lower()
        if db.scalar(select(User).where(User.email == new, User.id != user.id)):
            raise HTTPException(409, "An account with this email already exists")
        user.email = new
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with this email already exists")
    return user


@router.post("/change-password", response_model=AuthOut)
def change_password(
    body: ChangePasswordIn,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(403, "Your current password is incorrect")
    user.password_hash = hash_password(body.new_password)
    # sign out every other device, then start a fresh session on this one
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=utcnow())
    )
    db.commit()
    return _issue_session(db, user, request, response)
