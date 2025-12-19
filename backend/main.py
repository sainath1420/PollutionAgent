"""FastAPI backend for PollutionAgent with Agno and AG-UI integration."""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Optional
import uvicorn

from models import Location, AnalysisResponse, ChatRequest, ChatMessage
from agents import (
    DataAgent,
    FusionAgent,
    ReasoningAgent,
    EvidenceAgent,
    ChatAgent
)
from config import settings
from agno_agent import create_agui_app

# Create AG-UI app for CopilotKit integration (if Agno is available)
agui_app = create_agui_app()

# Main FastAPI app
app = FastAPI(
    title="PollutionAgent API",
    description="AI-powered environmental investigator for air pollution analysis",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify allowed origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# If AG-UI app is available, mount it
if agui_app:
    try:
        agui_fastapi_app = agui_app.get_app()
        # Mount AG-UI endpoints (these will be at root level for CopilotKit)
        # Keep our API endpoints at /api
        app.mount("/", agui_fastapi_app, name="agui")
    except Exception as e:
        print(f"Warning: Could not mount AG-UI app: {e}")
        print("Falling back to standard FastAPI endpoints only")

# Initialize agents for legacy endpoints
data_agent = DataAgent()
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
        "agui_enabled": agui_app is not None
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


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
        # Step 1: Fetch data
        data = await data_agent.fetch_all_data(location)
        pollution = data["pollution"]
        weather = data["weather"]
        
        # Step 2: Fuse data
        fused_data = fusion_agent.fuse_data(location, pollution, weather)
        
        # Step 3: Generate reasoning
        reasoning = await reasoning_agent.reason_about_pollution(fused_data, location)
        
        # Step 4: Generate evidence
        evidence = evidence_agent.generate_evidence(fused_data, reasoning, location)
        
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
    Handle conversational chat with the AI agent.
    
    The chat agent uses context from previous analysis if available.
    """
    try:
        # If location is provided, fetch current data for context
        fused_data = None
        reasoning = None
        evidence = None
        
        if request.location:
            try:
                data = await data_agent.fetch_all_data(request.location)
                pollution = data["pollution"]
                weather = data["weather"]
                fused_data = fusion_agent.fuse_data(request.location, pollution, weather)
                reasoning = await reasoning_agent.reason_about_pollution(fused_data, request.location)
                evidence = evidence_agent.generate_evidence(fused_data, reasoning, request.location)
            except Exception:
                # Continue without context if data fetch fails
                pass
        
        # Generate chat response
        response = await chat_agent.respond(
            request,
            fused_data=fused_data,
            reasoning=reasoning,
            evidence=evidence
        )
        
        return response
        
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


if __name__ == "__main__":
    # Run FastAPI app
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.environment == "development"
    )

