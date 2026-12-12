import pytest
from conftest import make_form, sample_content, signup


def test_bootstrap_creates_defaults_and_roundtrips_form(client):
    h = signup(client, "s@example.com")
    boot = client.get("/api/v1/studio/bootstrap", headers=h).json()
    assert len(boot["workspaces"]) == 1 and boot["org"]["plan"] == "plus" and boot["forms"] == []
    f = make_form(client, h)
    assert f["id"].startswith("form_") and f["pages"][0]["fields"][0]["id"] == "f1" and f["share"]["slug"] != "x"
    boot = client.get("/api/v1/studio/bootstrap", headers=h).json()
    assert [x["id"] for x in boot["forms"]] == [f["id"]]


def test_other_users_cannot_touch_my_data(client):
    ha = signup(client, "a1@example.com")
    f = make_form(client, ha)
    hb = signup(client, "b1@example.com")
    body = {"title": "hacked", "status": "draft", "content": sample_content()}
    assert client.put(f"/api/v1/studio/forms/{f['id']}", headers=hb, json=body).status_code == 404
    assert client.delete(f"/api/v1/studio/forms/{f['id']}", headers=hb).status_code == 404
    assert client.post(f"/api/v1/studio/forms/{f['id']}/responses/delete", headers=hb, json={"ids": []}).status_code == 404
    assert client.get("/api/v1/studio/bootstrap", headers=hb).json()["forms"] == []
    # nor create a form inside someone else's workspace
    ws_a = client.get("/api/v1/studio/bootstrap", headers=ha).json()["workspaces"][0]["id"]
    r = client.post("/api/v1/studio/forms", headers=hb, json={"id": "form_other" + __import__("secrets").token_hex(3), "workspace_id": ws_a, "title": "x", "content": sample_content()})
    assert r.status_code == 404


@pytest.mark.parametrize("key,val", [
    ("redirectUrl", "javascript:alert(1)"),
    ("buttonLink", "data:text/html,<script>1</script>"),
])
def test_dangerous_urls_rejected(client, key, val):
    h = signup(client)
    f = make_form(client, h)
    c = sample_content()
    c["endings"] = [{"id": "e1", "kind": "redirect", "title": "go", key: val}]
    r = client.put(f"/api/v1/studio/forms/{f['id']}", headers=h, json={"title": "t", "status": "draft", "content": c})
    assert r.status_code == 422


def test_media_url_rules(client):
    h = signup(client, "m@example.com")
    f = make_form(client, h)
    c = sample_content()
    c["pages"][0]["fields"][0]["media"] = {"kind": "image", "src": "javascript:alert(1)", "layout": "stack"}
    assert client.put(f"/api/v1/studio/forms/{f['id']}", headers=h, json={"title": "t", "status": "draft", "content": c}).status_code == 422
    c["pages"][0]["fields"][0]["media"] = {"kind": "image", "src": "data:image/png;base64,AAAA", "layout": "stack"}
    assert client.put(f"/api/v1/studio/forms/{f['id']}", headers=h, json={"title": "t", "status": "draft", "content": c}).status_code == 200


def test_cannot_publish_empty_form_and_slug_rules(client):
    h = signup(client, "pub@example.com")
    f = make_form(client, h)
    c = sample_content()
    c["pages"] = []
    assert client.put(f"/api/v1/studio/forms/{f['id']}", headers=h, json={"title": "t", "status": "published", "content": c}).status_code == 422
    assert client.put(f"/api/v1/studio/forms/{f['id']}/slug", headers=h, json={"slug": "AB"}).status_code == 422
    assert client.put(f"/api/v1/studio/forms/{f['id']}/slug", headers=h, json={"slug": "my-survey"}).json()["slug"] == "my-survey"
    h2 = signup(client, "pub2@example.com")
    f2 = make_form(client, h2, ref="form_second" + __import__("secrets").token_hex(3))
    assert client.put(f"/api/v1/studio/forms/{f2['id']}/slug", headers=h2, json={"slug": "my-survey"}).status_code == 409


def test_settings_strip_card_data_and_validate(client):
    h = signup(client, "set@example.com")
    org = client.get("/api/v1/studio/bootstrap", headers=h).json()["org"]
    org["billing"]["card"] = "4242424242424242"
    org["plan"] = "business"
    r = client.put("/api/v1/studio/settings", headers=h, json={"org": org})
    assert r.status_code == 200 and "card" not in r.json()["org"]["billing"]
    org["plan"] = "enterprise-free"
    assert client.put("/api/v1/studio/settings", headers=h, json={"org": org}).status_code == 422


def test_workspace_delete_cascades_and_keeps_one(client):
    h = signup(client, "w@example.com")
    boot = client.get("/api/v1/studio/bootstrap", headers=h).json()
    first = boot["workspaces"][0]["id"]
    assert client.delete(f"/api/v1/studio/workspaces/{first}", headers=h).status_code == 400
    assert client.post("/api/v1/studio/workspaces", headers=h, json={"id": "ws_" + __import__("secrets").token_hex(6), "name": "Second"}).status_code == 201
    make_form(client, h)
    assert client.delete(f"/api/v1/studio/workspaces/{first}", headers=h).status_code == 204
    assert client.get("/api/v1/studio/bootstrap", headers=h).json()["forms"] == []


def test_manual_contacts_are_per_user_and_deduped(client):
    ha = signup(client)
    r = client.post("/api/v1/studio/contacts", headers=ha, json={"email": "Zed@Example.com", "name": "Zed"})
    assert r.status_code == 201 and r.json()["email"] == "Zed@Example.com"
    assert client.post("/api/v1/studio/contacts", headers=ha, json={"email": "zed@example.com"}).status_code == 409
    assert client.post("/api/v1/studio/contacts", headers=ha, json={"email": "nope"}).status_code == 422
    hb = signup(client)
    assert client.post("/api/v1/studio/contacts", headers=hb, json={"email": "zed@example.com"}).status_code == 201  # other user: fine
    cid = r.json()["id"]
    assert client.delete(f"/api/v1/studio/contacts/{cid}", headers=hb).status_code == 404       # not theirs
    assert client.post("/api/v1/studio/contacts", json={"email": "a@b.co"}).status_code == 401   # needs login
