"""FastAPI backend for PollutionAgent with Agno integration."""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Optional
import uvicorn
import asyncio
import os
import json
import re
import uuid

from models import (
    Location, AnalysisResponse, ChatRequest, ChatMessage,
    RouteRequest, RouteAnalysisResponse, TravelRequest
)
from agents import (
    DataAgent,
    FusionAgent,
    ReasoningAgent,
    EvidenceAgent
)
from config import settings
# from agents.pollution_agent import create_pollution_agent  # Not implemented yet
from agno_agent import create_basic_pollution_agent
from agents.travel_agent import create_travel_agent, TravelAgentTools
from routes import sessions as sessions_router
from database import init_db

# Create main pollution agent for chat - optional
try:
    # pollution_agent = create_pollution_agent()  # Not implemented yet
    pollution_agent = None
except Exception as e:
    print(f"Warning: Pollution agent not initialized: {str(e)}")
    pollution_agent = None

# Create basic pollution agent for API
try:
    basic_pollution_agent = create_basic_pollution_agent()
except Exception as e:
    print(f"Warning: Basic pollution agent not initialized: {str(e)}")
    basic_pollution_agent = None
# Create travel agent
try:
    travel_agent, travel_tools = create_travel_agent()
except Exception as e:
    print(f"Warning: Travel agent not initialized: {str(e)}")
    travel_agent = None
    travel_tools = None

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

# Include routers
app.include_router(sessions_router.router)

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    """Initialize database on startup."""
    try:
        await init_db()
    except Exception as e:
        print(f"Warning: Database initialization failed: {str(e)}")
        print("This is okay if tables already exist or DATABASE_URL is not configured.")

# Agent is initialized above

# Initialize agents
data_agent = DataAgent()
# route_data_agent = RouteDataAgent()  # Not implemented yet
# route_fusion_agent = RouteFusionAgent()  # Not implemented yet
fusion_agent = FusionAgent()
reasoning_agent = ReasoningAgent()
evidence_agent = EvidenceAgent()
# chat_agent = ChatAgent()  # Not used currently


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "PollutionAgent API",
        "version": "1.0.0",
        "status": "operational",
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
    if not pollution_agent:
        raise HTTPException(
            status_code=503,
            detail="Chat agent is not available. Pollution agent is not implemented yet."
        )
    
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
        if not basic_pollution_agent:
            raise HTTPException(
                status_code=503,
                detail="Basic pollution agent is not available. Please check API key configuration."
            )
        
        # Run agent asynchronously to get structured data
        response = await basic_pollution_agent.arun(
            f"Get pollution data for lat={lat}, lon={lon}"
        )
        return response.content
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


@app.post("/api/travel")
async def travel_plan(request: TravelRequest):
    """
    Travel planning and chat endpoint that accepts natural language queries.
    
    Supports two modes:
    1. Route Planning: Returns JSON with route analysis
    2. Chat/Questions: Returns string response for conversational queries

    Example route queries:
    - "I want to go to Mallareddy College from my location"
    - "Find routes from HSR Layout to Koramangala"
    - "Show me routes to Bangalore Airport"
    
    Example chat queries:
    - "What is AQI?"
    - "Tell me about air pollution"
    - "How does weather affect air quality?"

    **Session Management:**
    - First request: Don't include `session_id`. The API will generate one and return it in the response.
    - Subsequent requests: Include the `session_id` from the previous response to continue the conversation.
    - The `session_id` is always returned in the response, so store it (e.g., in localStorage) and send it back.
    - **Mixed conversations**: You can seamlessly switch between route planning (JSON) and chat (text) in the same session. For example:
      - Request 1: "Find routes to Airport" → Returns JSON with routes
      - Request 2: "Which route has the best air quality?" → Returns text, can reference previous routes
      - Request 3: "Tell me more about route A" → Returns text, references specific route from Request 1

    Args:
        request: TravelRequest with:
            - query: Natural language query or chat message
            - user_lat/user_lon: Optional user coordinates
            - session_id: Optional - include to continue an existing conversation
    
    Returns:
        - For route planning: JSON object with route data + "session_id" field
        - For chat: {"type": "chat", "response": "...", "session_id": "..."}
        - Always includes "session_id" - store this for chat continuation
        - **Session continuity**: The same session_id works for both JSON (route) and text (chat) responses.
          You can ask for routes, then continue chatting about those routes in the same session.
    """
    try:
        if not travel_agent:
            raise HTTPException(
                status_code=503,
                detail="Travel agent not available. Please ensure Google Maps API key is configured."
            )
        
        # Handle session management using Agno's built-in session support
        # If session_id is provided, use it to continue existing conversation
        # If not provided, generate a new one (will be returned in response for client to store)
        session_id = request.session_id
        if not session_id:
            # Generate new session ID for chat continuation
            # Agno will auto-generate if not provided, but we generate it here
            # so we can return it to the client for future requests
            session_id = str(uuid.uuid4())

        # Build the query with user location context if provided
        user_context = ""
        if request.user_lat and request.user_lon:
            user_context = f"\n\nUser's current location coordinates: latitude={request.user_lat}, longitude={request.user_lon}"
        
        # Create the full prompt for the agent
        full_query = f"""{request.query}{user_context}

Note: If this is a route planning query (contains origin/destination), return JSON. If this is a question or chat, return a plain text response."""
        
        # Run the agent asynchronously with session_id
        # Agno automatically handles session persistence, history, and context
        response = await travel_agent.arun(
            input=full_query,
            session_id=session_id,  # Agno handles session management automatically
            stream=False
        )
        
        # Extract content from response
        content = response.content if hasattr(response, 'content') else str(response)
        
        # Try to parse as JSON first (route planning response)
        is_json_response = False
        result = None
        
        # Try to extract JSON from response
        json_match = re.search(r'\{.*\}', content, re.DOTALL)
        if json_match:
            try:
                result = json.loads(json_match.group())
                is_json_response = True
            except json.JSONDecodeError:
                pass
        
        # If no JSON match, try parsing entire content
        if not is_json_response:
            try:
                result = json.loads(content)
                is_json_response = True
            except json.JSONDecodeError:
                # Not JSON, treat as chat response
                result = content.strip()

        # Return response with session_id for continuation
        # IMPORTANT: Always return session_id so client can store it and use for subsequent requests
        if is_json_response:
            # Route planning response - return JSON with session_id
            # Client should store session_id from this response
            return {
                **result,
                "session_id": session_id  # Always include - client needs to store this
            }
        else:
            # Chat response - return string with session_id
            # Client should store session_id from this response
            return {
                "type": "chat",
                "response": result,
                "session_id": session_id  # Always include - client needs to store this
            }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Travel planning failed: {str(e)}")


@app.post("/api/analyze-routes", response_model=RouteAnalysisResponse)
async def analyze_routes(request: RouteRequest):
    """
    Travel planning endpoint that accepts natural language queries.
    
    NOTE: This endpoint is currently disabled - RouteDataAgent and RouteFusionAgent are not implemented.
    Use /api/travel endpoint instead which uses TravelAgent.
    """
    raise HTTPException(
        status_code=501,
        detail="This endpoint is not implemented yet. Please use /api/travel endpoint instead."
    )


if __name__ == "__main__":
    # Run FastAPI app
    # Use PORT environment variable for cloud deployments, default to 8080
    port = int(os.getenv("PORT", "8080"))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=settings.environment == "development"
    )

