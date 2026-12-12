"""Authenticated API for the form studio: workspaces, forms, settings, results, contacts, automations."""
import secrets

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import (
    ActivityEntry, Automation, Contact, Form, FormResponse, User, UserSettings, Workspace, now_ms, utcnow,
)
from ..schemas.auth import UserOut
from ..schemas.studio import (
    AutomationIn, AutomationPatch, BulkResponses, ContactIn, ContactPatch, FormCreate, FormSave, IdList, SettingsIn, SlugIn,
    ThemesIn, WorkspaceIn, WorkspaceRename,
)
from ..services.form_content import clean_content, publish_problem
from ..services.question_sync import sync_questions
from ..services.serialize import (
    activity_out, automation_out, contact_out, form_out, response_out, workspace_out,
)

router = APIRouter(prefix="/studio", tags=["studio"])

MAX_FORMS = 200
MAX_WORKSPACES = 20
MAX_AUTOMATIONS = 100
MAX_RESPONSES_LOADED = 10_000

DEFAULT_PREFS = {"product": True, "tips": True, "newsletter": False}


def default_org(name: str, email: str) -> dict:
    return {
        "name": name,
        "plan": "plus",
        "members": [{"id": "m" + secrets.token_hex(6), "email": email, "role": "owner"}],
        "brandKit": {
            "name": "Brand kit", "font": "var(--font-dm-sans), system-ui, sans-serif",
            "background": "#3b1f4d", "question": "#ffffff", "answer": "#e4bdf7",
            "button": "#e4bdf7", "buttonText": "#3b1f4d",
        },
        "billing": {"name": "", "email": email, "address": ""},
    }


# ---- ownership helpers: someone else's data looks exactly like missing data (404) ----
def owned_form(db: Session, user: User, ref: str) -> Form:
    form = db.scalar(select(Form).where(Form.ref == ref, Form.user_id == user.id))
    if form is None:
        raise HTTPException(404, "Form not found")
    return form


def owned_workspace(db: Session, user: User, ws_id: str) -> Workspace:
    ws = db.scalar(select(Workspace).where(Workspace.id == ws_id, Workspace.user_id == user.id))
    if ws is None:
        raise HTTPException(404, "Workspace not found")
    return ws


def _settings(db: Session, user: User) -> UserSettings:
    s = db.get(UserSettings, user.id)
    if s is None:
        s = UserSettings(user_id=user.id, org=default_org(f"{user.name}'s organization", user.email), prefs=dict(DEFAULT_PREFS), themes=[])
        db.add(s)
        db.flush()
    return s


def _live(db: Session, user: User) -> dict:
    """Data that changes while the owner has the page open (new responses, contacts, ...)."""
    forms = db.execute(select(Form.id, Form.ref, Form.views).where(Form.user_id == user.id, Form.ref.is_not(None))).all()
    ref_by_id = {r.id: r.ref for r in forms}
    resp = db.scalars(
        select(FormResponse).where(FormResponse.form_id.in_(ref_by_id)).order_by(FormResponse.started_at.desc()).limit(MAX_RESPONSES_LOADED)
    ).all() if ref_by_id else []
    return {
        "views": {r.ref: r.views or 0 for r in forms},
        "responses": [response_out(r, ref_by_id[r.form_id]) for r in resp],
        "contacts": [contact_out(c) for c in db.scalars(select(Contact).where(Contact.user_id == user.id).order_by(Contact.created_at.desc()))],
        "automations": [automation_out(a) for a in db.scalars(select(Automation).where(Automation.user_id == user.id))],
        "activity": [activity_out(a) for a in db.scalars(select(ActivityEntry).where(ActivityEntry.user_id == user.id).order_by(ActivityEntry.id.desc()).limit(200))],
    }


