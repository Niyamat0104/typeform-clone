import time

from conftest import make_form, sample_content, signup

RID = "r" * 20


def _published(client, h, ref=None, mutate=None):
    f = make_form(client, h, ref=ref)
    c = sample_content()
    if mutate:
        mutate(c)
    r = client.put(f"/api/v1/studio/forms/{f['id']}", headers=h, json={"title": "Test form", "status": "published", "content": c})
    assert r.status_code == 200, r.text
    return f


def _answers(**kw):
    return {"f1": "Ava Patel", "f2": "ava@example.com", **kw}


def test_draft_is_hidden_published_is_visible_without_secrets(client):
    h = signup(client, "o@example.com")
    f = make_form(client, h)
    assert client.get(f"/api/v1/public/forms/{f['share']['slug']}").status_code == 404
    c = sample_content()
    c["integrations"] = {"webhooks": {"enabled": "true", "url": "https://example.com/hook"}}
    client.put(f"/api/v1/studio/forms/{f['id']}", headers=h, json={"title": "T", "status": "published", "content": c})
    r = client.get(f"/api/v1/public/forms/{f['share']['slug']}")
    assert r.status_code == 200 and r.json()["integrations"] == {} and r.json()["workspaceId"] == ""


def test_full_submission_creates_response_contact_and_activity(client):
    h = signup(client, "o2@example.com")
    f = _published(client, h)
    slug = f["share"]["slug"]
    assert client.post(f"/api/v1/public/forms/{slug}/view").status_code == 204
    base = {"reached": ["p1", "p2"], "device": "mobile"}
    r = client.put(f"/api/v1/public/forms/{slug}/responses/{RID}", json={**base, "answers": {"f1": "Ava"}})
    assert r.status_code == 200 and r.json()["completed"] is False
    r = client.put(f"/api/v1/public/forms/{slug}/responses/{RID}", json={**base, "answers": _answers(f3=30), "completed": True, "endingId": "e1"})
    assert r.status_code == 200 and r.json()["completed"] is True
    live = client.get("/api/v1/studio/live", headers=h).json()
    assert live["views"][f["id"]] == 1
    assert len(live["responses"]) == 1 and live["responses"][0]["completed"] and live["responses"][0]["device"] == "mobile"
    assert [c["email"] for c in live["contacts"]] == ["ava@example.com"] and live["contacts"][0]["name"] == "Ava Patel"
    # a finished response cannot be rewritten
    r = client.put(f"/api/v1/public/forms/{slug}/responses/{RID}", json={**base, "answers": _answers(f1="Evil"), "completed": True})
    assert r.status_code == 409


def test_server_validates_answers(client):
    h = signup(client, "o3@example.com")
    slug = _published(client, h)["share"]["slug"]
    url = lambda rid: f"/api/v1/public/forms/{slug}/responses/{rid}"
    ok = {"reached": ["p1"], "completed": True}
    assert client.put(url("a" * 20), json={**ok, "answers": {"f1": "x"}}).status_code == 422                      # email missing
    assert client.put(url("b" * 20), json={**ok, "answers": _answers(f2="not-an-email")}).status_code == 422       # bad email
    assert client.put(url("c" * 20), json={"reached": ["p1", "p2"], "completed": True, "answers": _answers(f3=999)}).status_code == 422  # > max
    assert client.put(url("d" * 20), json={**ok, "answers": _answers(f9="ghost")}).status_code == 200            # unknown key dropped
    assert client.put(url("short"), json={**ok, "answers": _answers()}).status_code == 422                         # id too short


def test_pages_skipped_by_logic_are_not_required(client):
    h = signup(client, "o4@example.com")
    def req(c):
        c["pages"][1]["fields"][0]["required"] = True
    slug = _published(client, h, mutate=req)["share"]["slug"]
    url = f"/api/v1/public/forms/{slug}/responses/{'s' * 20}"
    assert client.put(url, json={"reached": ["p1"], "completed": True, "answers": _answers()}).status_code == 200
    url2 = f"/api/v1/public/forms/{slug}/responses/{'t' * 20}"
    assert client.put(url2, json={"reached": ["p1", "p2"], "completed": True, "answers": _answers()}).status_code == 422


