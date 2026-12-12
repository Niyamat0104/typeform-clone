from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base
from .user import utcnow


class Form(Base):
    __tablename__ = "forms"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    # public link ending (/f/<slug>); unique and editable by the owner
    slug: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    status: Mapped[str] = mapped_column(String(12), default="draft")  # draft | published
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)
    published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # --- form studio (builder) -------------------------------------------------
    # stable id the builder uses in its URLs (/forms/<ref>/create); null for legacy rows
    ref: Mapped[str | None] = mapped_column(String(40), unique=True, index=True, nullable=True)
    workspace_id: Mapped[str | None] = mapped_column(
        ForeignKey("workspaces.id", ondelete="CASCADE"), index=True, nullable=True
    )
    # the whole form definition: pages, fields, endings, logic, theme, settings, ...
    content: Mapped[dict] = mapped_column(JSON, default=dict)
    views: Mapped[int] = mapped_column(Integer, default=0, server_default="0")

    questions: Mapped[list["Question"]] = relationship(
        cascade="all, delete-orphan", order_by="Question.position", passive_deletes=True
    )
