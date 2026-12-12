# Formora — Typeform-style form builder (full stack)

A Typeform clone: a drag-and-drop form builder with live preview, one-question-at-a-time respondent experience,
a results area, and a real FastAPI + SQLite backend.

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

**Sample data (recommended).** In a second terminal, with the virtual environment active:

```powershell
python -m app.seed
```

This creates a demo creator (`demo@formora.dev` / `DemoPass123`) with two published forms that mix question types
(a customer survey with 28 responses and a workshop registration with 14), a draft form, and the matching contacts.
It can be re-run at any time; only the demo account is rebuilt. For a hosted demo set `SEED_DEMO=true` on the backend: an empty database is filled with the same sample data on startup. You can also just sign up for a fresh account.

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

## Deploying (hosted demo)

- **One-click backend:** `render.yaml` at the repo root is a Render Blueprint (New + > Blueprint). It generates `SECRET_KEY`, sets the cookie/proxy flags and asks for `FRONTEND_ORIGIN`.
- **Backend** (Render, Railway or any host that runs Python): install `backend/requirements.txt`, start with
  `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `SECRET_KEY` (32+ characters), `COOKIE_SECURE=true`,
  `TRUST_PROXY=true` (behind the host's proxy), `FRONTEND_ORIGIN=<frontend URL>` and `SEED_DEMO=true`.
  SQLite lives in a file; on hosts with an ephemeral disk it resets on redeploy, and `SEED_DEMO` refills it.
- **Frontend** (Vercel or Netlify): root directory `frontend`, build `npm run build`, environment variable
  `BACKEND_URL=<backend URL>`. Next forwards `/api/v1/*` to it, so the cookie stays first-party.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS 4, zustand, dnd-kit (drag and drop), framer-motion (transitions), `qrcode` (QR code on the Share page; installed by `npm install`) |
| Backend | Python, FastAPI, SQLAlchemy 2, Pydantic 2, Argon2id, PyJWT |
| Database | SQLite (a single file; `DATABASE_URL` can point at another SQL database) |

## Features against the brief

| Brief | Where |
| --- | --- |
| Builder: title, ordered questions, add / edit / delete, drag-and-drop (drag to reorder, drag right to group questions on one page, and drag an element from the Add content picker into the page list at the position you want) | `/forms/<id>/create` (Pages list on the left, canvas in the middle, settings on the right) |
| Question types (short text, long text, multiple choice, dropdown, email, number, yes/no, rating) | All eight, plus phone, website, NPS, opinion scale, ranking, picture choice, legal, date, file upload, signature, contact info, scheduler |
| Per-question settings: required, description | Right-hand "Question settings" panel. The Required toggle is on by default for new questions. A required question blocks Next / Enter / arrow keys until it is answered, and the server rejects a submission with a missing required answer; optional questions can be skipped |
| Live preview | The canvas is the form as respondents see it; the play button opens the real form |
| Form list with status and response count; create, rename, duplicate, delete | `/forms` |
| Publish / unpublish with a shareable link | Share tab (and the form menu on `/forms`); the public link is `/f/<link-ending>` |
| Respondent flow: one question at a time, full screen, transitions, Enter / arrow keys, progress bar | `/f/<link-ending>`, no login needed |
| Client **and** server validation, thank-you screen | Browser checks plus `backend/app/services/answers.py` re-check every answer on submit |
| Results: list of submissions, single response in full, per-question summary, CSV export, completion rate | Results tab |
| Persistence | Everything is stored in SQL; the browser keeps no account data |
| Share page | Share tab: public link with copy button, editable link ending, QR code (download as PNG), link preview, "On your website" and "In your email" embeds, plus the full set of embed types (standard, full page, popup, slider, popover, side tab) under "Explore other ways to share" |
| Publish feedback | When a form goes live (Share tab or the forms list menu) a full-screen tick-to-send-arrow animation plays after the server accepts the publish |
| Video and Audio element | Respondents record up to 30 s (configurable, max 60 s) of video or audio in the browser (MediaRecorder). The recording is stored as a small data URL on the response (server-checked: type and size), and plays back in the single-response view |
| Address, Checkbox elements | Address (street, line 2, city, state, postcode, country; validated) and Checkbox (multi-select choices) in the Add content picker |
| Dark mode | Settings > Account > Appearance: Light, Dark or System (also a toggle on the landing page and the login/signup pages). Public forms keep the creator's own theme; everything around them follows the mode |
| Formora AI prompt | The prompt box at the bottom of the dashboard sidebar is a placeholder and answers "Feature coming soon". The AI starter on the create screen and the builder's assistant are rule-based, not an LLM |
| Placeholders ("Coming soon") | Pages, Research Flow, Outcome quiz, Completion reminder, Payment, Matrix, Question Group, Partial Submit and the AI elements are marked "Soon" |
| Bonus: logic jumps, custom themes, CSV export, partial-response tracking, file upload | Logic editor, Design panel and theme gallery, CSV button, "Starts vs Completed" funnel, file-upload question |

## Architecture

```
frontend/   Next.js app
  app/            routes: (auth) login/signup/onboarding, (app) dashboard pages, (builder) form editor, f/[id] public form
  components/     app (dashboard shell), builder (editor panels), respond (public runner; one small input component per question family in respond/inputs), results, ui (shared primitives)
  lib/            zustand store (cache + background sync), typed API client, form model, logic engine, stats
backend/    FastAPI app
  app/routers/    auth (accounts, sessions), studio (the signed-in creator's data), public (respondents)
  app/services/   answer validation, form-content sanitising, post-submit work (contacts, automations), serializers
  app/models/     SQLAlchemy tables
  tests/          pytest suite (auth, ownership, publishing, validation, public flow)
```

Request path: the browser calls `/api/v1/...` on the Next origin; Next rewrites it to FastAPI. The client store updates the
screen immediately and saves in the background (debounced), so editing feels instant while the database stays the source of truth.

## Database schema

```
users 1──* refresh_tokens            (hashed, rotating; reuse is detected)
users 1──1 user_settings             (organization, preferences, saved themes)
users 1──* workspaces 1──* forms
users 1──* forms
forms 1──* responses                 (one row per respondent; answers keyed by question id)
forms 1──* questions 1──* question_options     (rewritten from forms.content on every save)
responses 1──* response_answers *──1 questions  (one row per answered question)
users 1──* contacts                  (unique per user + email)
users 1──* automations               (run history kept as JSON on the row)
users 1──* activity_entries          (integration / automation log)
```

| Table | Key columns |
| --- | --- |
| `users` | id, email (unique), name, password_hash, lockout counters, consent / onboarding fields |
| `refresh_tokens` | id, user_id, token_hash, family_id, expires_at, revoked_at |
| `workspaces` | id, user_id, name |
| `forms` | id, user_id, workspace_id, ref (builder id), slug (public link, unique), title, status (`draft`/`published`), published_at, views, `content` (JSON: pages, fields, endings, logic, theme, settings) |
| `responses` | id, form_id, started_at, submitted_at, completed, answers (JSON), reached (JSON), device, duration_ms, ending_id |
| `questions` | id, form_id, field_id (stable builder id, unique per form), page_id, type, title, description, required, position |
| `question_options` | id, question_id, key, label, position |
| `response_answers` | id, response_id (cascade), question_id (set null if the question is removed), field_id, value (JSON); unique per response + field |
| `contacts` | id, user_id, email / email_key (unique with user), name, tags, form_ref |
| `automations` | id, user_id, form_ref, condition, action, enabled |

Design choice: a form's page and field definitions are one JSON document on `forms.content` because pages, logic rules,
themes and translations are always read and written together, and a respondent needs the whole form in a single request.
`questions` and `question_options` are kept in step with that document on every save (upserts by stable field id, rows for removed fields are deleted), and every answered question is also stored as a `response_answers` row, so the data can be queried relationally (for example per-question counts in SQL). Responses, contacts, accounts and workspaces are relational tables with foreign keys and indexes. Older databases are filled in by a backfill at startup.

## API overview

All routes are under `/api/v1`. Interactive docs: `/docs`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/change-password`; `GET/PATCH /auth/me`; `POST /auth/consent`, `/auth/onboarding` |
| Studio (needs a token) | `GET /studio/bootstrap`, `/studio/live`; `POST /studio/forms`; `PUT /studio/forms/{id}` (save, rename, publish / unpublish via `status`); `PUT /studio/forms/{id}/slug`; `DELETE /studio/forms/{id}`; response delete / bulk; workspaces, contacts, automations, settings, themes |
| Public (no login) | `GET /public/forms/{slug}`; `POST /public/forms/{slug}/view`; `PUT /public/forms/{slug}/responses/{rid}` (partial saves, then final submit); `GET /public/report/{slug}` (only if the owner shared it) |

## Assumptions

- A creator signs up with email and password (the brief allows a simplified default creator; real auth is included anyway).
- Respondents never log in. A response id generated in their browser acts as the key for updating that one response until it is submitted.
- A form can only be published when it has at least one valid question. Drafts are never served to the public.
- Integrations, email, Slack and billing are simulated (logged, no external calls); webhooks are real and SSRF-protected.
- "Create with AI" and the Ask AI bar use a built-in rule-based generator, not an external language model.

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
