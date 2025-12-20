"""Agno-based agent system for PollutionAgent with AG-UI integration."""
AGNO_AVAILABLE = True
AGUI_AVAILABLE = False
from agno.models.openai import OpenAIChat
# Try to import Agno core components FIRST (before config to avoid circular issues)
try:
    from agno.agent.agent import Agent
    from agno.models.google import Gemini
    from agno.tools import Toolkit
    AGNO_AVAILABLE = True
    # Agno is installed successfully - no warning needed
except ImportError as e:
    AGNO_AVAILABLE = False
    # Check if agno package exists at all
    import importlib.util
    spec = importlib.util.find_spec("agno")
    if spec is None:
        # Agno not installed - this is expected if user doesn't have it
        pass  # Don't print warning - it's optional
    else:
        # Agno package exists but import failed - might be version/path issue
        pass  # Silent - will work without Agno

# Try to import AG-UI (separate package or different path in newer versions)
if AGNO_AVAILABLE:
    try:
        # Try different possible import paths for AG-UI
        try:
            from agno.app.agui.app import AGUIApp
            AGUI_AVAILABLE = True
        except ImportError:
            try:
                from agno.integrations.agui import AGUIApp
                AGUI_AVAILABLE = True
            except ImportError:
                # AG-UI might be a separate package or not available in this version
                AGUI_AVAILABLE = False
                # Silent - backend works without AG-UI (CopilotKit can work without AG-UI)
    except Exception:
        AGUI_AVAILABLE = False

# Now import other dependencies (after Agno check)
from typing import Optional
import httpx
from datetime import datetime

# Import config with error handling
try:
    from config import settings
except Exception:
    # Config not available - will fail when actually used
    settings = None

from models import Location, PollutionData, WeatherData, FusedData, ReasoningResult

# Import our existing agents for reuse
from agents.data_agent import DataAgent
from agents.route_data_agent import RouteDataAgent
from agents.route_fusion_agent import RouteFusionAgent
from agents.fusion_agent import FusionAgent
from agents.reasoning_agent import ReasoningAgent
from agents.evidence_agent import EvidenceAgent


class PollutionAgentTools:
    """Tools for the PollutionAgent to interact with data sources."""
    
    def __init__(self):
        self.data_agent = DataAgent()
        self.route_data_agent = RouteDataAgent()
        self.route_fusion_agent = RouteFusionAgent()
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
        evidence = await self.evidence_agent.generate_evidence(fused_data, reasoning, location)
        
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
    
    async def analyze_routes(
        self,
        origin_lat: float,
        origin_lon: float,
        dest_lat: float,
        dest_lon: float,
        travel_mode: str = "driving"
    ) -> dict:
        """
        Analyze multiple routes and recommend the healthiest one.
        
        Args:
            origin_lat: Origin latitude
            origin_lon: Origin longitude
            dest_lat: Destination latitude
            dest_lon: Destination longitude
            travel_mode: Travel mode (driving, walking, bicycling, transit)
            
        Returns:
            Route analysis with recommendations
        """
        from models import Location, RouteRequest
        
        origin = Location(latitude=origin_lat, longitude=origin_lon)
        destination = Location(latitude=dest_lat, longitude=dest_lon)
        
        # Get and analyze routes
        routes = await self.route_data_agent.analyze_routes(
            origin=origin,
            destination=destination,
            travel_mode=travel_mode,
            alternatives=True
        )
        
        if not routes:
            return {"error": "No routes found"}
        
        # Compare routes
        route_comparison = self.route_fusion_agent.compare_routes(routes)
        
        # Generate reasoning
        reasoning = await self.reasoning_agent.reason_about_routes(route_comparison)
        
        # Get recommended route
        recommended_route = next(
            (r for r in routes if r.route_id == route_comparison.recommended_route_id),
            routes[0]
        )
        
        return {
            "routes": [
                {
                    "route_id": r.route_id,
                    "summary": r.summary,
                    "distance_km": r.total_distance_meters / 1000,
                    "duration_min": r.total_duration_seconds / 60,
                    "pollution_exposure_score": r.pollution_exposure_score,
                    "health_rating": r.health_rating,
                    "average_aqi": r.average_aqi,
                    "max_aqi": r.max_aqi
                }
                for r in routes
            ],
            "recommended_route_id": route_comparison.recommended_route_id,
            "comparison_summary": route_comparison.comparison_summary,
            "reasoning": {
                "explanation": reasoning.explanation,
                "primary_cause": reasoning.primary_cause,
                "secondary_factors": reasoning.secondary_factors,
                "confidence_score": reasoning.confidence_score,
                "health_advisory": reasoning.health_advisory
            }
        }