def test_closed_form_rejects_submissions(client):
    h = signup(client, "o5@example.com")
    def close(c):
        c["settings"]["closeAt"] = int(time.time() * 1000) - 1000
    slug = _published(client, h, mutate=close)["share"]["slug"]
    r = client.put(f"/api/v1/public/forms/{slug}/responses/{'z' * 20}", json={"reached": ["p1"], "answers": {"f1": "x"}})
    assert r.status_code == 403


def test_report_only_when_shared(client):
    h = signup(client, "o6@example.com")
    f = _published(client, h)
    slug = f["share"]["slug"]
    assert client.get(f"/api/v1/public/report/{slug}").status_code == 404
    c = sample_content()
    c["settings"]["reportShared"] = True
    client.put(f"/api/v1/studio/forms/{f['id']}", headers=h, json={"title": "T", "status": "published", "content": c})
    r = client.get(f"/api/v1/public/report/{slug}")
    assert r.status_code == 200 and r.json()["form"]["integrations"] == {}


def test_automation_tags_contact_and_webhook_to_localhost_blocked(client):
    h = signup(client, "o7@example.com")
    f = _published(client, h, mutate=lambda c: c.update(integrations={"webhooks": {"enabled": "true", "url": "http://127.0.0.1:9/x"}}))
    slug = f["share"]["slug"]
    r = client.post("/api/v1/studio/automations", headers=h, json={"id": "au_" + __import__("secrets").token_hex(6), "name": "Tag", "formId": f["id"], "action": "tag", "actionValue": "vip"})
    assert r.status_code == 201
    client.put(f"/api/v1/public/forms/{slug}/responses/{'q' * 20}", json={"reached": ["p1"], "completed": True, "answers": _answers()})
    live = client.get("/api/v1/studio/live", headers=h).json()
    assert live["contacts"][0]["tags"] == ["vip"]
    assert live["automations"][0]["runs"][0]["note"].startswith("Tagged")
    assert any("blocked" in a["note"] for a in live["activity"])


def test_public_write_rate_limit(client):
    h = signup(client, "o8@example.com")
    slug = _published(client, h)["share"]["slug"]
    codes = [client.put(f"/api/v1/public/forms/{slug}/responses/{i:020d}", json={"reached": ["p1"], "answers": {"f1": "x"}}).status_code for i in range(130)]
    assert 429 in codes


def test_sync_to_contacts_can_be_switched_off(client):
    h = signup(client)
    slug = _published(client, h, mutate=lambda c: c["settings"].update(syncContacts=False))["share"]["slug"]
    client.put(f"/api/v1/public/forms/{slug}/responses/{'k' * 20}", json={"reached": ["p1"], "completed": True, "answers": _answers()})
    assert client.get("/api/v1/studio/live", headers=h).json()["contacts"] == []


def test_seed_creates_usable_demo_data(client):
    from sqlalchemy import func, select

    from app import seed
    from app.database import SessionLocal
    from app.models import Form, FormResponse

    seed.run()
    seed.run()  # idempotent
    r = client.post("/api/v1/auth/login", json={"email": seed.DEMO_EMAIL, "password": seed.DEMO_PASSWORD})
    assert r.status_code == 200
    assert client.get("/api/v1/public/forms/demo-survey").status_code == 200
    assert client.get("/api/v1/public/forms/demo-job").status_code == 404  # draft stays private
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(Form).where(Form.slug.like("demo-%"))) == 3
        assert db.scalar(select(func.count()).select_from(FormResponse)) >= 40