@router.get("/bootstrap")
def bootstrap(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = _settings(db, user)
    if not db.scalar(select(func.count()).select_from(Workspace).where(Workspace.user_id == user.id)):
        db.add(Workspace(id="ws" + secrets.token_hex(8), user_id=user.id, name="My workspace"))
    db.commit()
    forms = db.scalars(select(Form).where(Form.user_id == user.id, Form.ref.is_not(None)).order_by(Form.updated_at.desc())).all()
    return {
        "user": UserOut.model_validate(user),
        "org": s.org, "prefs": s.prefs or DEFAULT_PREFS, "themes": s.themes or [],
        "workspaces": [workspace_out(w) for w in db.scalars(select(Workspace).where(Workspace.user_id == user.id).order_by(Workspace.created_at))],
        "forms": [form_out(f) for f in forms],
        **_live(db, user),
    }


@router.get("/live")
def live(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _live(db, user)


# ---- settings / themes ------------------------------------------------------------
@router.put("/settings")
def save_settings(body: SettingsIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = _settings(db, user)
    if body.org is not None:
        s.org = body.org.model_dump()
    if body.prefs is not None:
        s.prefs = body.prefs.model_dump()
    db.commit()
    return {"org": s.org, "prefs": s.prefs}


@router.put("/themes")
def save_themes(body: ThemesIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = _settings(db, user)
    s.themes = [t.model_dump(exclude_none=True) for t in body.themes]
    db.commit()
    return {"themes": s.themes}


# ---- workspaces -------------------------------------------------------------------
@router.post("/workspaces", status_code=201)
def create_workspace(body: WorkspaceIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if db.scalar(select(func.count()).select_from(Workspace).where(Workspace.user_id == user.id)) >= MAX_WORKSPACES:
        raise HTTPException(400, f"You can have up to {MAX_WORKSPACES} workspaces")
    ws = Workspace(id=body.id, user_id=user.id, name=body.name)
    db.add(ws)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "That id is already taken")
    return workspace_out(ws)


@router.patch("/workspaces/{ws_id}")
def rename_workspace(ws_id: str, body: WorkspaceRename, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ws = owned_workspace(db, user, ws_id)
    ws.name = body.name.strip() or ws.name
    db.commit()
    return workspace_out(ws)


@router.delete("/workspaces/{ws_id}", status_code=204)
def delete_workspace(ws_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ws = owned_workspace(db, user, ws_id)
    if db.scalar(select(func.count()).select_from(Workspace).where(Workspace.user_id == user.id)) < 2:
        raise HTTPException(400, "You need at least one workspace")
    for f in db.scalars(select(Form).where(Form.workspace_id == ws.id, Form.user_id == user.id)):
        db.delete(f)  # ORM delete also removes legacy questions; responses cascade in the DB
    db.delete(ws)
    db.commit()
    return Response(status_code=204)


# ---- forms ---------------------------------------------------------------------------
def _slug_for(db: Session, ref: str) -> str:
    base = ref.lower().replace("_", "-").replace("form-", "", 1)
    base = "".join(c for c in base if c.isalnum() or c == "-").strip("-")[:30] or "form"
    if len(base) < 3:
        base = f"form-{base}"
    slug = base
    while db.scalar(select(Form.id).where(Form.slug == slug)):
        slug = f"{base[:30]}-{secrets.token_hex(2)}"
    return slug


@router.post("/forms", status_code=201)
def create_form(body: FormCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    owned_workspace(db, user, body.workspace_id)
    if db.scalar(select(func.count()).select_from(Form).where(Form.user_id == user.id)) >= MAX_FORMS:
        raise HTTPException(400, f"You can have up to {MAX_FORMS} forms")
    if db.scalar(select(Form.id).where(Form.ref == body.id)):
        raise HTTPException(409, "That form id is already taken")
    content = clean_content(body.content)
    status = body.status
    if status == "published" and (err := publish_problem(content)):
        raise HTTPException(422, err)
    form = Form(
        user_id=user.id, ref=body.id, workspace_id=body.workspace_id, title=(body.title.strip() or "Untitled form")[:200],
        slug=_slug_for(db, body.id), status=status, content=content,
        published_at=utcnow() if status == "published" else None,
    )
    db.add(form)
    try:
        db.flush()
        sync_questions(db, form)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Could not create the form, please retry")
    return form_out(form)


@router.put("/forms/{ref}")
def save_form(ref: str, body: FormSave, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = owned_form(db, user, ref)
    content = clean_content(body.content)
    if body.status == "published" and (err := publish_problem(content)):
        raise HTTPException(422, err)
    if body.workspace_id and body.workspace_id != form.workspace_id:
        owned_workspace(db, user, body.workspace_id)
        form.workspace_id = body.workspace_id
    form.title = (body.title.strip() or "Untitled form")[:200]
    form.content = content
    if body.status == "published" and form.status != "published":
        form.published_at = form.published_at or utcnow()
    form.status = body.status
    form.updated_at = utcnow()
    db.flush()
    sync_questions(db, form)
    db.commit()
    return {"updatedAt": int(form.updated_at.timestamp() * 1000), "slug": form.slug}


@router.put("/forms/{ref}/slug")
def set_slug(ref: str, body: SlugIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = owned_form(db, user, ref)
    taken = db.scalar(select(Form.id).where(Form.slug == body.slug, Form.id != form.id))
    if taken:
        raise HTTPException(409, "That link ending is already taken")
    form.slug = body.slug
    db.commit()
    return {"slug": form.slug}


@router.delete("/forms/{ref}", status_code=204)
def delete_form(ref: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(owned_form(db, user, ref))
    db.commit()
    return Response(status_code=204)


# ---- responses -----------------------------------------------------------------------
@router.post("/forms/{ref}/responses/delete", status_code=204)
def delete_responses(ref: str, body: IdList, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = owned_form(db, user, ref)
    if body.ids:
        db.execute(delete(FormResponse).where(FormResponse.form_id == form.id, FormResponse.id.in_(body.ids)))
        db.commit()
    return Response(status_code=204)


@router.post("/forms/{ref}/responses/bulk")
def add_bulk_responses(ref: str, body: BulkResponses, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Used by the “add sample responses” button in the Results tab."""
    form = owned_form(db, user, ref)
    for r in body.responses:
        if db.get(FormResponse, r.id):
            continue
        db.add(FormResponse(
            id=r.id, form_id=form.id, started_at=r.startedAt, submitted_at=r.submittedAt, completed=r.completed,
            answers=r.answers, reached=r.reached, lang=r.lang, hidden=r.hidden, vars=r.vars,
            ending_id=r.endingId, duration_ms=r.durationMs, device=r.device,
        ))
    form.views = (form.views or 0) + body.extraViews
    db.commit()
    return {"views": form.views}


# ---- contacts ---------------------------------------------------------------------------
def _owned_contact(db: Session, user: User, cid: str) -> Contact:
    c = db.scalar(select(Contact).where(Contact.id == cid, Contact.user_id == user.id))
    if c is None:
        raise HTTPException(404, "Contact not found")
    return c


MAX_CONTACTS = 20_000


@router.post("/contacts", status_code=201)
def add_contact(body: ContactIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if db.scalar(select(func.count()).select_from(Contact).where(Contact.user_id == user.id)) >= MAX_CONTACTS:
        raise HTTPException(400, f"You can have up to {MAX_CONTACTS} contacts")
    key = body.email.lower()
    if db.scalar(select(Contact.id).where(Contact.user_id == user.id, Contact.email_key == key)):
        raise HTTPException(409, "A contact with this email already exists")
    c = Contact(
        id="ct" + secrets.token_hex(8), user_id=user.id, email=body.email, email_key=key,
        name=body.name.strip(), phone=body.phone.strip(), company=body.company.strip(), form_ref="", tags=[],
    )
    db.add(c)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "A contact with this email already exists")
    return contact_out(c)


@router.patch("/contacts/{cid}")
def update_contact(cid: str, body: ContactPatch, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    c = _owned_contact(db, user, cid)
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(c, k, v)
    db.commit()
    return contact_out(c)


@router.delete("/contacts/{cid}", status_code=204)
def delete_contact(cid: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(_owned_contact(db, user, cid))
    db.commit()
    return Response(status_code=204)


# ---- automations ---------------------------------------------------------------------------
def _owned_automation(db: Session, user: User, aid: str) -> Automation:
    a = db.scalar(select(Automation).where(Automation.id == aid, Automation.user_id == user.id))
    if a is None:
        raise HTTPException(404, "Automation not found")
    return a


@router.post("/automations", status_code=201)
def create_automation(body: AutomationIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if db.scalar(select(func.count()).select_from(Automation).where(Automation.user_id == user.id)) >= MAX_AUTOMATIONS:
        raise HTTPException(400, f"You can have up to {MAX_AUTOMATIONS} automations")
    if body.formId:
        owned_form(db, user, body.formId)
    a = Automation(
        id=body.id, user_id=user.id, name=body.name, enabled=body.enabled, form_ref=body.formId,
        condition_ref=body.conditionRef, condition_value=body.conditionValue, action=body.action,
        action_value=body.actionValue, runs=[],
    )
    db.add(a)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "That id is already taken")
    return automation_out(a)


@router.patch("/automations/{aid}")
def update_automation(aid: str, body: AutomationPatch, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    a = _owned_automation(db, user, aid)
    data = body.model_dump(exclude_unset=True)
    if data.get("formId"):
        owned_form(db, user, data["formId"])
    mapping = {"formId": "form_ref", "conditionRef": "condition_ref", "conditionValue": "condition_value", "actionValue": "action_value"}
    for k, v in data.items():
        setattr(a, mapping.get(k, k), v)
    db.commit()
    return automation_out(a)


@router.delete("/automations/{aid}", status_code=204)
def delete_automation(aid: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(_owned_automation(db, user, aid))
    db.commit()
    return Response(status_code=204)


@router.post("/activity/clear", status_code=204)
def clear_activity(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.execute(delete(ActivityEntry).where(ActivityEntry.user_id == user.id))
    db.commit()
    return Response(status_code=204)
