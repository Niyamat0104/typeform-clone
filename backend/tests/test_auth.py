from conftest import signup


def test_signup_login_me_and_cookie(client):
    h = signup(client, "a@example.com")
    me = client.get("/api/v1/auth/me", headers=h).json()
    assert me["email"] == "a@example.com" and "password" not in str(me)
    assert "httponly" in client.cookies.jar.__repr__().lower() or client.cookies.get("refresh_token")
    r = client.post("/api/v1/auth/login", json={"email": "A@Example.com", "password": "Passw0rdx"})
    assert r.status_code == 200


def test_weak_password_and_duplicate_email(client):
    r = client.post("/api/v1/auth/signup", json={"name": "x", "email": "w@example.com", "password": "short"})
    assert r.status_code == 422
    r = client.post("/api/v1/auth/signup", json={"name": "x", "email": "w@example.com", "password": "alllettersnodigit"})
    assert r.status_code == 422
    signup(client, "dup@example.com")
    r = client.post("/api/v1/auth/signup", json={"name": "x", "email": "dup@example.com", "password": "Passw0rdx"})
    assert r.status_code == 409


def test_requires_token(client):
    assert client.get("/api/v1/studio/bootstrap").status_code == 401
    assert client.get("/api/v1/studio/bootstrap", headers={"Authorization": "Bearer nope"}).status_code == 401


def test_lockout_after_failed_logins(client):
    signup(client, "lock@example.com")
    for _ in range(5):
        assert client.post("/api/v1/auth/login", json={"email": "lock@example.com", "password": "wrongpass1"}).status_code == 401
    r = client.post("/api/v1/auth/login", json={"email": "lock@example.com", "password": "Passw0rdx"})
    assert r.status_code == 429


def test_refresh_rotation_and_logout(client):
    signup(client, "r@example.com")
    first = client.cookies.get("refresh_token")
    r = client.post("/api/v1/auth/refresh")
    assert r.status_code == 200 and client.cookies.get("refresh_token") != first
    assert client.post("/api/v1/auth/logout").status_code == 204
    assert client.post("/api/v1/auth/refresh").status_code == 401


def test_change_password_revokes_sessions(client):
    h = signup(client, "p@example.com")
    r = client.post("/api/v1/auth/change-password", headers=h, json={"current_password": "wrong", "new_password": "Newpass123"})
    assert r.status_code == 403
    r = client.post("/api/v1/auth/change-password", headers=h, json={"current_password": "Passw0rdx", "new_password": "Newpass123"})
    assert r.status_code == 200
    assert client.post("/api/v1/auth/login", json={"email": "p@example.com", "password": "Passw0rdx"}).status_code == 401
    assert client.post("/api/v1/auth/login", json={"email": "p@example.com", "password": "Newpass123"}).status_code == 200


def test_email_change_needs_password(client):
    h = signup(client, "e@example.com")
    assert client.patch("/api/v1/auth/me", headers=h, json={"email": "new@example.com"}).status_code == 403
    r = client.patch("/api/v1/auth/me", headers=h, json={"email": "new@example.com", "current_password": "Passw0rdx"})
    assert r.status_code == 200 and r.json()["email"] == "new@example.com"
    assert client.patch("/api/v1/auth/me", headers=h, json={"name": "Zed"}).json()["name"] == "Zed"


def test_login_rate_limit(client):
    codes = [client.post("/api/v1/auth/login", json={"email": f"x{i}@example.com", "password": "whatever1"}).status_code for i in range(25)]
    assert 429 in codes
