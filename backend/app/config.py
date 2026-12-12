from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./typeform.db"
    frontend_origin: str = "http://localhost:3000"
    secret_key: str  # required: the app refuses to start without a strong one

    access_token_minutes: int = 15
    refresh_token_days: int = 14
    cookie_secure: bool = False      # True in production (HTTPS)
    cookie_samesite: str = "lax"

    max_failed_logins: int = 5
    lockout_minutes: int = 15

    seed_demo: bool = False                 # fill an empty database with the sample data on startup (hosted demos)

    # abuse protection
    max_body_bytes: int = 8 * 1024 * 1024   # largest accepted request body
    trust_proxy: bool = False               # read the client IP from X-Forwarded-For
    allow_private_webhooks: bool = False    # dev only: let webhooks reach localhost / LAN

    @field_validator("secret_key")
    @classmethod
    def strong_secret(cls, v: str) -> str:
        if len(v) < 32:
            raise ValueError(
                "SECRET_KEY must be at least 32 characters. Generate one with: "
                "python -c \"import secrets; print(secrets.token_urlsafe(48))\""
            )
        return v

    @field_validator("cookie_samesite")
    @classmethod
    def samesite(cls, v: str) -> str:
        v = v.lower()
        if v not in {"lax", "strict", "none"}:
            raise ValueError("COOKIE_SAMESITE must be lax, strict or none")
        return v


settings = Settings()