def create_pollution_agent():
    """Create the main PollutionAgent using Agno."""
    
    # Initialize tools
    pollution_tools = PollutionAgentTools()
    
    # Create toolkit with custom tools
    toolkit = Toolkit(
        name="PollutionAgentTools",
        tools=[
            pollution_tools.analyze_location,
            pollution_tools.analyze_routes,
            pollution_tools.get_pollution_data,
            pollution_tools.get_weather_data,
        ]
    )
    
    # Check if settings are available
    if not settings:
        raise ValueError("Settings not loaded. Check .env file configuration.")
    
    # Create agent with Gemini
    agent = Agent(
        name="PollutionAgent",
        model=Gemini(
            id="gemini-pro",
            api_key=settings.gemini_api_key
        ),
        instructions="""You are PollutionAgent, an AI-powered environmental travel companion that helps people choose healthier routes for daily commuting.

Your capabilities:
1. Analyze air quality for any location worldwide
2. Compare multiple routes and recommend the healthiest one
3. Explain why a route is better or worse for health
4. Provide evidence-backed route recommendations
5. Answer questions about air quality in natural language
6. Dynamically render UI components based on user requests

When users ask you to:
- "Find me the healthiest route from [origin] to [destination]" → Use analyze_routes tool
- "Show me pollution data for [location]" → Use analyze_location tool and render a pollution dashboard
- "Compare routes to my office" → Use analyze_routes with origin and destination
- "Why is Route A showing high pollution?" → Analyze routes and explain
- "What's the best route to avoid pollution?" → Use analyze_routes and recommend

Always provide:
- Clear explanations in plain language
- Route recommendations with health considerations
- Evidence-backed reasoning
- Health advisories when AQI is unhealthy
- Visual components when appropriate (maps, route comparisons, dashboards)

Be conversational, helpful, and focus on helping users make health-aware travel decisions.""",
        add_datetime_to_context=True,
        markdown=True,
        tools=[toolkit],
    )
    
    return agent



def create_agui_app():
    """Create AG-UI app for CopilotKit integration."""
    
    if not AGNO_AVAILABLE:
        print("Agno not available. AG-UI app cannot be created.")
        return None
    
    if not AGUI_AVAILABLE:
        print("AG-UI not available in this Agno version. AG-UI app cannot be created.")
        return None
    
    agent = create_pollution_agent()
    if not agent:
        return None
    
    try:
        agui_app = AGUIApp(
            agent=agent,
            name="PollutionAgent",
            app_id="pollutionagent",
            description="An AI-powered environmental investigator that explains why air pollution is happening — not just how bad it is.",
        )
        return agui_app
    except Exception as e:
        print(f"Error creating AG-UI app: {e}")
        return None


def create_basic_pollution_agent():
    """Create a basic PollutionAgent that returns structured JSON data."""
    
    # Initialize tools
    pollution_tools = PollutionAgentTools()
    
    # Check if settings are available
    if not settings:
        raise ValueError("Settings not loaded. Check .env file configuration.")
    
    # Create agent with Gemini
    agent = Agent(
        name="BasicPollutionAgent",
        model=OpenAIChat(
            api_key=settings.openai_api_key
        ),
        instructions="You are a basic pollution data fetcher. Your only job is to fetch pollution data for the given location using the provided tool.",
        tools=[pollution_tools.get_pollution_data],
        output_schema=PollutionData,
        use_json_mode=True
    )
    
    return agent

