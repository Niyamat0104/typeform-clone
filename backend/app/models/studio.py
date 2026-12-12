import time
from datetime import datetime

from sqlalchemy import JSON, BigInteger, Boolean, DateTime, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from ..database import Base
from .user import utcnow


def now_ms() -> int:
    return int(time.time() * 1000)


class Workspace(Base):
    __tablename__ = "workspaces"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class UserSettings(Base):
    """One row per user: organization, preferences and saved themes (all JSON)."""

    __tablename__ = "user_settings"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    org: Mapped[dict] = mapped_column(JSON, default=dict)
    prefs: Mapped[dict] = mapped_column(JSON, default=dict)
    themes: Mapped[list] = mapped_column(JSON, default=list)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)


class FormResponse(Base):
    __tablename__ = "responses"
    __table_args__ = (Index("ix_responses_form_started", "form_id", "started_at"),)

    # unguessable id chosen by the respondent's browser: it doubles as the capability
    # to keep updating that one response until it is completed
    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    form_id: Mapped[int] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"), index=True)
    started_at: Mapped[int] = mapped_column(BigInteger)
    submitted_at: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    completed: Mapped[bool] = mapped_column(Boolean, default=False)
    answers: Mapped[dict] = mapped_column(JSON, default=dict)
    reached: Mapped[list] = mapped_column(JSON, default=list)
    lang: Mapped[str] = mapped_column(String(12), default="en")
    hidden: Mapped[dict] = mapped_column(JSON, default=dict)
    vars: Mapped[dict] = mapped_column(JSON, default=dict)
    ending_id: Mapped[str | None] = mapped_column(String(40), nullable=True)
    duration_ms: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    device: Mapped[str] = mapped_column(String(10), default="desktop")


class Contact(Base):
    __tablename__ = "contacts"
    __table_args__ = (UniqueConstraint("user_id", "email_key", name="uq_contact_user_email"),)

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    email: Mapped[str] = mapped_column(String(255))
    email_key: Mapped[str] = mapped_column(String(255))  # lower-cased, for dedupe
    name: Mapped[str] = mapped_column(String(200), default="")
    phone: Mapped[str] = mapped_column(String(60), default="")
    company: Mapped[str] = mapped_column(String(200), default="")
    form_ref: Mapped[str] = mapped_column(String(40), default="")
    tags: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[int] = mapped_column(BigInteger, default=now_ms)


class Automation(Base):
    __tablename__ = "automations"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120), default="")
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    form_ref: Mapped[str] = mapped_column(String(40), default="")
    condition_ref: Mapped[str | None] = mapped_column(String(80), nullable=True)
    condition_value: Mapped[str | None] = mapped_column(String(300), nullable=True)
    action: Mapped[str] = mapped_column(String(12), default="tag")
    action_value: Mapped[str] = mapped_column(String(500), default="")
    runs: Mapped[list] = mapped_column(JSON, default=list)


class ActivityEntry(Base):
    __tablename__ = "activity"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    form_ref: Mapped[str] = mapped_column(String(40), default="")
    integration: Mapped[str] = mapped_column(String(40), default="")
    note: Mapped[str] = mapped_column(String(500), default="")
    at: Mapped[int] = mapped_column(BigInteger, default=now_ms)
