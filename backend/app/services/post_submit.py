"""Work that happens when a response is completed: contacts, automations, integrations."""
import json
import secrets
import time
from datetime import datetime, timezone

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import SessionLocal
from ..models import ActivityEntry, Automation, Contact, Form, FormResponse, now_ms
from .answers import answer_text
from .form_content import all_fields
from .safe_url import check_webhook_url


def _log(db: Session, user_id: int, form_ref: str, integration: str, note: str) -> None:
    db.add(ActivityEntry(user_id=user_id, form_ref=form_ref or "", integration=integration, note=note[:500], at=now_ms()))
    # keep the log bounded to the latest 200 entries per user
    ids = db.scalars(
        select(ActivityEntry.id).where(ActivityEntry.user_id == user_id).order_by(ActivityEntry.id.desc()).offset(200)
    ).all()
    if ids:
        db.query(ActivityEntry).filter(ActivityEntry.id.in_(ids)).delete(synchronize_session=False)


def _contact_info(content: dict, answers: dict) -> tuple[str, str, str, str]:
    email = name = phone = company = ""
    for f in all_fields(content):
        v = answers.get(f["id"])
        if not v:
            continue
        t = f.get("type")
        if t == "email" and isinstance(v, str):
            email = email or v
        elif t == "phone" and isinstance(v, str):
            phone = phone or v
        elif t == "contact_info" and isinstance(v, dict):
            email = email or str(v.get("email") or "")
            phone = phone or str(v.get("phone") or "")
            company = company or str(v.get("company") or "")
            name = name or " ".join(x for x in (v.get("firstName"), v.get("lastName")) if x)
        elif t == "short_text" and not name and "name" in str(f.get("title", "")).lower() and isinstance(v, str):
            name = v
    return email.strip()[:255], name.strip()[:200], phone.strip()[:60], company.strip()[:200]


def _payload(form: Form, resp: FormResponse) -> dict:
    return {
        "form": form.title,
        "submittedAt": datetime.now(timezone.utc).isoformat(),
        "answers": {f.get("title", f["id"]): answer_text(f, resp.answers.get(f["id"])) for f in all_fields(form.content)},
    }


def process_completion(db: Session, form: Form, resp: FormResponse) -> list[tuple[str, dict, str]]:
    """Runs inside the request. Returns webhook jobs (url, payload, note label) to send afterwards."""
    jobs: list[tuple[str, dict, str]] = []
    uid, ref = form.user_id, form.ref or ""
    email, name, phone, company = _contact_info(form.content, resp.answers)

    sync = (form.content.get("settings") or {}).get("syncContacts", True) is not False  # owner can switch it off
    if sync and email and "@" in email:
        key = email.lower()
        existing = db.scalar(select(Contact).where(Contact.user_id == uid, Contact.email_key == key))
        if existing:
            existing.name = existing.name or name
            existing.phone = existing.phone or phone
            existing.company = existing.company or company
        else:
            db.add(Contact(
                id="ct" + secrets.token_hex(8), user_id=uid, email=email, email_key=key, name=name,
                phone=phone, company=company, form_ref=ref, tags=[],
            ))
        db.flush()

    # per-form integrations (Connect tab)
    for key, cfg in (form.content.get("integrations") or {}).items():
        if not isinstance(cfg, dict) or cfg.get("enabled") != "true":
            continue
        if key == "webhooks" and cfg.get("url"):
            jobs.append((str(cfg["url"]), _payload(form, resp), f"integration:{key}"))
        else:
            target = cfg.get("target")
            _log(db, uid, ref, key, f"Simulated delivery of a new response{f' to {target}' if target else ''}")

    # automations
    fields = {f["id"]: f for f in all_fields(form.content)}
    for a in db.scalars(select(Automation).where(Automation.user_id == uid, Automation.form_ref == ref, Automation.enabled.is_(True))):
        if a.condition_ref:
            f = fields.get(a.condition_ref.replace("field:", "", 1))
            if f is None:
                continue
            txt = answer_text(f, resp.answers.get(f["id"])).lower()
            if a.condition_value and txt != a.condition_value.lower():
                continue
        if a.action == "tag":
            c = db.scalar(select(Contact).where(Contact.user_id == uid, Contact.email_key == email.lower())) if email else None
            if c and a.action_value not in (c.tags or []):
                c.tags = [*(c.tags or []), a.action_value]
            note = f"Tagged contact “{a.action_value}”"
        elif a.action == "webhook":
            jobs.append((a.action_value, {"form": form.title, "responseId": resp.id}, f"automation:{a.id}"))
            note = f"Webhook POST to {a.action_value}"
        elif a.action == "email":
            note = f"Simulated email to {a.action_value}"
        else:
            note = f"Simulated Slack message to {a.action_value}"
        a.runs = [{"at": now_ms(), "responseId": resp.id, "note": note}, *(a.runs or [])][:50]
    return jobs


def send_webhooks(user_id: int, form_ref: str, jobs: list[tuple[str, dict, str]]) -> None:
    """Background task: POST each webhook (refusing private addresses) and log the outcome."""
    if not jobs:
        return
    with SessionLocal() as db:
        for url, payload, label in jobs:
            integration = label.split(":")[0]
            problem = check_webhook_url(url)
            if problem:
                _log(db, user_id, form_ref, integration, f"Webhook to {url} blocked: {problem}")
                continue
            try:
                r = httpx.post(url, content=json.dumps(payload), headers={"Content-Type": "application/json"},
                               timeout=5.0, follow_redirects=False)
                _log(db, user_id, form_ref, integration, f"POST sent to {url} ({r.status_code})")
            except httpx.HTTPError:
                _log(db, user_id, form_ref, integration, f"POST to {url} failed")
        db.commit()
