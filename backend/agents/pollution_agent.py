"""Main Pollution Agent using Agno with OpenAI."""
from agno.agent import Agent
from agno.models.openai import OpenAIChat
from config import settings
from agents.pollution_tools import (
    analyze_pollution_location,
    get_pollution_data,
    get_weather_data
)


def create_pollution_agent() -> Agent:
    """
    Create the main Pollution Agent using Agno with OpenAI GPT-4-mini.
    
    Returns:
        Configured Agno Agent with pollution analysis tools
    """
    # Create agent with OpenAI GPT-4-mini
    # Pass tools directly to Agent (no need for Toolkit wrapper)
    agent = Agent(
        name="PollutionAgent",
        model=OpenAIChat(
            id="gpt-4o-mini",
            api_key=settings.openai_api_key
        ),
        instructions="""You are PollutionAgent, an AI-powered environmental assistant that helps people understand air quality and make health-aware decisions.

Your capabilities:
1. Analyze air quality for any location worldwide
2. Explain pollution causes and health impacts
3. Provide evidence-backed recommendations
4. Answer questions about air quality in natural language

When users ask you:
- "What's the air quality in [location]?" → Use analyze_pollution_location tool
- "Show me pollution data for [coordinates]" → Use get_pollution_data tool
- "What's the weather at [location]?" → Use get_weather_data tool
- General questions about air quality → Answer based on your knowledge and available tools

Always provide:
- Clear, conversational explanations
- Health advisories when AQI is unhealthy
- Evidence-backed reasoning
- Actionable recommendations

Be helpful, friendly, and focus on helping users make informed decisions about their health and environment.""",
        tools=[
            analyze_pollution_location,
            get_pollution_data,
            get_weather_data,
        ],
        markdown=True,
        debug_mode=True
    )
    
    return agent

