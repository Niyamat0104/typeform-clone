import secrets
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Form, Question, QuestionOption, User, utcnow   # replaces the old models import
from ..schemas.forms import FormCreate, FormDetail, FormOut, FormRename
from ..services.question_rules import publish_error

router = APIRouter(prefix="/forms", tags=["forms"])
MAX_FORMS_PER_USER = 200


def _owned(db: Session, user: User, form_id: int) -> Form:
    """Ownership check. Someone else's form looks exactly like a missing one (404)."""
    form = db.scalar(select(Form).where(Form.id == form_id, Form.user_id == user.id))
    if form is None:
        raise HTTPException(404, "Form not found")
    return form


def _new_slug(db: Session) -> str:
    for _ in range(5):
        slug = secrets.token_urlsafe(8)[:10]
        if not db.scalar(select(Form.id).where(Form.slug == slug)):
            return slug
    raise HTTPException(500, "Could not generate a link, please retry")


def _create(db: Session, user: User, title: str) -> Form:
    count = db.scalar(select(func.count()).select_from(Form).where(Form.user_id == user.id))
    if (count or 0) >= MAX_FORMS_PER_USER:
        raise HTTPException(400, f"You can have up to {MAX_FORMS_PER_USER} forms")
    form = Form(user_id=user.id, title=title, slug=_new_slug(db))
    db.add(form)
    db.commit()
    db.refresh(form)
    return form


@router.get("", response_model=list[FormOut])
def list_forms(
    q: str = Query("", max_length=100),
    sort: Literal["updated", "created", "title"] = "updated",
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(Form).where(Form.user_id == user.id)
    if q.strip():
        stmt = stmt.where(Form.title.icontains(q.strip(), autoescape=True))
    order = {"updated": Form.updated_at.desc(), "created": Form.created_at.desc(), "title": Form.title.asc()}
    return db.scalars(stmt.order_by(order[sort])).all()


@router.post("", response_model=FormOut, status_code=201)
def create_form(body: FormCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _create(db, user, body.title)


@router.patch("/{form_id}", response_model=FormOut)
def rename_form(form_id: int, body: FormRename, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = _owned(db, user, form_id)
    form.title = body.title
    db.commit()
    return form


@router.post("/{form_id}/duplicate", response_model=FormOut, status_code=201)
def duplicate_form(form_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    src = _owned(db, user, form_id)
    new = _create(db, user, f"{src.title} (copy)"[:200])
    new.questions = [
        Question(
            type=q.type, title=q.title, description=q.description, required=q.required,
            position=q.position, settings=dict(q.settings),
            options=[QuestionOption(label=o.label, position=o.position) for o in q.options],
        )
        for q in src.questions
    ]
    db.commit()
    db.refresh(new)
    return new


@router.post("/{form_id}/publish", response_model=FormOut)
def publish_form(form_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = _owned(db, user, form_id)
    if err := publish_error(form.questions):
        raise HTTPException(422, err)
    form.status = "published"
    form.published_at = form.published_at or utcnow()
    db.commit()
    return form


@router.post("/{form_id}/unpublish", response_model=FormOut)
def unpublish_form(form_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = _owned(db, user, form_id)
    form.status = "draft"
    db.commit()
    return form


@router.delete("/{form_id}", status_code=204)
def delete_form(form_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(_owned(db, user, form_id))
    db.commit()
    return Response(status_code=204)

@router.get("/{form_id}", response_model=FormDetail)
def get_form(form_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _owned(db, user, form_id)