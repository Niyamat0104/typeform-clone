from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./typeform.db"
    frontend_origin: str = "http://localhost:3000"
    secret_key: str  # required: the app refuses to start without it

    access_token_minutes: int = 15
    refresh_token_days: int = 14
    cookie_secure: bool = False      # True in production (HTTPS)
    cookie_samesite: str = "lax"

    max_failed_logins: int = 5
    lockout_minutes: int = 15


settings = Settings()