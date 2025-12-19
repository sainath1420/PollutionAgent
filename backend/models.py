"""Data models for PollutionAgent."""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class AQILevel(str, Enum):
    """Air Quality Index levels."""
    GOOD = "Good"
    MODERATE = "Moderate"
    UNHEALTHY_SENSITIVE = "Unhealthy for Sensitive Groups"
    UNHEALTHY = "Unhealthy"
    VERY_UNHEALTHY = "Very Unhealthy"
    HAZARDOUS = "Hazardous"


class PollutionData(BaseModel):
    """Pollution data from WAQI API."""
    pm25: Optional[float] = Field(None, alias="pm25", description="PM2.5 in µg/m³")
    pm10: Optional[float] = Field(None, alias="pm10", description="PM10 in µg/m³")
    no2: Optional[float] = Field(None, alias="no2", description="NO₂ in µg/m³")
    o3: Optional[float] = Field(None, alias="o3", description="O₃ in µg/m³")
    co: Optional[float] = Field(None, alias="co", description="CO in µg/m³")
    so2: Optional[float] = Field(None, alias="so2", description="SO₂ in µg/m³")
    aqi: Optional[int] = Field(None, description="Overall AQI value")
    aqi_level: Optional[AQILevel] = Field(None, description="AQI level category")
    timestamp: datetime = Field(default_factory=datetime.now)
    
    class Config:
        populate_by_name = True


class WeatherData(BaseModel):
    """Weather data from OpenWeather API."""
    temperature: float = Field(description="Temperature in Celsius")
    humidity: int = Field(description="Humidity percentage")
    wind_speed: float = Field(description="Wind speed in m/s")
    wind_direction: int = Field(description="Wind direction in degrees (0-360)")
    pressure: float = Field(description="Atmospheric pressure in hPa")
    visibility: Optional[float] = Field(None, description="Visibility in meters")
    description: str = Field(description="Weather condition description")
    timestamp: datetime = Field(default_factory=datetime.now)


class Location(BaseModel):
    """Geographic location."""
    latitude: float = Field(ge=-90, le=90, description="Latitude")
    longitude: float = Field(ge=-180, le=180, description="Longitude")
    address: Optional[str] = Field(None, description="Human-readable address")
    city: Optional[str] = Field(None, description="City name")
    country: Optional[str] = Field(None, description="Country name")


class TrendIndicator(str, Enum):
    """Trend indicators for pollution levels."""
    SPIKE = "↑"
    NORMAL = "↓"
    STABLE = "→"


class FusedData(BaseModel):
    """Fused data from multiple sources."""
    location: Location
    pollution: PollutionData
    weather: WeatherData
    trend: TrendIndicator = Field(description="Pollution trend indicator")
    anomaly_detected: bool = Field(False, description="Whether anomaly is detected")
    baseline_comparison: Optional[Dict[str, Any]] = Field(None, description="Comparison with baseline")
    timestamp: datetime = Field(default_factory=datetime.now)


class ReasoningResult(BaseModel):
    """Reasoning agent output."""
    explanation: str = Field(description="Human-readable explanation")
    primary_cause: str = Field(description="Primary cause of pollution")
    secondary_factors: List[str] = Field(default_factory=list, description="Secondary contributing factors")
    confidence_score: float = Field(ge=0, le=100, description="Confidence score (0-100)")
    sources: List[str] = Field(default_factory=list, description="Identified pollution sources")
    health_advisory: Optional[str] = Field(None, description="Health advisory message")


class Evidence(BaseModel):
    """Evidence agent output."""
    aqi_trend_summary: str = Field(description="Summary of AQI trends")
    satellite_image_url: Optional[str] = Field(None, description="URL to satellite image")
    reasoning_trace: Dict[str, Any] = Field(default_factory=dict, description="Structured reasoning trace")
    confidence_score: float = Field(ge=0, le=100, description="Confidence score")
    data_sources: List[str] = Field(default_factory=list, description="Data sources used")
    timestamp: datetime = Field(default_factory=datetime.now)


class ChatMessage(BaseModel):
    """Chat message model."""
    role: str = Field(description="Message role: user or assistant")
    content: str = Field(description="Message content")
    timestamp: datetime = Field(default_factory=datetime.now)


class ChatRequest(BaseModel):
    """Chat request model."""
    message: str = Field(description="User message")
    location: Optional[Location] = Field(None, description="Current location context")
    conversation_history: List[ChatMessage] = Field(default_factory=list, description="Conversation history")


class AnalysisResponse(BaseModel):
    """Complete analysis response."""
    location: Location
    fused_data: FusedData
    reasoning: ReasoningResult
    evidence: Evidence
    timestamp: datetime = Field(default_factory=datetime.now)

