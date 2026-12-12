from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base
from .user import utcnow


class Question(Base):
    """One row per question (field) of a form. Kept in step with `forms.content` on every save."""

    __tablename__ = "questions"
    __table_args__ = (
        Index("ix_questions_form_position", "form_id", "position"),
        UniqueConstraint("form_id", "field_id", name="uq_question_form_field"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    form_id: Mapped[int] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"), index=True)
    field_id: Mapped[str] = mapped_column(String(40))        # the builder's id for this question
    page_id: Mapped[str] = mapped_column(String(40), default="")  # the screen it appears on
    type: Mapped[str] = mapped_column(String(20))
    title: Mapped[str] = mapped_column(String(500), default="")
    description: Mapped[str] = mapped_column(String(1000), default="")
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    position: Mapped[int] = mapped_column(default=0)
    settings: Mapped[dict] = mapped_column(JSON, default=dict)  # type-specific options (steps, min, max ...)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    options: Mapped[list["QuestionOption"]] = relationship(
        cascade="all, delete-orphan", order_by="QuestionOption.position"
    )


class QuestionOption(Base):
    """A choice of a choice-type question (multiple choice, dropdown, yes/no, ranking ...)."""

    __tablename__ = "question_options"

    id: Mapped[int] = mapped_column(primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    key: Mapped[str] = mapped_column(String(40), default="")   # the choice id stored inside answers
    label: Mapped[str] = mapped_column(String(200), default="")
    position: Mapped[int] = mapped_column(default=0)


class ResponseAnswer(Base):
    """One row per answered question of a response, so answers can be queried per question."""

    __tablename__ = "response_answers"
    __table_args__ = (
        UniqueConstraint("response_id", "field_id", name="uq_answer_response_field"),
        Index("ix_answers_question", "question_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    response_id: Mapped[str] = mapped_column(ForeignKey("responses.id", ondelete="CASCADE"), index=True)
    # SET NULL: if the creator deletes a question, past answers stay (with the field id) for the record
    question_id: Mapped[int | None] = mapped_column(ForeignKey("questions.id", ondelete="SET NULL"), nullable=True)
    field_id: Mapped[str] = mapped_column(String(40))
    value: Mapped[dict | list | str | int | float | bool | None] = mapped_column(JSON, nullable=True)
