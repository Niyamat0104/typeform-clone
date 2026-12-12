import re
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

_ID = r"^[A-Za-z0-9_-]{6,40}$"
Id = Field(pattern=_ID)
_EMAIL = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class WorkspaceIn(BaseModel):
    id: str = Id
    name: str = Field(min_length=1, max_length=80)

    @field_validator("name")
    @classmethod
    def strip(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Name can't be empty")
        return v


class WorkspaceRename(BaseModel):
    name: str = Field(min_length=1, max_length=80)


class FormCreate(BaseModel):
    id: str = Id
    workspace_id: str = Id
    title: str = Field(default="Untitled form", max_length=200)
    status: Literal["draft", "published"] = "draft"
    content: dict[str, Any]


class FormSave(BaseModel):
    workspace_id: str | None = Field(default=None, pattern=_ID)
    title: str = Field(max_length=200)
    status: Literal["draft", "published"]
    content: dict[str, Any]


class SlugIn(BaseModel):
    slug: str = Field(min_length=3, max_length=40)

    @field_validator("slug")
    @classmethod
    def fmt(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{2,39}", v):
            raise ValueError("Use 3–40 letters, numbers or dashes")
        return v


# ---- settings -----------------------------------------------------------------
class Member(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(max_length=40)
    email: str = Field(max_length=255)
    role: Literal["owner", "admin", "member"]

    @field_validator("email")
    @classmethod
    def email_ok(cls, v: str) -> str:
        if not _EMAIL.match(v):
            raise ValueError("Invalid member email")
        return v


class BrandKit(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str = Field(default="Brand kit", max_length=80)
    font: str = Field(max_length=200)
    background: str = Field(max_length=40)
    question: str = Field(max_length=40)
    answer: str = Field(max_length=40)
    button: str = Field(max_length=40)
    buttonText: str = Field(max_length=40)
    logo: str | None = Field(default=None, max_length=2_000_000)


class Billing(BaseModel):
    # NOTE: no card number is ever accepted or stored; billing here is a demo.
    model_config = ConfigDict(extra="ignore")
    name: str = Field(default="", max_length=120)
    email: str = Field(default="", max_length=255)
    address: str = Field(default="", max_length=300)


class OrgIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str = Field(min_length=1, max_length=100)
    plan: Literal["free", "basic", "plus", "business"]
    members: list[Member] = Field(max_length=50)
    brandKit: BrandKit
    billing: Billing


class PrefsIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    product: bool = True
    tips: bool = True
    newsletter: bool = False


class SettingsIn(BaseModel):
    org: OrgIn | None = None
    prefs: PrefsIn | None = None


class ThemeIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(max_length=40)
    name: str = Field(max_length=80)
    font: str = Field(max_length=200)
    background: str = Field(max_length=40)
    question: str = Field(max_length=40)
    answer: str = Field(max_length=40)
    button: str = Field(max_length=40)
    buttonText: str = Field(max_length=40)
    radius: Literal["none", "sm", "md", "full"]
    logo: str | None = Field(default=None, max_length=2_000_000)
    logoAlign: Literal["left", "center", "right"] = "left"
    bgImage: str | None = Field(default=None, max_length=2_000_000)


class ThemesIn(BaseModel):
    themes: list[ThemeIn] = Field(max_length=50)


# ---- contacts / automations ----------------------------------------------------
class ContactIn(BaseModel):
    email: str = Field(max_length=255)
    name: str = Field(default="", max_length=200)
    phone: str = Field(default="", max_length=60)
    company: str = Field(default="", max_length=200)

    @field_validator("email")
    @classmethod
    def email_ok(cls, v: str) -> str:
        v = v.strip()
        if not _EMAIL.match(v):
            raise ValueError("Enter a valid email address")
        return v


class ContactPatch(BaseModel):
    name: str | None = Field(default=None, max_length=200)
    phone: str | None = Field(default=None, max_length=60)
    company: str | None = Field(default=None, max_length=200)
    tags: list[str] | None = Field(default=None, max_length=50)

    @field_validator("tags")
    @classmethod
    def tag_len(cls, v):
        if v is not None:
            v = [t.strip()[:40] for t in v if t.strip()]
        return v


class AutomationIn(BaseModel):
    id: str = Id
    name: str = Field(default="", max_length=120)
    enabled: bool = True
    formId: str = Field(max_length=40)
    conditionRef: str | None = Field(default=None, max_length=80)
    conditionValue: str | None = Field(default=None, max_length=300)
    action: Literal["email", "tag", "webhook", "slack"]
    actionValue: str = Field(default="", max_length=500)


class AutomationPatch(BaseModel):
    name: str | None = Field(default=None, max_length=120)
    enabled: bool | None = None
    formId: str | None = Field(default=None, max_length=40)
    conditionRef: str | None = Field(default=None, max_length=80)
    conditionValue: str | None = Field(default=None, max_length=300)
    action: Literal["email", "tag", "webhook", "slack"] | None = None
    actionValue: str | None = Field(default=None, max_length=500)


# ---- responses ------------------------------------------------------------------
class ResponseIn(BaseModel):
    answers: dict[str, Any] = {}
    reached: list[str] = Field(default=[], max_length=500)
    vars: dict[str, Any] = {}
    hidden: dict[str, str] = {}
    lang: str = Field(default="en", max_length=12)
    device: Literal["desktop", "mobile"] = "desktop"
    completed: bool = False
    endingId: str | None = Field(default=None, max_length=40)
    startedAt: int | None = None


class BulkResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Id
    startedAt: int
    submittedAt: int | None = None
    completed: bool = False
    answers: dict[str, Any] = {}
    reached: list[str] = []
    lang: str = "en"
    hidden: dict[str, str] = {}
    vars: dict[str, Any] = {}
    endingId: str | None = None
    durationMs: int | None = None
    device: Literal["desktop", "mobile"] = "desktop"


class BulkResponses(BaseModel):
    responses: list[BulkResponse] = Field(max_length=200)
    extraViews: int = Field(default=0, ge=0, le=100_000)


class IdList(BaseModel):
    ids: list[str] = Field(max_length=1000)
