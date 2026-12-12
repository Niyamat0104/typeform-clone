"""Validation and sanitising of the form definition JSON sent by the builder."""
import json
import re
from typing import Any

from fastapi import HTTPException

MAX_CONTENT_BYTES = 6 * 1024 * 1024  # images are embedded as data URLs
MAX_PAGES = 200
MAX_FIELDS = 500

# keys the server owns; never stored inside `content`
SERVER_KEYS = {"id", "workspaceId", "title", "status", "createdAt", "updatedAt", "views"}

LIST_KEYS = ("pages", "endings", "logic", "variables", "hiddenFields")
DICT_KEYS = ("welcome", "theme", "settings", "share", "integrations")

_LINK_KEYS = {"redirectUrl", "buttonLink", "url"}      # navigated to or fetched
_MEDIA_KEYS = {"src", "logo", "bgImage", "image"}      # rendered as images / video
_DATA_OK = re.compile(r"^data:(image/(png|jpe?g|gif|webp|svg\+xml)|video/(mp4|webm));", re.I)
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{2,39}$")
REF_RE = re.compile(r"^[A-Za-z0-9_-]{6,40}$")
ID_RE = REF_RE


def _bad(msg: str):
    raise HTTPException(422, msg)


def _check_url(key: str, value: str) -> None:
    if value == "":
        return
    v = value.strip()
    low = v.lower()
    if key in _LINK_KEYS:
        if not (low.startswith("https://") or low.startswith("http://")):
            _bad(f"“{key}” must be an http(s) link")
    elif key in _MEDIA_KEYS:
        if low.startswith(("https://", "http://")) or _DATA_OK.match(v):
            return
        # theme "bgImage"/"logo" may also be a gradient/none token the builder emits; reject script-ish schemes only
        if re.match(r"^\s*(javascript|vbscript|data):", low):
            _bad(f"“{key}” has an unsupported link")


def _walk(node: Any, depth: int = 0) -> None:
    if depth > 30:
        _bad("Form is nested too deeply")
    if isinstance(node, dict):
        for k, v in node.items():
            if isinstance(v, str) and (k in _LINK_KEYS or k in _MEDIA_KEYS):
                _check_url(k, v)
            else:
                _walk(v, depth + 1)
    elif isinstance(node, list):
        for v in node:
            _walk(v, depth + 1)


def clean_content(raw: dict) -> dict:
    """Return the storable `content` (without server-owned keys) or raise 422."""
    try:
        size = len(json.dumps(raw, separators=(",", ":")))
    except (TypeError, ValueError):
        _bad("Form data is not valid JSON")
    if size > MAX_CONTENT_BYTES:
        _bad("This form is too large to save. Try smaller images.")
    out = {k: v for k, v in raw.items() if k not in SERVER_KEYS}
    for k in LIST_KEYS:
        if not isinstance(out.get(k, []), list):
            _bad(f"“{k}” must be a list")
        out.setdefault(k, [])
    for k in DICT_KEYS:
        if not isinstance(out.get(k, {}), dict):
            _bad(f"“{k}” must be an object")
        out.setdefault(k, {})
    pages = out["pages"]
    if len(pages) > MAX_PAGES:
        _bad(f"A form can have up to {MAX_PAGES} pages")
    total = 0
    for p in pages:
        if not isinstance(p, dict) or not isinstance(p.get("fields", []), list):
            _bad("Every page needs a list of fields")
        total += len(p.get("fields", []))
        for f in p.get("fields", []):
            if not isinstance(f, dict) or not isinstance(f.get("id"), str) or not isinstance(f.get("type"), str):
                _bad("Every field needs an id and a type")
    if total > MAX_FIELDS:
        _bad(f"A form can have up to {MAX_FIELDS} questions")
    _walk(out)
    return out


def publish_problem(content: dict) -> str | None:
    fields = [f for p in content.get("pages", []) for f in p.get("fields", [])]
    if not any(f.get("type") != "statement" for f in fields):
        return "Add at least one question before publishing"
    if not content.get("endings"):
        return "Add an ending before publishing"
    return None


def all_fields(content: dict) -> list[dict]:
    return [f for p in content.get("pages", []) for f in p.get("fields", [])]
