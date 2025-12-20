"""Configuration management for PollutionAgent backend."""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # API Keys
    waqi_api_key: str
    openweather_api_key: str
    google_maps_api_key: Optional[str] = None  # Optional: For route analysis
    openai_api_key: str  # OpenAI API key for GPT-4o-mini
    gemini_api_key: Optional[str] = None  # Optional: Legacy, not used
    google_cloud_project: Optional[str] = None
    
    # Environment
    environment: str = "development"
    backend_url: str = "http://localhost:8000"
    
    # API Endpoints
    waqi_base_url: str = "https://api.waqi.info"
    openweather_base_url: str = "https://api.openweathermap.org/data/2.5"
    openweather_air_pollution_base_url: str = "https://api.openweathermap.org/data/2.5"
    
    class Config:
        env_file = ".env"
        case_sensitive = False
        extra = "ignore"  # Ignore extra fields in .env (for backward compatibility)


settings = Settings()

