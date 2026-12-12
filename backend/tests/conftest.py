import os
import secrets
import tempfile

# configure before the app is imported
_db = os.path.join(tempfile.mkdtemp(), "test.db")
os.environ["DATABASE_URL"] = f"sqlite:///{_db}"
os.environ["SECRET_KEY"] = secrets.token_urlsafe(48)
os.environ["ALLOW_PRIVATE_WEBHOOKS"] = "false"

import pytest
from fastapi.testclient import TestClient

from app import ratelimit
from app.main import app


@pytest.fixture()
def client():
    ratelimit.reset()
    with TestClient(app) as c:
        yield c


def signup(client, email=None, password="Passw0rdx", name="Ann"):
    email = email or f"u{secrets.token_hex(4)}@example.com"
    r = client.post("/api/v1/auth/signup", json={"name": name, "email": email, "password": password})
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def sample_content():
    return {
        "welcome": {"enabled": False, "title": "Hi", "buttonText": "Start"},
        "pages": [
            {"id": "p1", "fields": [
                {"id": "f1", "type": "short_text", "title": "What's your name?", "required": True},
                {"id": "f2", "type": "email", "title": "Email", "required": True},
            ]},
            {"id": "p2", "fields": [{"id": "f3", "type": "number", "title": "Age", "required": False, "min": 1, "max": 120}]},
        ],
        "endings": [{"id": "e1", "kind": "ending", "title": "Thanks"}],
        "logic": [], "variables": [], "hiddenFields": [], "scoring": False,
        "theme": {"id": "t1", "name": "x", "font": "sans", "background": "#fff", "question": "#000", "answer": "#000",
                  "button": "#000", "buttonText": "#fff", "radius": "md", "logoAlign": "left"},
        "settings": {"removeBranding": False, "closedMessage": "closed", "showProgress": True, "showNumbers": True,
                     "notifyEmail": "", "languages": [], "translations": {}, "reportShared": False},
        "share": {"slug": "x", "embedType": "standard", "width": 100, "height": 500, "buttonText": "Go", "hideHeaders": False, "opacity": 100},
        "integrations": {},
    }


def make_form(client, h, ref=None, status="draft"):
    ref = ref or "form_" + secrets.token_hex(6)
    boot = client.get("/api/v1/studio/bootstrap", headers=h).json()
    ws = boot["workspaces"][0]["id"]
    r = client.post("/api/v1/studio/forms", headers=h, json={
        "id": ref, "workspace_id": ws, "title": "Test form", "status": status, "content": sample_content()})
    assert r.status_code == 201, r.text
    return r.json()
