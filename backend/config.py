"""Configuration management for PollutionAgent backend."""
import os
import re
from typing import Optional, List
from dotenv import load_dotenv
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

load_dotenv()


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # API Keys
    waqi_api_key: str = os.getenv("WAQI_API_KEY")
    openweather_api_key: str = os.getenv("OPENWEATHER_API_KEY")
    google_maps_api_key: Optional[str] = os.getenv("GOOGLE_MAPS_API_KEY")
    openai_api_key: str = os.getenv("OPENAI_API_KEY")
    gemini_api_key: Optional[str] = None  # Optional: Legacy, not used
    google_cloud_project: Optional[str] = os.getenv("GOOGLE_CLOUD_PROJECT")

    # Google Cloud Credentials (for GoogleMapTools)
    # Can be set via environment variable GOOGLE_APPLICATION_CREDENTIALS (path to JSON file)
    # Or via GOOGLE_CREDENTIALS_PATH in .env file
    google_credentials_path: Optional[str] = os.getenv("GOOGLE_CREDENTIALS_PATH") or os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
    """Unified application settings using environment variables."""

    # Application Settings
    title: str = Field(default="PollutionAgent API", env="APP_TITLE")
    version: str = Field(default="1.0.0", env="APP_VERSION")
    description: str = Field(
        default="AI-powered environmental investigator for air pollution analysis",
        env="APP_DESCRIPTION"
    )

    # Environment
    environment: str = Field(default="development", env="ENVIRONMENT")
    backend_url: str = Field(default="http://localhost:8000", env="BACKEND_URL")
    frontend_url: str = Field(default="http://localhost:5173", env="FRONTEND_URL")

    # CORS Configuration
    cors_origin_list: Optional[List[str]] = Field(default=None, validate_default=True, env="CORS_ORIGIN_LIST")

    # API Keys - Required
    openweather_api_key: str = Field(env="OPENWEATHER_API_KEY")
    openai_api_key: str = Field(env="OPENAI_API_KEY", description="OpenAI API key for GPT-4o-mini")

    # API Keys - Optional
    waqi_api_key: Optional[str] = Field(default=None, env="WAQI_API_KEY", description="WAQI API for ground-based AQI data")
    google_maps_api_key: Optional[str] = Field(default=None, env="GOOGLE_MAPS_API_KEY", description="For route analysis")
    gemini_api_key: Optional[str] = Field(default=None, env="GEMINI_API_KEY", description="Legacy, not used")
    google_cloud_project: Optional[str] = Field(default=None, env="GOOGLE_CLOUD_PROJECT")
    
    # API Endpoints
    waqi_base_url: str = Field(default="https://api.waqi.info", env="WAQI_BASE_URL")
    openweather_base_url: str = Field(
        default="https://api.openweathermap.org/data/2.5",
        env="OPENWEATHER_BASE_URL"
    )
    openweather_air_pollution_base_url: str = Field(
        default="https://api.openweathermap.org/data/2.5",
        env="OPENWEATHER_AIR_POLLUTION_BASE_URL"
    )
    
    @field_validator("waqi_api_key", mode="before")
    @classmethod
    def strip_quotes_from_waqi_key(cls, v):
        """Strip quotes from WAQI API key if present in .env file."""
        if v and isinstance(v, str):
            return v.strip('"').strip("'")
        return v

    @field_validator("openweather_api_key", mode="before")
    @classmethod
    def strip_quotes_from_openweather_key(cls, v):
        """Strip quotes from OpenWeather API key if present in .env file."""
        if v and isinstance(v, str):
            return v.strip('"').strip("'")
        return v

    @field_validator("openai_api_key", mode="before")
    @classmethod
    def strip_quotes_from_openai_key(cls, v):
        """Strip quotes from OpenAI API key if present in .env file."""
        if v and isinstance(v, str):
            return v.strip('"').strip("'")
        return v

    @field_validator("cors_origin_list", mode="before")
    @classmethod
    def set_cors_origin_list(cls, cors_origin_list, info):
        """Set CORS origin list with default localhost origins."""
        valid_cors = cors_origin_list or []

        # Convert to list if it's a string (from env var)
        if isinstance(valid_cors, str):
            # Handle comma-separated string from env
            valid_cors = [origin.strip() for origin in valid_cors.split(",") if origin.strip()]

        # Ensure it's a list
        if not isinstance(valid_cors, list):
            valid_cors = []

        # Add frontend_url if available
        # Note: field validators run in order, but we can't easily access other fields in 'before' validator if they haven't been validated yet.
        # However, accessing raw env vars or default is possible.
        # Ideally, we should use 'after' validator or 'model_validator' to access other fields.
        # For 'before' validator, we can rely on environment variable directly or defaults if we want to be simple,
        # but here we can add defaults at the end.

        # Add default localhost if not present
        if "http://localhost:5173" not in valid_cors:  # Vite default port
            valid_cors.append("http://localhost:5173")

        return valid_cors

    @field_validator("cors_origin_list", mode="after")
    @classmethod
    def append_frontend_url(cls, v, info):
        """Append frontend_url to cors_origin_list."""
        if info.data.get("frontend_url") and info.data["frontend_url"] not in v:
            v.append(info.data["frontend_url"])
        return v

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )


settings = Settings()

# Debug: Check if WAQI API key is loaded
if settings.waqi_api_key:
    print(f"✓ WAQI API key loaded (length: {len(settings.waqi_api_key)})")
else:
    print("⚠ WAQI API key not found in .env file or environment variables")

# Debug: Show CORS origins
if settings.cors_origin_list:
    print(f"✓ CORS origins configured: {settings.cors_origin_list}")
else:
    print("⚠ CORS origins not configured, using defaults")

