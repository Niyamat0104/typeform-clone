"""Unauthenticated API for respondents: load a published form, send answers, shared report.

Nothing here exposes owner data. Writes are rate limited per IP, validated against the form's
own definition, and a response can only be changed by whoever knows its random id."""
import re
import time

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Form, FormResponse, now_ms
from ..ratelimit import limit
from ..schemas.studio import ResponseIn
from ..services.answers import validate_completion
from ..services.question_sync import sync_answers
from ..services.post_submit import process_completion, send_webhooks
from ..services.serialize import form_out, public_form_out, response_out

router = APIRouter(prefix="/public", tags=["public"])

_RID = re.compile(r"^[A-Za-z0-9_-]{16,40}$")
MAX_RESPONSE_BYTES = 300_000


def _published(db: Session, key: str) -> Form:
    """Find by public link ending first, then by form id. Drafts look like missing forms."""
    form = db.scalar(select(Form).where(Form.slug == key, Form.ref.is_not(None)))
    if form is None:
        form = db.scalar(select(Form).where(Form.ref == key))
    if form is None or form.status != "published":
        raise HTTPException(404, "Form not found")
    return form


@router.get("/forms/{key}", dependencies=[Depends(limit("pub-read", 240, 60))])
def get_form(key: str, db: Session = Depends(get_db)):
    return public_form_out(_published(db, key))


@router.post("/forms/{key}/view", status_code=204, dependencies=[Depends(limit("pub-view", 60, 60))])
def count_view(key: str, db: Session = Depends(get_db)):
    form = _published(db, key)
    db.execute(update(Form).where(Form.id == form.id).values(views=Form.views + 1))
    db.commit()


@router.put("/forms/{key}/responses/{rid}", dependencies=[Depends(limit("pub-write", 120, 60))])
def save_response(key: str, rid: str, body: ResponseIn, background: BackgroundTasks, db: Session = Depends(get_db)):
    if not _RID.match(rid):
        raise HTTPException(422, "Invalid response id")
    form = _published(db, key)
    closed_at = (form.content.get("settings") or {}).get("closeAt")
    if isinstance(closed_at, (int, float)) and closed_at < time.time() * 1000:
        raise HTTPException(403, "This form is closed")
    if len(body.model_dump_json()) > MAX_RESPONSE_BYTES:
        raise HTTPException(413, "Response is too large")

    resp = db.get(FormResponse, rid)
    if resp is not None and resp.form_id != form.id:
        raise HTTPException(404, "Response not found")
    if resp is not None and resp.completed:
        raise HTTPException(409, "This response was already submitted")

    started = body.startedAt if body.startedAt and 0 < body.startedAt <= now_ms() + 60_000 else now_ms()
    if resp is None:
        resp = FormResponse(id=rid, form_id=form.id, started_at=started)
        db.add(resp)
    page_ids = {p.get("id") for p in form.content.get("pages", [])}
    resp.reached = [p for p in body.reached if p in page_ids]
    resp.lang = body.lang
    resp.device = body.device
    resp.hidden = {k[:60]: v[:500] for k, v in list(body.hidden.items())[:50]}
    resp.vars = body.vars
    fields = {f["id"] for p in form.content.get("pages", []) for f in p.get("fields", [])}

    if body.completed:
        resp.answers = validate_completion(form.content, body.answers, resp.reached)
        end_ids = {e.get("id") for e in form.content.get("endings", [])}
        resp.ending_id = body.endingId if body.endingId in end_ids else None
        resp.completed = True
        resp.submitted_at = now_ms()
        resp.duration_ms = max(0, resp.submitted_at - resp.started_at)
        db.flush()
        sync_answers(db, form, resp)
        jobs = process_completion(db, form, resp)
        db.commit()
        background.add_task(send_webhooks, form.user_id, form.ref or "", jobs)
    else:
        resp.answers = {k: v for k, v in body.answers.items() if k in fields}
        db.flush()
        sync_answers(db, form, resp)
        db.commit()
    return {"ok": True, "completed": resp.completed}


@router.get("/report/{key}", dependencies=[Depends(limit("pub-report", 60, 60))])
def shared_report(key: str, db: Session = Depends(get_db)):
    form = _published(db, key)
    if not (form.content.get("settings") or {}).get("reportShared"):
        raise HTTPException(404, "Report not found")
    rows = db.scalars(
        select(FormResponse).where(FormResponse.form_id == form.id).order_by(FormResponse.started_at.desc()).limit(5000)
    ).all()
    out = public_form_out(form)
    out["views"] = form.views or 0
    return {"form": out, "responses": [response_out(r, form.ref or "") for r in rows]}
