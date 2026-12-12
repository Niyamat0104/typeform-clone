# Askly — Typeform-style form builder (full stack)

- **frontend/** — Next.js 16 app: landing page, form builder, respondent view, results, contacts, automations
- **backend/** — FastAPI + SQLAlchemy (SQLite by default): authentication, forms, responses, contacts, automations

All data lives in the SQL database. The browser keeps no account data in localStorage.

## Run it (Windows PowerShell)

### 1. Backend (terminal 1)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Open `backend/.env` and set `SECRET_KEY` to a random value of **at least 32 characters**. Generate one:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Start the API:

```powershell
uvicorn app.main:app --reload --port 8000
```

Tables are created on startup. An existing `typeform.db` is upgraded in place (new columns are added, nothing is dropped).
API docs: http://127.0.0.1:8000/docs

### 2. Frontend (terminal 2)

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. The browser only talks to the Next.js origin; Next forwards `/api/v1/*` to the backend
(`BACKEND_URL`, default `http://127.0.0.1:8000`). That keeps the refresh cookie first-party and needs no CORS setup.

### Tests

```powershell
cd backend
pytest
```

## How the pieces fit

| Area | Behaviour |
| --- | --- |
| Sign up / log in | Argon2id password hashes, 15‑minute JWT access token (kept in memory), 14‑day rotating refresh token in an httpOnly cookie with reuse detection, lockout after 5 failed logins |
| Consent + onboarding | `/onboarding` after sign‑up: terms, optional preferences, purpose, goal (stored in the `users` table) |
| Builder | Forms are saved to the database automatically (debounced); publishing saves immediately and the server refuses to publish an empty form |
| Public form | `/f/<link-ending>` loads a *published* form without logging in; answers are saved as the respondent goes and validated again by the server on submit |
| Results | Read from the database; contacts and automations are processed on the server when a response is completed |
| Sharing | The shared report endpoint only works after the owner turns sharing on |

## Security notes

- Every studio endpoint requires a valid access token and checks ownership; another user's data looks like "not found".
- Form definitions are checked on save: `javascript:`/`data:` links are rejected in redirect URLs, buttons and media.
- Public endpoints are rate limited per IP and body size is capped. The limiter is in memory (single process); use a proxy or Redis when you scale out.
- Webhooks run on the server and refuse private/loopback addresses (SSRF protection). Set `ALLOW_PRIVATE_WEBHOOKS=true` in `.env` only for local testing.
- Set `COOKIE_SECURE=true` and `TRUST_PROXY=true` (only behind your own reverse proxy) in production.

## Still simulated

Email, Slack and the third-party integrations only log a "simulated" activity entry (webhooks are real). Billing and plans
are a demo (no payments, no card data is stored). "Create with AI" is a rule-based generator, not an LLM.
