"""Keep the relational tables in step with the form document.

The builder edits a form as one JSON document (`forms.content`: pages, logic, theme ...). The
questions, their choices and each respondent's answers are also stored as proper rows so they can be
queried, counted and joined in SQL (e.g. "how many people picked option B on question 3?").
"""
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..models import Form, FormResponse, Question, QuestionOption, ResponseAnswer

# keys of a field that are columns of their own; everything else goes to `settings`
_COLUMNS = {"id", "type", "title", "description", "required", "choices"}


def _fields(content: dict) -> list[tuple[str, dict]]:
    return [(p.get("id", ""), f) for p in content.get("pages", []) for f in p.get("fields", [])]


def sync_questions(db: Session, form: Form) -> dict[str, int]:
    """Upsert one `questions` row per field (and its options); drop rows for deleted fields.

    Returns field_id -> question.id. Row ids stay stable across saves so answers keep pointing at them.
    """
    existing = {q.field_id: q for q in db.scalars(select(Question).where(Question.form_id == form.id))}
    seen: dict[str, Question] = {}
    for pos, (page_id, f) in enumerate(_fields(form.content or {})):
        fid = str(f.get("id", ""))[:40]
        if not fid or fid in seen:
            continue
        q = existing.get(fid) or Question(form_id=form.id, field_id=fid)
        q.page_id, q.position = str(page_id)[:40], pos
        q.type = str(f.get("type", "short_text"))[:20]
        q.title = str(f.get("title", ""))[:500]
        q.description = str(f.get("description", ""))[:1000]
        q.required = bool(f.get("required"))
        q.settings = {k: v for k, v in f.items() if k not in _COLUMNS}
        if q.id is None:
            db.add(q)
        db.flush()
        db.execute(delete(QuestionOption).where(QuestionOption.question_id == q.id))
        for i, c in enumerate(f.get("choices") or []):
            db.add(QuestionOption(question_id=q.id, key=str(c.get("id", ""))[:40], label=str(c.get("label", ""))[:200], position=i))
        seen[fid] = q
    for fid, q in existing.items():
        if fid not in seen:
            db.delete(q)
    db.flush()
    return {fid: q.id for fid, q in seen.items()}


def sync_answers(db: Session, form: Form, response: FormResponse) -> None:
    """Replace the answer rows of one response with its current answers."""
    ids = {q.field_id: q.id for q in db.scalars(select(Question).where(Question.form_id == form.id))}
    db.execute(delete(ResponseAnswer).where(ResponseAnswer.response_id == response.id))
    for fid, value in (response.answers or {}).items():
        if isinstance(value, dict) and "dataUrl" in value:
            # keep the relational row light: the recording itself stays in responses.answers
            value = {k: v for k, v in value.items() if k != "dataUrl"}
        db.add(ResponseAnswer(response_id=response.id, question_id=ids.get(fid), field_id=str(fid)[:40], value=value))


def backfill(db: Session) -> None:
    """One-off catch-up for databases created before these tables existed (cheap no-op afterwards)."""
    have_q = set(db.scalars(select(Question.form_id).distinct()))
    for form in db.scalars(select(Form).where(Form.ref.is_not(None))):
        if form.id not in have_q and form.content:
            sync_questions(db, form)
    have_a = set(db.scalars(select(ResponseAnswer.response_id).distinct()))
    for resp in db.scalars(select(FormResponse).where(FormResponse.answers != {})):
        if resp.id not in have_a:
            sync_answers(db, db.get(Form, resp.form_id), resp)
    db.commit()
