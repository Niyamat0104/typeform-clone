from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import migrate, models  # noqa: F401  (registers tables on Base)
from .config import settings
from .database import Base, SessionLocal, engine
from .routers import auth, public, studio
from .models import User
from .services.question_sync import backfill


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    migrate.run(engine)  # adds new columns to tables created by older versions
    with SessionLocal() as db:
        backfill(db)  # fills questions / answers for forms saved before those tables existed
        empty = db.query(User).first() is None
    if settings.seed_demo and empty:
        from .seed import run as seed_demo
        seed_demo()
    yield


app = FastAPI(title="Typeform Clone API", version="0.3.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def harden(request: Request, call_next):
    """Reject oversized bodies up front and add safe default response headers."""
    length = request.headers.get("content-length")
    if length and length.isdigit() and int(length) > settings.max_body_bytes:
        return JSONResponse({"detail": "Request is too large"}, status_code=413)
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    if request.url.path.startswith(("/api/v1/auth", "/api/v1/studio")):
        response.headers["Cache-Control"] = "no-store"  # never cache account data
    return response


for r in (auth.router, studio.router, public.router):
    app.include_router(r, prefix="/api/v1")


@app.get("/api/v1/health")
def health():
    return {"status": "ok"}
