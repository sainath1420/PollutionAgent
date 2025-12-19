"""Configuration management for PollutionAgent backend."""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # API Keys
    waqi_api_key: str
    openweather_api_key: str
    google_maps_api_key: str
    gemini_api_key: str
    google_cloud_project: Optional[str] = None
    
    # Environment
    environment: str = "development"
    backend_url: str = "http://localhost:8000"
    
    # API Endpoints
    waqi_base_url: str = "https://api.waqi.info"
    openweather_base_url: str = "https://api.openweathermap.org/data/2.5"
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()

