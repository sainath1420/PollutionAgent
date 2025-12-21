"""Configuration management for PollutionAgent backend."""
from typing import Optional, List
from dotenv import load_dotenv
from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

load_dotenv()


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # =====================
    # Application metadata
    # =====================
    title: str = Field(default="PollutionAgent API", env="APP_TITLE")
    version: str = Field(default="1.0.0", env="APP_VERSION")
    description: str = Field(
        default="AI-powered environmental investigator for air pollution analysis",
        env="APP_DESCRIPTION",
    )

    environment: str = Field(default="development", env="ENVIRONMENT")
    backend_url: str = Field(default="http://localhost:8080", env="BACKEND_URL")
    frontend_url: Optional[str] = Field(default=None, env="FRONTEND_URL")

    # =====================
    # Required API keys
    # =====================
    openweather_api_key: str = Field(..., env="OPENWEATHER_API_KEY")
    openai_api_key: str = Field(..., env="OPENAI_API_KEY")

    # =====================
    # Optional API keys
    # =====================
    waqi_api_key: Optional[str] = Field(default=None, env="WAQI_API_KEY")
    google_maps_api_key: Optional[str] = Field(default=None, env="GOOGLE_MAPS_API_KEY")
    gemini_api_key: Optional[str] = Field(default=None, env="GEMINI_API_KEY")

    # =====================
    # Google Cloud
    # =====================
    google_cloud_project: Optional[str] = Field(default=None, env="GOOGLE_CLOUD_PROJECT")
    google_credentials_path: Optional[str] = Field(
        default=None, env="GOOGLE_APPLICATION_CREDENTIALS"
    )

    # Google Cloud Credentials
    google_credentials_path: Optional[str] = Field(default=None, env="GOOGLE_APPLICATION_CREDENTIALS")
    
    # Database Configuration (Supabase/PostgreSQL)
    database_url: Optional[str] = Field(default=None, description="PostgreSQL connection string (Supabase)", env="DATABASE_URL")

    # API Endpoints
    # =====================
    # CORS
    # =====================
    cors_origin_list: Optional[List[str]] = Field(
        default=None, validate_default=True, env="CORS_ORIGIN_LIST"
    )

    # =====================
    # External APIs
    # =====================
    waqi_base_url: str = Field(default="https://api.waqi.info", env="WAQI_BASE_URL")
    openweather_base_url: str = Field(
        default="https://api.openweathermap.org/data/2.5",
        env="OPENWEATHER_BASE_URL",
    )
    openweather_air_pollution_base_url: str = Field(
        default="https://api.openweathermap.org/data/2.5",
        env="OPENWEATHER_AIR_POLLUTION_BASE_URL",
    )

    # =====================
    # Validators
    # =====================
    @field_validator(
        "waqi_api_key",
        "openweather_api_key",
        "openai_api_key",
        mode="before",
    )
    @classmethod
    def strip_quotes(cls, v):
        if v and isinstance(v, str):
            return v.strip('"').strip("'")
        return v

    @field_validator("cors_origin_list", mode="before")
    @classmethod
    def parse_cors_origin_list(cls, v):
        origins = []

        if isinstance(v, str):
            origins = [o.strip() for o in v.split(",") if o.strip()]
        elif isinstance(v, list):
            origins = v

        return origins if origins else None

    @model_validator(mode="after")
    def add_frontend_url_to_cors(self):
        """Add FRONTEND_URL to CORS origins if provided."""
        origins = []
        
        # Start with existing CORS origins
        if self.cors_origin_list:
            origins = list(self.cors_origin_list)
        
        # Add FRONTEND_URL if provided and not already in list
        if self.frontend_url and self.frontend_url not in origins:
            origins.append(self.frontend_url)
        
        # Always add localhost for development
        if "http://localhost:5173" not in origins:
            origins.append("http://localhost:5173")
        
        # Update cors_origin_list
        self.cors_origin_list = origins if origins else None
        
        return self

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


settings = Settings()
