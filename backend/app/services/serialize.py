"""Database rows -> the JSON shapes the frontend works with (camelCase, epoch ms)."""
from datetime import timezone

from ..models import ActivityEntry, Automation, Contact, Form, FormResponse, Workspace


def ms(dt) -> int:
    return int(dt.replace(tzinfo=timezone.utc).timestamp() * 1000) if dt else 0


def form_out(f: Form) -> dict:
    content = dict(f.content or {})
    share = dict(content.get("share") or {})
    share["slug"] = f.slug
    content["share"] = share
    return {
        **content,
        "id": f.ref,
        "workspaceId": f.workspace_id,
        "title": f.title,
        "status": f.status,
        "createdAt": ms(f.created_at),
        "updatedAt": ms(f.updated_at),
        "views": f.views or 0,
    }


def public_form_out(f: Form) -> dict:
    """What a respondent may see: the definition, never owner data or integration secrets."""
    out = form_out(f)
    out["integrations"] = {}
    out["workspaceId"] = ""
    return out


def response_out(r: FormResponse, form_ref: str) -> dict:
    return {
        "id": r.id, "formId": form_ref, "startedAt": r.started_at,
        "submittedAt": r.submitted_at, "completed": r.completed,
        "answers": r.answers or {}, "reached": r.reached or [], "lang": r.lang,
        "hidden": r.hidden or {}, "vars": r.vars or {}, "endingId": r.ending_id,
        "durationMs": r.duration_ms, "device": r.device,
    }


def workspace_out(w: Workspace) -> dict:
    return {"id": w.id, "name": w.name}


def contact_out(c: Contact) -> dict:
    return {
        "id": c.id, "email": c.email, "name": c.name, "phone": c.phone, "company": c.company,
        "formId": c.form_ref, "createdAt": c.created_at, "tags": c.tags or [],
    }


def automation_out(a: Automation) -> dict:
    return {
        "id": a.id, "name": a.name, "enabled": a.enabled, "formId": a.form_ref,
        "conditionRef": a.condition_ref or None, "conditionValue": a.condition_value or None,
        "action": a.action, "actionValue": a.action_value, "runs": a.runs or [],
    }


def activity_out(a: ActivityEntry) -> dict:
    return {"id": str(a.id), "at": a.at, "formId": a.form_ref, "integration": a.integration, "note": a.note}
