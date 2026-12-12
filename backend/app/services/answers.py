"""Server-side mirror of the builder's answer helpers and respondent validation."""
import re
from typing import Any

from fastapi import HTTPException

from .form_content import all_fields

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
URL_RE = re.compile(r"^https?://[^\s.]+\.[^\s]+$")
CHOICE_TYPES = {"multiple_choice", "picture_choice", "dropdown", "yes_no"}


def is_answered(v: Any) -> bool:
    if v is None or v == "":
        return False
    if isinstance(v, list):
        return len(v) > 0
    if isinstance(v, dict):
        return any(x not in ("", None) for x in v.values())
    return True


def answer_text(field: dict, v: Any) -> str:
    if not is_answered(v):
        return ""
    t = field.get("type")
    choices = field.get("choices") or []

    def label(cid: str) -> str:
        for c in choices:
            if c.get("id") == cid:
                return str(c.get("label", cid))
        return cid[6:] if isinstance(cid, str) and cid.startswith("other:") else str(cid)

    if t in CHOICE_TYPES:
        return ", ".join(label(str(x)) for x in v) if isinstance(v, list) else label(str(v))
    if t == "ranking":
        return "  ".join(f"{i + 1}. {label(str(x))}" for i, x in enumerate(v)) if isinstance(v, list) else ""
    if t == "legal":
        return "Accepted" if v else ""
    if t in ("contact_info", "scheduler", "address"):
        if isinstance(v, dict):
            return (" · " if t != "scheduler" else " ").join(str(x) for x in v.values() if x)
        return str(v)
    if t == "file_upload":
        return str(v.get("name", "")) if isinstance(v, dict) else ""
    if t == "signature":
        return "Signed"
    if t == "video_audio":
        return f"{'Video' if isinstance(v, dict) and v.get('kind') == 'video' else 'Audio'} recording ({v.get('seconds', '?') if isinstance(v, dict) else '?'}s)"
    return str(v)


def _err(msg: str):
    raise HTTPException(422, msg)


def validate_completion(content: dict, answers: dict, reached: list[str]) -> dict:
    """Check the final answers against the form definition. Returns the cleaned answers
    (unknown question ids dropped). Only pages the respondent actually reached are enforced,
    so questions skipped by logic are never required."""
    fields = {f["id"]: f for f in all_fields(content)}
    clean = {k: v for k, v in answers.items() if k in fields}
    reached_set = set(reached)
    for page in content.get("pages", []):
        if page.get("id") not in reached_set:
            continue
        for f in page.get("fields", []):
            t, v = f.get("type"), clean.get(f["id"])
            if t == "statement":
                continue
            if not is_answered(v):
                if f.get("required"):
                    _err(f"“{(f.get('title') or 'A required question')[:60]}” is required")
                continue
            s = str(v)
            if t == "email" and not EMAIL_RE.match(s):
                _err("One of the email answers isn't a valid email address")
            if t == "website" and not URL_RE.match(s):
                _err("One of the website answers isn't a valid URL")
            if t == "number":
                try:
                    n = float(s)
                except ValueError:
                    _err("One of the number answers isn't a number")
                if f.get("min") is not None and n < f["min"]:
                    _err(f"A number answer is below the minimum of {f['min']}")
                if f.get("max") is not None and n > f["max"]:
                    _err(f"A number answer is above the maximum of {f['max']}")
            if t == "video_audio":
                ok = isinstance(v, dict) and v.get("kind") in ("audio", "video") and isinstance(v.get("dataUrl"), str) \
                    and v["dataUrl"].startswith(f"data:{v['kind']}/") and len(v["dataUrl"]) <= 4_500_000
                if not ok:
                    _err("The recording isn't valid or is too large")
            if t == "address" and isinstance(v, dict):
                if any(len(str(x)) > 200 for x in v.values()):
                    _err("An address answer is too long")
                if f.get("required") and not all(v.get(k) for k in ("line1", "city", "zip", "country")):
                    _err("Please complete the street, city, postcode and country")
            if t == "contact_info" and isinstance(v, dict) and v.get("email") and not EMAIL_RE.match(str(v["email"])):
                _err("The contact email isn't valid")
    return clean
