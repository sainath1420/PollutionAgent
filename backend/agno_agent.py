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


class PollutionAgentTools:
    """Tools for the PollutionAgent to interact with data sources."""
    
    def __init__(self):
        self.data_agent = DataAgent()
    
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

