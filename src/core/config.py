from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="Infinite Assignment API")
    app_version: str = Field(default="1.0.0")
    app_description: str = Field(
        default="FastAPI backend assignment for authentication, coin data, and weather data"
    )
    debug: bool = Field(default=True)
    environment: str = Field(default="development")
    enable_docs: bool = Field(default=True)

    host: str = Field(default="127.0.0.1")
    port: int = Field(default=8000)
    reload: bool = Field(default=True)

    database_url: str = Field(default="sqlite+aiosqlite:///./assignment.db")
    database_echo: bool = Field(default=False)

    api_prefix: str = Field(default="/api/v1")
    secret_key: str = Field(default="change-this-secret-before-sharing-real-data")
    access_token_expire_minutes: int = Field(default=120)

    upload_dir: str = Field(default="uploads")
    public_base_url: str = Field(default="http://127.0.0.1:8000")
    frontend_app_url: str = Field(default="http://127.0.0.1:5173")
    max_upload_size_mb: int = Field(default=3)

    binance_base_url: str = Field(default="https://data-api.binance.vision")
    weather_api_url: str = Field(
        default="https://api.data.gov.sg/v1/environment/air-temperature"
    )

    google_client_id: str | None = None
    google_client_secret: str | None = None

    cors_origins: list[str] = Field(default=["*"])
    cors_methods: list[str] = Field(default=["*"])
    cors_headers: list[str] = Field(default=["*"])


@lru_cache
def get_settings() -> Settings:
    return Settings()
