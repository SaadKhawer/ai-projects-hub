from __future__ import annotations

import os
from pathlib import Path
from typing import List

from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

AI_HUB_ROOT = Path(__file__).resolve().parents[2]
WORKSPACE_ROOT = AI_HUB_ROOT.parent

# Load ai-hub/.env explicitly so keys are available across routers and repo adapters
load_dotenv(AI_HUB_ROOT / ".env", override=False)


class Settings(BaseSettings):
    ML_SERVICE_URL: str = "http://127.0.0.1:8001"
    CHEST_SERVICE_URL: str = "http://127.0.0.1:8002"
    BACKEND_PORT: int = 8000
    ML_SERVICE_PORT: int = 8001
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    GROQ_API_KEY: str | None = None
    GEMINI_API_KEY: str | None = None
    OPENAI_API_KEY: str | None = None
    DATABASE_URL: str | None = None
    TAVILY_API_KEY: str | None = None
    AVIATIONSTACK_API_KEY: str | None = None
    OPENWEATHER_API_KEY: str | None = None
    GROQ_MODEL: str = "openai/gpt-oss-20b"

    model_config = SettingsConfigDict(
        env_file=str(AI_HUB_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


settings = Settings()


def get_env_value(key: str) -> str | None:
    """Return non-empty environment variable value from runtime env or .env."""
    val = os.environ.get(key)
    if val is not None and val.strip():
        return val.strip()
    attr = getattr(settings, key, None)
    if isinstance(attr, str) and attr.strip():
        return attr.strip()
    return None
