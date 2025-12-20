"""FastAPI backend for PollutionAgent with Agno integration."""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Optional
import uvicorn
import asyncio

from models import (
    Location, AnalysisResponse, ChatRequest, ChatMessage,
    RouteRequest, RouteAnalysisResponse
)
from agents import (
    DataAgent,
    RouteDataAgent,
    RouteFusionAgent,
    FusionAgent,
    ReasoningAgent,
    EvidenceAgent,
    ChatAgent
)
from config import settings
from agents.pollution_agent import create_pollution_agent

# Create main pollution agent for chat
pollution_agent = create_pollution_agent()

# Main FastAPI app
app = FastAPI(
    title="PollutionAgent API",
    description="AI-powered environmental investigator for air pollution analysis",
    version="1.0.0"
)

# CORS middleware
# Get CORS origins from settings, or use ["*"] as fallback
cors_origins = settings.cors_origin_list if settings.cors_origin_list else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Agent is initialized above

# Initialize agents
data_agent = DataAgent()
route_data_agent = RouteDataAgent()
route_fusion_agent = RouteFusionAgent()
fusion_agent = FusionAgent()
reasoning_agent = ReasoningAgent()
evidence_agent = EvidenceAgent()
chat_agent = ChatAgent()


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "PollutionAgent API",
        "version": "1.0.0",
        "status": "operational",
        "agent_enabled": pollution_agent is not None
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


@app.get("/api/health")
async def api_health_check():
    """API health check endpoint."""
    return {"status": "healthy", "message": "API is operational"}


@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_location(location: Location):
    """
    Analyze pollution for a given location.
    
    This endpoint orchestrates all agents to provide a complete analysis:
    1. Data Agent fetches pollution and weather data
    2. Fusion Agent combines and normalizes data
    3. Reasoning Agent explains causes
    4. Evidence Agent generates proof
    """
    try:
        # Step 0: Get location name via reverse geocoding (if not provided)
        if not location.address:
            location_name = await data_agent.reverse_geocode(location)
            if location_name:
                location.address = location_name
        
        # Step 1: Fetch data
        data = await data_agent.fetch_all_data(location)
        pollution = data["pollution"]
        weather = data["weather"]
        
        # Step 2: Fuse data
        fused_data = fusion_agent.fuse_data(location, pollution, weather)
        
        # Step 3: Generate reasoning
        reasoning = await reasoning_agent.reason_about_pollution(fused_data, location)
        
        # Step 4: Generate evidence (with satellite images)
        evidence = await evidence_agent.generate_evidence(fused_data, reasoning, location)
        
        # Step 5: Return complete analysis
        return AnalysisResponse(
            location=location,
            fused_data=fused_data,
            reasoning=reasoning,
            evidence=evidence
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.post("/api/chat", response_model=ChatMessage)
async def chat(request: ChatRequest):
    """
    Handle conversational chat with the AI agent using Agno.
    
    This endpoint uses agent.run() to process user queries with available tools.
    """
    try:
        # Build user message with context
        user_message = request.message
        
        # Add location context if provided
        if request.location:
            user_message += f" (Location: {request.location.latitude}, {request.location.longitude}"
            if request.location.address:
                user_message += f", {request.location.address}"
            user_message += ")"
        
        # Run agent with the query
        # Using debug=True as requested
        # Run in thread pool since agent.run() is synchronous
        loop = asyncio.get_event_loop()
        response = await loop.run_in_executor(
            None,
            lambda: pollution_agent.run(
                input=user_message,
                stream=False,
                debug=True
            )
        )
        
        # Extract content from response
        content = response.content if hasattr(response, 'content') else str(response)
        
        return ChatMessage(
            role="assistant",
            content=content
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")


@app.get("/api/pollution")
async def get_pollution_data(lat: float, lon: float):
    """
    Get raw pollution data for a location.
    """
    try:
        location = Location(latitude=lat, longitude=lon)
        pollution = await data_agent.fetch_pollution_data(location)
        return pollution
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch pollution data: {str(e)}")


@app.get("/api/weather")
async def get_weather_data(lat: float, lon: float):
    """
    Get raw weather data for a location.
    """
    try:
        location = Location(latitude=lat, longitude=lon)
        weather = await data_agent.fetch_weather_data(location)
        return weather
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch weather data: {str(e)}")


@app.post("/api/analyze-routes", response_model=RouteAnalysisResponse)
async def analyze_routes(request: RouteRequest):
    """
    Analyze multiple routes and recommend the healthiest one.
    
    NOTE: This endpoint requires Google Maps API key to be configured.
    Currently disabled - set GOOGLE_MAPS_API_KEY in .env to enable.
    
    This endpoint:
    1. Gets multiple route options from Google Maps
    2. Analyzes pollution along each route
    3. Compares routes and recommends the healthiest
    4. Provides reasoning and evidence
    """
    try:
        # Step 1: Get and analyze routes
        routes = await route_data_agent.analyze_routes(
            origin=request.origin,
            destination=request.destination,
            travel_mode=request.travel_mode,
            alternatives=request.alternatives
        )
        
        if not routes:
            raise HTTPException(status_code=404, detail="No routes found")
        
        # Step 2: Compare routes
        route_comparison = route_fusion_agent.compare_routes(routes)
        
        # Step 3: Generate reasoning
        reasoning = await reasoning_agent.reason_about_routes(route_comparison)
        
        # Step 4: Generate evidence
        # Use the recommended route for evidence
        recommended_route = next(
            (r for r in routes if r.route_id == route_comparison.recommended_route_id),
            routes[0]
        )
        
        # Create a simplified fused data for evidence generation
        from models import FusedData, PollutionData, WeatherData, TrendIndicator
        # Use average pollution from recommended route
        avg_pollution = PollutionData(
            aqi=int(recommended_route.average_aqi) if recommended_route.average_aqi else None,
            pm25=sum(s.pollution.pm25 for s in recommended_route.segments if s.pollution.pm25) / len([s for s in recommended_route.segments if s.pollution.pm25]) if recommended_route.segments else None
        )
        # Use weather from first segment
        weather = recommended_route.segments[0].weather if recommended_route.segments else WeatherData(
            temperature=25.0, humidity=60, wind_speed=5.0, wind_direction=0,
            pressure=1013.0, description="Unknown"
        )
        
        fused_data = FusedData(
            location=recommended_route.start_location,
            pollution=avg_pollution,
            weather=weather,
            trend=TrendIndicator.STABLE,
            anomaly_detected=False
        )
        
        evidence = await evidence_agent.generate_evidence(fused_data, reasoning, recommended_route.start_location)
        
        # Step 5: Return complete route analysis
        return RouteAnalysisResponse(
            route_comparison=route_comparison,
            reasoning=reasoning,
            evidence=evidence
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Route analysis failed: {str(e)}")


if __name__ == "__main__":
    # Run FastAPI app
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.environment == "development"
    )

