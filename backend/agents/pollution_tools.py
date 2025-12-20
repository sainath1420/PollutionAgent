"""Pollution Agent Tools - Agno tools for pollution analysis."""
from agno.tools import tool
from typing import Dict, Any, Optional
from models import Location, PollutionData, WeatherData, FusedData, ReasoningResult, Evidence
from agents.data_agent import DataAgent
from agents.fusion_agent import FusionAgent
from agents.reasoning_agent import ReasoningAgent
from agents.evidence_agent import EvidenceAgent


# Initialize agents (singleton pattern)
_data_agent = None
_fusion_agent = None
_reasoning_agent = None
_evidence_agent = None


def _get_data_agent():
    global _data_agent
    if _data_agent is None:
        _data_agent = DataAgent()
    return _data_agent


def _get_fusion_agent():
    global _fusion_agent
    if _fusion_agent is None:
        _fusion_agent = FusionAgent()
    return _fusion_agent


def _get_reasoning_agent():
    global _reasoning_agent
    if _reasoning_agent is None:
        _reasoning_agent = ReasoningAgent()
    return _reasoning_agent


def _get_evidence_agent():
    global _evidence_agent
    if _evidence_agent is None:
        _evidence_agent = EvidenceAgent()
    return _evidence_agent


@tool()
async def analyze_pollution_location(
    latitude: float,
    longitude: float,
    address: Optional[str] = None
) -> Dict[str, Any]:
    """
    Analyze air pollution for a specific location.
    
    Args:
        latitude: Latitude of the location
        longitude: Longitude of the location
        address: Optional address string
        
    Returns:
        Dictionary with pollution data, weather data, reasoning, and evidence
    """
    location = Location(latitude=latitude, longitude=longitude, address=address)
    
    # Fetch data
    data_agent = _get_data_agent()
    data = await data_agent.fetch_all_data(location)
    pollution = data["pollution"]
    weather = data["weather"]
    
    # Fuse data
    fusion_agent = _get_fusion_agent()
    fused_data = fusion_agent.fuse_data(location, pollution, weather)
    
    # Generate reasoning
    reasoning_agent = _get_reasoning_agent()
    reasoning = await reasoning_agent.reason_about_pollution(fused_data, location)
    
    # Generate evidence
    evidence_agent = _get_evidence_agent()
    evidence = await evidence_agent.generate_evidence(fused_data, reasoning, location)
    
    return {
        "location": {
            "latitude": location.latitude,
            "longitude": location.longitude,
            "address": location.address
        },
        "pollution": {
            "aqi": pollution.aqi,
            "aqi_level": pollution.aqi_level.value if pollution.aqi_level else None,
            "pm25": pollution.pm25,
            "pm10": pollution.pm10,
            "no2": pollution.no2,
            "o3": pollution.o3,
            "co": pollution.co,
            "so2": pollution.so2
        },
        "weather": {
            "temperature": weather.temperature,
            "humidity": weather.humidity,
            "wind_speed": weather.wind_speed,
            "wind_direction": weather.wind_direction,
            "pressure": weather.pressure,
            "visibility": weather.visibility,
            "description": weather.description
        },
        "reasoning": {
            "explanation": reasoning.explanation,
            "primary_cause": reasoning.primary_cause,
            "secondary_factors": reasoning.secondary_factors,
            "confidence_score": reasoning.confidence_score,
            "sources": reasoning.sources,
            "health_advisory": reasoning.health_advisory
        },
        "evidence": {
            "aqi_trend_summary": evidence.aqi_trend_summary,
            "confidence_score": evidence.confidence_score,
            "data_sources": evidence.data_sources
        }
    }


@tool()
async def get_pollution_data(
    latitude: float,
    longitude: float
) -> Dict[str, Any]:
    """
    Get raw pollution data for a location.
    
    Args:
        latitude: Latitude of the location
        longitude: Longitude of the location
        
    Returns:
        Dictionary with pollution metrics
    """
    location = Location(latitude=latitude, longitude=longitude)
    data_agent = _get_data_agent()
    pollution = await data_agent.fetch_pollution_data(location)
    
    return {
        "pm25": pollution.pm25,
        "pm10": pollution.pm10,
        "no2": pollution.no2,
        "o3": pollution.o3,
        "co": pollution.co,
        "so2": pollution.so2,
        "aqi": pollution.aqi,
        "aqi_level": pollution.aqi_level.value if pollution.aqi_level else None,
        "timestamp": pollution.timestamp.isoformat()
    }


@tool()
async def get_weather_data(
    latitude: float,
    longitude: float
) -> Dict[str, Any]:
    """
    Get weather data for a location.
    
    Args:
        latitude: Latitude of the location
        longitude: Longitude of the location
        
    Returns:
        Dictionary with weather metrics
    """
    location = Location(latitude=latitude, longitude=longitude)
    data_agent = _get_data_agent()
    weather = await data_agent.fetch_weather_data(location)
    
    return {
        "temperature": weather.temperature,
        "humidity": weather.humidity,
        "wind_speed": weather.wind_speed,
        "wind_direction": weather.wind_direction,
        "pressure": weather.pressure,
        "visibility": weather.visibility,
        "description": weather.description,
        "timestamp": weather.timestamp.isoformat()
    }

