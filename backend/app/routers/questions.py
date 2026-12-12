from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Form, Question, QuestionOption, User, utcnow
from ..schemas.questions import OptionIn, QuestionCreate, QuestionOut, QuestionUpdate, ReorderIn
from ..services.question_rules import (
    CHOICE_TYPES, MAX_QUESTIONS, clean_settings, default_options, default_settings,
)
from .forms import _owned

router = APIRouter(prefix="/forms/{form_id}/questions", tags=["questions"])


def _find(form: Form, question_id: int) -> Question:
    q = next((x for x in form.questions if x.id == question_id), None)
    if q is None:
        raise HTTPException(404, "Question not found")
    return q


def _sync_options(q: Question, incoming: list[OptionIn]) -> None:
    """Update options by id, create new ones, delete the missing. Unknown ids count as new."""
    existing = {o.id: o for o in q.options}
    keep = []
    for i, o in enumerate(incoming):
        row = existing.get(o.id) if o.id else None
        if row:
            row.label, row.position = o.label, i
        else:
            row = QuestionOption(label=o.label, position=i)
        keep.append(row)
    q.options[:] = keep


@router.post("", response_model=QuestionOut, status_code=201)
def add_question(form_id: int, body: QuestionCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = _owned(db, user, form_id)
    if len(form.questions) >= MAX_QUESTIONS:
        raise HTTPException(400, f"A form can have up to {MAX_QUESTIONS} questions")
    q = Question(
        type=body.type, title="", position=len(form.questions),
        settings=default_settings(body.type),
        options=[QuestionOption(label=l, position=i) for i, l in enumerate(default_options(body.type))],
    )
    form.questions.append(q)
    form.updated_at = utcnow()
    db.commit()
    return q


@router.put("/reorder", response_model=list[QuestionOut])
def reorder(form_id: int, body: ReorderIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = _owned(db, user, form_id)
    by_id = {q.id: q for q in form.questions}
    if sorted(body.ids) != sorted(by_id):
        raise HTTPException(400, "Question list is out of date. Please refresh.")
    for pos, qid in enumerate(body.ids):
        by_id[qid].position = pos
    form.updated_at = utcnow()
    db.commit()
    return [by_id[i] for i in body.ids]


@router.patch("/{question_id}", response_model=QuestionOut)
def update_question(form_id: int, question_id: int, body: QuestionUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = _owned(db, user, form_id)
    q = _find(form, question_id)
    if body.title is not None:
        q.title = body.title
    if body.description is not None:
        q.description = body.description
    if body.required is not None:
        q.required = body.required
    if body.settings is not None:
        q.settings = clean_settings(q.type, body.settings)
    if body.options is not None:
        if q.type not in CHOICE_TYPES:
            raise HTTPException(422, "This question type has no choices")
        _sync_options(q, body.options)
    form.updated_at = utcnow()
    db.commit()
    return q


@router.post("/{question_id}/duplicate", response_model=list[QuestionOut], status_code=201)
def duplicate_question(form_id: int, question_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = _owned(db, user, form_id)
    if len(form.questions) >= MAX_QUESTIONS:
        raise HTTPException(400, f"A form can have up to {MAX_QUESTIONS} questions")
    src = _find(form, question_id)
    copy = Question(
        type=src.type, title=src.title, description=src.description, required=src.required,
        settings=dict(src.settings),
        options=[QuestionOption(label=o.label, position=o.position) for o in src.options],
    )
    form.questions.insert(form.questions.index(src) + 1, copy)
    for i, x in enumerate(form.questions):
        x.position = i
    form.updated_at = utcnow()
    db.commit()
    return list(form.questions)


@router.delete("/{question_id}", status_code=204)
def delete_question(form_id: int, question_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = _owned(db, user, form_id)
    form.questions.remove(_find(form, question_id))
    for i, x in enumerate(form.questions):
        x.position = i
    form.updated_at = utcnow()
    db.commit()
    return Response(status_code=204)