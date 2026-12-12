from datetime import datetime
from typing import Literal
from .questions import QuestionOut
from pydantic import BaseModel, ConfigDict, Field, field_validator


def _clean(v: str) -> str:
    v = " ".join(v.split())
    if not v:
        raise ValueError("Title can't be empty")
    return v


class FormCreate(BaseModel):
    title: str = Field(default="New form", max_length=200)

    _c = field_validator("title")(_clean)


class FormRename(BaseModel):
    title: str = Field(min_length=1, max_length=200)

    _c = field_validator("title")(_clean)


class FormOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    status: Literal["draft", "published"]
    response_count: int = 0   # real counts arrive with the responses table
    completed_count: int = 0
    created_at: datetime
    updated_at: datetime
    published_at: datetime | None = None

class FormDetail(FormOut):
    questions: list[QuestionOut] = []