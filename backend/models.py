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
    satellite_image_url: Optional[str] = Field(None, description="Legacy field - kept for backward compatibility")
    satellite_images: Optional[Dict[str, Any]] = Field(None, description="Legacy field - kept for backward compatibility")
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


class RouteSegment(BaseModel):
    """A segment of a route with pollution data."""
    start_location: Location
    end_location: Location
    distance_meters: float = Field(description="Distance in meters")
    duration_seconds: int = Field(description="Duration in seconds")
    pollution: PollutionData
    weather: WeatherData
    polyline: Optional[str] = Field(None, description="Encoded polyline for visualization")


class Route(BaseModel):
    """A complete route with multiple segments."""
    route_id: str = Field(description="Unique route identifier")
    summary: str = Field(description="Route summary (e.g., 'via Highway 401')")
    start_location: Location
    end_location: Location
    total_distance_meters: float = Field(description="Total distance in meters")
    total_duration_seconds: int = Field(description="Total duration in seconds")
    segments: List[RouteSegment] = Field(default_factory=list, description="Route segments")
    average_aqi: Optional[float] = Field(None, description="Average AQI along route")
    max_aqi: Optional[float] = Field(None, description="Maximum AQI along route")
    pollution_exposure_score: float = Field(ge=0, le=100, description="Overall pollution exposure score (0-100, lower is better)")
    health_rating: str = Field(description="Health rating: Excellent, Good, Moderate, Poor, Unhealthy")


class RouteComparison(BaseModel):
    """Comparison of multiple routes."""
    routes: List[Route] = Field(description="List of routes to compare")
    recommended_route_id: str = Field(description="ID of recommended route")
    comparison_summary: str = Field(description="Summary of route comparison")
    timestamp: datetime = Field(default_factory=datetime.now)


class RouteRequest(BaseModel):
    """Request for route analysis."""
    origin: Location = Field(description="Start location")
    destination: Location = Field(description="Destination location")
    travel_mode: str = Field(default="driving", description="Travel mode: driving, walking, bicycling, transit")
    alternatives: bool = Field(default=True, description="Whether to return alternative routes")


class AnalysisResponse(BaseModel):
    """Complete analysis response."""
    location: Location
    fused_data: FusedData
    reasoning: ReasoningResult
    evidence: Evidence
    timestamp: datetime = Field(default_factory=datetime.now)


class RouteAnalysisResponse(BaseModel):
    """Route analysis response."""
    route_comparison: RouteComparison
    reasoning: ReasoningResult
    evidence: Evidence
    timestamp: datetime = Field(default_factory=datetime.now)


class TravelRequest(BaseModel):
    """Travel planning request."""
    query: str = Field(description="Natural language travel query or chat message")
    user_lat: Optional[float] = Field(None, description="Optional user latitude")
    user_lon: Optional[float] = Field(None, description="Optional user longitude")
    session_id: Optional[str] = Field(
        None, 
        description="Optional session ID for chat continuation. If not provided, a new session will be created and the session_id will be returned in the response. Store this session_id and include it in subsequent requests to continue the conversation."
    )


class TravelResponse(BaseModel):
    """Travel planning or chat response."""
    session_id: str = Field(description="Session ID for chat continuation. Store this and include it in subsequent requests to maintain conversation context.")
    type: Optional[str] = Field(None, description="Response type: 'chat' for conversational responses, None for route planning JSON")
    response: Optional[str] = Field(None, description="Chat response text (only present when type='chat')")


class TripSessionCreate(BaseModel):
    """Request model for creating a trip session."""
    travel_data: Dict[str, Any] = Field(description="Full travel response data")
    title: Optional[str] = Field(None, description="Optional title for the trip")
    origin: Optional[str] = Field(None, description="Origin address")
    destination: Optional[str] = Field(None, description="Destination address")


class TripSessionResponse(BaseModel):
    """Response model for trip session."""
    id: int
    session_id: str
    created_at: datetime
    updated_at: datetime
    title: Optional[str]
    origin: Optional[str]
    destination: Optional[str]
    travel_data: Dict[str, Any]
    route_count: int
    recommended_route_id: Optional[str]
    
    class Config:
        from_attributes = True
