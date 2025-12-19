"""Agno-based agent system for PollutionAgent with AG-UI integration."""
try:
    from agno.agent.agent import Agent
    from agno.app.agui.app import AGUIApp
    from agno.models.google import Gemini
    from agno.tools import Toolkit
    AGNO_AVAILABLE = True
except ImportError:
    AGNO_AVAILABLE = False
    print("Warning: Agno not installed. Install with: pip install agno ag-ui-protocol")

from typing import Optional
import httpx
from datetime import datetime
from config import settings
from models import Location, PollutionData, WeatherData, FusedData, ReasoningResult

# Import our existing agents for reuse
from agents.data_agent import DataAgent
from agents.fusion_agent import FusionAgent
from agents.reasoning_agent import ReasoningAgent
from agents.evidence_agent import EvidenceAgent


class PollutionAgentTools:
    """Tools for the PollutionAgent to interact with data sources."""
    
    def __init__(self):
        self.data_agent = DataAgent()
        self.fusion_agent = FusionAgent()
        self.reasoning_agent = ReasoningAgent()
        self.evidence_agent = EvidenceAgent()
    
    async def analyze_location(self, latitude: float, longitude: float) -> dict:
        """
        Analyze pollution for a given location.
        
        Args:
            latitude: Location latitude
            longitude: Location longitude
            
        Returns:
            Complete analysis with pollution data, reasoning, and evidence
        """
        location = Location(latitude=latitude, longitude=longitude)
        
        # Fetch data
        data = await self.data_agent.fetch_all_data(location)
        pollution = data["pollution"]
        weather = data["weather"]
        
        # Fuse data
        fused_data = self.fusion_agent.fuse_data(location, pollution, weather)
        
        # Generate reasoning
        reasoning = await self.reasoning_agent.reason_about_pollution(fused_data, location)
        
        # Generate evidence
        evidence = self.evidence_agent.generate_evidence(fused_data, reasoning, location)
        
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
                "o3": pollution.o3
            },
            "weather": {
                "temperature": weather.temperature,
                "wind_speed": weather.wind_speed,
                "wind_direction": weather.wind_direction,
                "humidity": weather.humidity,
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
            },
            "trend": fused_data.trend.value,
            "anomaly_detected": fused_data.anomaly_detected
        }
    
    async def get_pollution_data(self, latitude: float, longitude: float) -> dict:
        """
        Get raw pollution data for a location.
        
        Args:
            latitude: Location latitude
            longitude: Location longitude
            
        Returns:
            Pollution data dictionary
        """
        location = Location(latitude=latitude, longitude=longitude)
        pollution = await self.data_agent.fetch_pollution_data(location)
        
        return {
            "pm25": pollution.pm25,
            "pm10": pollution.pm10,
            "no2": pollution.no2,
            "o3": pollution.o3,
            "co": pollution.co,
            "so2": pollution.so2,
            "aqi": pollution.aqi,
            "aqi_level": pollution.aqi_level.value if pollution.aqi_level else None
        }
    
    async def get_weather_data(self, latitude: float, longitude: float) -> dict:
        """
        Get weather data for a location.
        
        Args:
            latitude: Location latitude
            longitude: Location longitude
            
        Returns:
            Weather data dictionary
        """
        location = Location(latitude=latitude, longitude=longitude)
        weather = await self.data_agent.fetch_weather_data(location)
        
        return {
            "temperature": weather.temperature,
            "humidity": weather.humidity,
            "wind_speed": weather.wind_speed,
            "wind_direction": weather.wind_direction,
            "pressure": weather.pressure,
            "visibility": weather.visibility,
            "description": weather.description
        }


def create_pollution_agent():
    """Create the main PollutionAgent using Agno."""
    
    if not AGNO_AVAILABLE:
        return None
    
    # Initialize tools
    pollution_tools = PollutionAgentTools()
    
    # Create toolkit with custom tools
    toolkit = Toolkit(
        name="PollutionAgentTools",
        tools=[
            pollution_tools.analyze_location,
            pollution_tools.get_pollution_data,
            pollution_tools.get_weather_data,
        ]
    )
    
    # Create agent with Gemini
    agent = Agent(
        name="PollutionAgent",
        model=Gemini(
            id="gemini-pro",
            api_key=settings.gemini_api_key
        ),
        instructions="""You are PollutionAgent, an AI-powered environmental investigator that explains why air pollution is happening.

Your capabilities:
1. Analyze air quality for any location worldwide
2. Explain pollution causes using real-time data
3. Provide evidence-backed reasoning
4. Answer questions about air quality in natural language
5. Dynamically render UI components based on user requests

When users ask you to:
- "Show me pollution data for [location]" → Use analyze_location tool and render a pollution dashboard
- "What's the air quality like?" → Get current location and analyze
- "Why is the air bad here?" → Analyze and explain the causes
- "Compare pollution at two locations" → Analyze both and create comparison view

Always provide:
- Clear explanations in plain language
- Evidence-backed reasoning
- Health advisories when AQI is unhealthy
- Visual components when appropriate (maps, charts, dashboards)

Be conversational, helpful, and focus on actionable insights.""",
        add_datetime_to_instructions=True,
        markdown=True,
        tools=[toolkit],
    )
    
    return agent


def create_agui_app():
    """Create AG-UI app for CopilotKit integration."""
    
    if not AGNO_AVAILABLE:
        return None
    
    agent = create_pollution_agent()
    if not agent:
        return None
    
    agui_app = AGUIApp(
        agent=agent,
        name="PollutionAgent",
        app_id="pollutionagent",
        description="An AI-powered environmental investigator that explains why air pollution is happening — not just how bad it is.",
    )
    
    return agui_app

