"""Runtime settings for the calling module.

Defaults are for local development. Production deployments must override the
token pepper, webhook secret, and service token, and should run Alembic with
AUTO_CREATE_SCHEMA disabled.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./calling.db"
    auto_create_schema: bool = True
    seed_demo_data: bool = True
    token_pepper: str = "dev-pepper"
    webhook_secret: str = "dev-webhook-secret"
    service_token: str = "dev-service-token"
    calling_provider: str = "mock"
    management_summary_enabled: bool = True
    data_retention_days: int = 365
    recording_consent_required: bool = True
    webhook_tolerance_seconds: int = 300


settings = Settings()
