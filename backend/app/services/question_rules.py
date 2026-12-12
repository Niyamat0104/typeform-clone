from typing import Any

from fastapi import HTTPException

CHOICE_TYPES = {"multiple_choice", "dropdown"}
TEXT_TYPES = {"short_text", "long_text", "email", "number"}
MAX_QUESTIONS = 100


def default_settings(qtype: str) -> dict:
    return {"scale": 5} if qtype == "rating" else {}


def default_options(qtype: str) -> list[str]:
    return ["Choice 1", "Choice 2"] if qtype in CHOICE_TYPES else []


def _num(v: Any, name: str):
    if v is None or v == "":
        return None
    if isinstance(v, bool) or not isinstance(v, (int, float)) or abs(v) > 1e12:
        raise HTTPException(422, f"{name} must be a number")
    return v


def clean_settings(qtype: str, raw: dict) -> dict:
    """Whitelist settings per question type; anything else is dropped."""
    out: dict = {}
    if qtype in TEXT_TYPES and isinstance(raw.get("placeholder"), str):
        out["placeholder"] = raw["placeholder"][:100]
    if qtype == "number":
        lo, hi = _num(raw.get("min"), "Minimum"), _num(raw.get("max"), "Maximum")
        if lo is not None:
            out["min"] = lo
        if hi is not None:
            out["max"] = hi
    if qtype == "rating":
        s = raw.get("scale", 5)
        if isinstance(s, bool) or not isinstance(s, int) or not 3 <= s <= 10:
            raise HTTPException(422, "Rating scale must be between 3 and 10")
        out["scale"] = s
    if qtype == "multiple_choice":
        out["allow_multiple"] = bool(raw.get("allow_multiple", False))
    return out


def publish_error(questions) -> str | None:
    if not questions:
        return "Add at least one question before publishing"
    for i, q in enumerate(questions, 1):
        if not q.title.strip():
            return f"Question {i} needs a title"
        if q.type in CHOICE_TYPES and (not q.options or any(not o.label.strip() for o in q.options)):
            return f"Question {i} has an empty choice"
        lo, hi = q.settings.get("min"), q.settings.get("max")
        if q.type == "number" and lo is not None and hi is not None and lo > hi:
            return f"Question {i}: minimum is greater than maximum"
    return None