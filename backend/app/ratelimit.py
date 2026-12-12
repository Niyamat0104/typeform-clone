"""Small in-memory sliding-window rate limiter (per process).

Good enough for a single server. Behind several workers or machines, move the counters to
Redis or put a rate limit at the reverse proxy."""
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

from .config import settings

_hits: dict[str, deque[float]] = defaultdict(deque)


def client_ip(request: Request) -> str:
    if settings.trust_proxy:
        fwd = request.headers.get("x-forwarded-for")
        if fwd:
            return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def limit(name: str, count: int, per_seconds: int):
    """FastAPI dependency: allow `count` requests per `per_seconds` from one IP."""

    def dep(request: Request) -> None:
        now = time.monotonic()
        key = f"{name}:{client_ip(request)}"
        q = _hits[key]
        while q and now - q[0] > per_seconds:
            q.popleft()
        if len(q) >= count:
            raise HTTPException(429, "Too many requests. Please slow down.")
        q.append(now)
        if len(_hits) > 50_000:  # keep memory bounded
            for k in [k for k, v in _hits.items() if not v or now - v[-1] > per_seconds][:10_000]:
                _hits.pop(k, None)

    return dep


def reset() -> None:  # used by tests
    _hits.clear()
