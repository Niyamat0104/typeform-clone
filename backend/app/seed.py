"""Sample data so a fresh install is usable straight away.

    python -m app.seed

Creates (or refreshes) one demo creator with three forms (two published, one draft) that use mixed
question types, plus a believable set of responses and contacts. Safe to run repeatedly: the demo
account's forms are rebuilt each time, nobody else's data is touched.

Login: demo@formora.dev / DemoPass123
"""
import random
import secrets

from sqlalchemy import delete, select

from .database import Base, SessionLocal, engine
from . import migrate, models  # noqa: F401
from .models import Contact, Form, FormResponse, User, Workspace, utcnow
from .security import hash_password
from .services.question_sync import sync_answers, sync_questions

DEMO_EMAIL = "demo@formora.dev"
DEMO_PASSWORD = "DemoPass123"
WS_ID = "wsdemo000000001"

THEME = {
    "id": "t-aubergine", "name": "Aubergine", "font": "var(--font-dm-sans), system-ui, sans-serif",
    "background": "#3b1f4d", "question": "#ffffff", "answer": "#e4bdf7", "button": "#e4bdf7",
    "buttonText": "#3b1f4d", "radius": "md", "logoAlign": "left",
}


def _choices(*labels: str) -> list[dict]:
    return [{"id": f"c{i}", "label": label} for i, label in enumerate(labels)]


def _content(pages: list[list[dict]], title: str, welcome: str | None = None) -> dict:
    return {
        "welcome": {"enabled": bool(welcome), "title": welcome or "Welcome!", "description": "It only takes a minute.", "buttonText": "Start"},
        "pages": [{"id": f"p{i}", "fields": fields} for i, fields in enumerate(pages, 1)],
        "endings": [{"id": "e1", "kind": "ending", "title": "Thanks for completing this form!", "description": "Your answers were saved.", "buttonText": ""}],
        "logic": [], "variables": [], "hiddenFields": [], "scoring": False,
        "theme": THEME,
        "settings": {"removeBranding": False, "closedMessage": "This form is now closed.", "showProgress": True,
                     "showNumbers": True, "notifyEmail": "", "languages": [], "translations": {}, "reportShared": False},
        "share": {"embedType": "standard", "width": 100, "height": 500, "buttonText": "Launch form", "hideHeaders": False, "opacity": 100},
        "integrations": {},
    }


def _f(fid: str, ftype: str, title: str, required: bool = False, **extra) -> dict:
    return {"id": fid, "type": ftype, "title": title, "required": required, **extra}


SURVEY = _content([
    [_f("s1", "short_text", "What's your name?", True)],
    [_f("s2", "email", "What's your email address?", True)],
    [_f("s3", "multiple_choice", "How did you hear about us?", True, choices=_choices("Search", "Friend", "Social media", "Advert"))],
    [_f("s4", "rating", "How would you rate your experience?", True, steps=5, shape="star")],
    [_f("s5", "nps", "How likely are you to recommend us?", True, leftLabel="Not at all likely", rightLabel="Extremely likely")],
    [_f("s6", "yes_no", "Would you buy from us again?", choices=[{"id": "yes", "label": "Yes"}, {"id": "no", "label": "No"}])],
    [_f("s7", "long_text", "Anything we could do better?", description="Optional, but we read every reply.")],
], "Customer satisfaction survey", welcome="We'd love your feedback")

EVENT = _content([
    [_f("e_name", "short_text", "Full name", True)],
    [_f("e_mail", "email", "Email", True)],
    [_f("e_tier", "dropdown", "Which ticket would you like?", True, choices=_choices("Standard", "VIP", "Student"))],
    [_f("e_n", "number", "How many guests are you bringing?", False, min=0, max=5)],
    [_f("e_diet", "multiple_choice", "Any dietary requirements?", choices=_choices("None", "Vegetarian", "Vegan", "Gluten free"))],
], "Workshop registration")

DRAFT = _content([[_f("j1", "short_text", "What role are you applying for?", True)],
                  [_f("j2", "long_text", "Tell us about yourself")]], "Job application (draft)")