def test_questions_options_and_answers_are_stored_relationally(client):
    from sqlalchemy import select

    from app.database import SessionLocal
    from app.models import Form, Question, QuestionOption, ResponseAnswer

    h = signup(client, "rel@example.com")

    def mutate(c):
        c["pages"][1]["fields"].append({"id": "f4", "type": "multiple_choice", "title": "Pick", "required": False,
                                        "choices": [{"id": "a", "label": "Apple"}, {"id": "b", "label": "Banana"}]})

    f = _published(client, h, mutate=mutate)
    with SessionLocal() as db:
        form = db.scalar(select(Form).where(Form.ref == f["id"]))
        qs = db.scalars(select(Question).where(Question.form_id == form.id).order_by(Question.position)).all()
        assert [q.field_id for q in qs] == ["f1", "f2", "f3", "f4"] and qs[0].required
        opts = db.scalars(select(QuestionOption).where(QuestionOption.question_id == qs[3].id)).all()
        assert sorted(o.label for o in opts) == ["Apple", "Banana"]
        ids = [q.id for q in qs]
    # saving again keeps the same rows (ids are stable) and drops deleted questions
    c = sample_content()
    c["pages"][1]["fields"] = []
    client.put(f"/api/v1/studio/forms/{f['id']}", headers=h, json={"title": "T", "status": "published", "content": c})
    with SessionLocal() as db:
        form = db.scalar(select(Form).where(Form.ref == f["id"]))
        qs = db.scalars(select(Question).where(Question.form_id == form.id).order_by(Question.position)).all()
        assert [q.field_id for q in qs] == ["f1", "f2"] and [q.id for q in qs] == ids[:2]

    slug = f["share"]["slug"]
    r = client.put(f"/api/v1/public/forms/{slug}/responses/{'z' * 20}", json={"reached": ["p1"], "completed": True, "answers": _answers()})
    assert r.status_code == 200
    with SessionLocal() as db:
        rows = db.scalars(select(ResponseAnswer).where(ResponseAnswer.response_id == "z" * 20)).all()
        assert {a.field_id: a.value for a in rows} == {"f1": "Ava Patel", "f2": "ava@example.com"}
        assert all(a.question_id is not None for a in rows)


def test_address_answer_is_validated_and_stored(client):
    h = signup(client, "o_addr@example.com")
    def add(c):
        c["pages"][0]["fields"].append({"id": "fa", "type": "address", "title": "Where do you live?", "required": True})
    slug = _published(client, h, mutate=add)["share"]["slug"]
    url = lambda rid: f"/api/v1/public/forms/{slug}/responses/{rid}"
    body = {"reached": ["p1"], "completed": True}
    r = client.put(url("a" * 20), json={**body, "answers": _answers(fa={"line1": "1 Main St"})})
    assert r.status_code == 422
    full = {"line1": "1 Main St", "city": "Pune", "zip": "411001", "country": "India"}
    r = client.put(url("b" * 20), json={**body, "answers": _answers(fa=full)})
    assert r.status_code == 200, r.text


def test_required_flag_is_enforced_and_optional_questions_can_be_skipped(client):
    h = signup(client, "o_all@example.com")
    def flags(c):
        c["pages"][0]["fields"][0]["required"] = True    # name
        c["pages"][0]["fields"][1]["required"] = False   # email
    slug = _published(client, h, mutate=flags)["share"]["slug"]
    url = lambda rid: f"/api/v1/public/forms/{slug}/responses/{rid}"
    body = {"reached": ["p1"], "completed": True}
    assert client.put(url("rq" * 10), json={**body, "answers": {"f2": "ava@example.com"}}).status_code == 422
    assert client.put(url("ro" * 10), json={**body, "answers": {"f1": "Ava"}}).status_code == 200


def test_video_audio_answer_is_validated(client):
    h = signup(client, "o_rec@example.com")
    def add(c):
        c["pages"][0]["fields"].append({"id": "fv", "type": "video_audio", "title": "Say hi", "required": True, "recordMode": "both", "maxSeconds": 30})
    slug = _published(client, h, mutate=add)["share"]["slug"]
    url = lambda rid: f"/api/v1/public/forms/{slug}/responses/{rid}"
    body = {"reached": ["p1"], "completed": True}
    bad = {"kind": "video", "dataUrl": "javascript:alert(1)", "seconds": "3"}
    rr = client.put(url("vq" * 10), json={**body, "answers": _answers(fv=bad)})
    assert rr.status_code == 422, rr.text
    good = {"kind": "audio", "dataUrl": "data:audio/webm;base64,AAAA", "seconds": "3"}
    r = client.put(url("vw" * 10), json={**body, "answers": _answers(fv=good)})
    assert r.status_code == 200, r.text
