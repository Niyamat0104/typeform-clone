from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

QType = Literal[
    "short_text", "long_text", "multiple_choice", "dropdown",
    "email", "number", "yes_no", "rating",
]


class OptionIn(BaseModel):
    id: int | None = None
    label: str = Field(max_length=200)


class OptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    label: str


class QuestionCreate(BaseModel):
    type: QType


class QuestionUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=500)
    description: str | None = Field(default=None, max_length=1000)
    required: bool | None = None
    settings: dict[str, Any] | None = None
    options: list[OptionIn] | None = Field(default=None, max_length=50)


class ReorderIn(BaseModel):
    ids: list[int] = Field(max_length=100)


class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    type: QType
    title: str
    description: str
    required: bool
    position: int
    settings: dict[str, Any]
    options: list[OptionOut]