NAMES = ["Ava Patel", "Liam Chen", "Noah Singh", "Mia Garcia", "Ethan Brown", "Zoe Kim", "Lucas Rossi", "Ella Novak",
         "Mason Lee", "Isla Ahmed", "Leo Martin", "Aria Silva", "Owen Park", "Nora Ali", "Finn Walsh", "Ruby Sato"]


def _upsert_user(db) -> User:
    user = db.scalar(select(User).where(User.email == DEMO_EMAIL))
    if user is None:
        user = User(email=DEMO_EMAIL, name="Demo Creator", password_hash=hash_password(DEMO_PASSWORD))
        db.add(user)
    user.terms_accepted_at = user.onboarding_completed_at = utcnow()
    user.terms_version = "2024-01"
    user.onboarding_purpose, user.onboarding_goal = "work", "feedback"
    db.commit()
    return user


def _answers_survey(rng: random.Random, name: str, email: str, partial: bool) -> dict:
    a = {"s1": name, "s2": email, "s3": rng.choice(["c0", "c1", "c2", "c3"]), "s4": rng.choice([3, 4, 4, 5, 5, 2])}
    if not partial:
        a.update(s5=rng.randint(4, 10), s6=rng.choice(["yes", "yes", "no"]),
                 s7=rng.choice(["Faster delivery please.", "Loved it!", "More colour options.", ""]))
    return a


def _answers_event(rng: random.Random, name: str, email: str, partial: bool) -> dict:
    a = {"e_name": name, "e_mail": email, "e_tier": rng.choice(["c0", "c1", "c2"])}
    if not partial:
        a.update(e_n=rng.randint(0, 3), e_diet=rng.choice(["c0", "c0", "c1", "c2", "c3"]))
    return a


def run() -> None:
    Base.metadata.create_all(engine)
    migrate.run(engine)
    rng = random.Random(7)  # deterministic: the same sample data every time
    now = int(utcnow().timestamp() * 1000)
    with SessionLocal() as db:
        user = _upsert_user(db)
        if not db.get(Workspace, WS_ID):
            db.add(Workspace(id=WS_ID, user_id=user.id, name="My workspace"))
        db.execute(delete(Form).where(Form.user_id == user.id))  # responses cascade
        db.execute(delete(Contact).where(Contact.user_id == user.id))
        db.commit()

        specs = [
            ("demoform0001", "Customer satisfaction survey", "demo-survey", "published", SURVEY, _answers_survey, 28, ["s3", "s4"]),
            ("demoform0002", "Workshop registration", "demo-workshop", "published", EVENT, _answers_event, 14, []),
            ("demoform0003", "Job application (draft)", "demo-job", "draft", DRAFT, None, 0, []),
        ]
        seen: set[str] = set()
        for ref, title, slug, status, content, make, count, _ in specs:
            form = Form(user_id=user.id, ref=ref, workspace_id=WS_ID, title=title, slug=slug, status=status, content=content,
                        views=int(count * 1.6), published_at=utcnow() if status == "published" else None)
            db.add(form)
            db.flush()
            sync_questions(db, form)
            for i in range(count):
                name, partial = NAMES[i % len(NAMES)], i % 7 == 6
                email = f"{name.split()[0].lower()}{i}@example.com"
                started = now - rng.randint(1, 13) * 86_400_000 - rng.randint(0, 80_000_000)
                duration = rng.randint(25_000, 140_000)
                resp = FormResponse(
                    id=secrets.token_hex(10), form_id=form.id, started_at=started,
                    submitted_at=None if partial else started + duration, completed=not partial,
                    answers=make(rng, name, email, partial),
                    reached=[p["id"] for p in content["pages"]][: 4 if partial else None],
                    ending_id=None if partial else "e1", duration_ms=None if partial else duration,
                    device=rng.choice(["desktop", "desktop", "mobile"]),
                )
                db.add(resp)
                db.flush()
                sync_answers(db, form, resp)
                if not partial and email not in seen:
                    seen.add(email)
                    db.add(Contact(id="ct" + secrets.token_hex(8), user_id=user.id, email=email, email_key=email.lower(),
                                   name=name, form_ref=ref, tags=[], created_at=started))
        db.commit()
    print(f"Seeded demo data. Log in with {DEMO_EMAIL} / {DEMO_PASSWORD}")


if __name__ == "__main__":
    run()
