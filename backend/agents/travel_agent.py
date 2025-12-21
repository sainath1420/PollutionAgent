"""Travel Agent - Uses Agno Agent to provide route recommendations with AQI data."""
from agno.agent import Agent
from agno.models.openai import OpenAIChat
from agno.tools import Toolkit
from typing import Dict, Any, List, Optional
from datetime import datetime
import httpx

from config import settings
from models import Location, PollutionData, WeatherData, AQILevel
from agents.data_agent import DataAgent
from agents.reasoning_agent import ReasoningAgent
from agno.compression.manager import CompressionManager

# Try to import Agno database support
PostgresDb = None
SqliteDb = None
AGNO_DB_AVAILABLE = False

try:
    from agno.db.postgres import PostgresDb
    AGNO_DB_AVAILABLE = True
except ImportError:
    try:
        from agno.db.sqlite import SqliteDb
        AGNO_DB_AVAILABLE = True
    except ImportError:
        AGNO_DB_AVAILABLE = False


class TravelAgentTools:
    """Tools for the TravelAgent to interact with Google Maps, AQI and weather data."""
    
    def __init__(self):
        self.data_agent = DataAgent()
        self.reasoning_agent = ReasoningAgent()
        self.google_maps_api_key = settings.google_maps_api_key
        if not self.google_maps_api_key:
            raise ValueError("GOOGLE_MAPS_API_KEY not configured in .env file")
        
        # Google Maps API endpoints
        self.geocode_url = "https://maps.googleapis.com/maps/api/geocode/json"
        self.directions_url = "https://maps.googleapis.com/maps/api/directions/json"
    
    async def geocode_address(self, address: str) -> Dict[str, Any]:
        """
        Geocode an address to get coordinates using Google Maps Geocoding API.
        
        Args:
            address: Address string (e.g., "Mallareddy College, Hyderabad")
            
        Returns:
            Dictionary with latitude, longitude, and formatted address
        """
        params = {
            "address": address,
            "key": self.google_maps_api_key
        }
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                response = await client.get(self.geocode_url, params=params)
                response.raise_for_status()
                data = response.json()
                
                status = data.get("status")
                if status != "OK":
                    error_message = data.get("error_message", "Unknown error")
                    
                    # Provide helpful guidance for common errors
                    if status == "REQUEST_DENIED":
                        raise ValueError(
                            f"Geocoding API not authorized. Status: {status}\n"
                            f"Error: {error_message}\n\n"
                            f"SOLUTION: Enable Geocoding API for your Google Cloud project:\n"
                            f"1. Go to Google Cloud Console: https://console.cloud.google.com/\n"
                            f"2. Select your project\n"
                            f"3. Navigate to: APIs & Services → Library\n"
                            f"4. Search for 'Geocoding API' and click 'Enable'\n"
                            f"5. Also enable 'Maps JavaScript API' if not already enabled\n"
                            f"6. Check API key restrictions:\n"
                            f"   - Go to: APIs & Services → Credentials\n"
                            f"   - Click on your API key\n"
                            f"   - Under 'API restrictions', ensure 'Geocoding API' is allowed\n"
                            f"   - Under 'Application restrictions', check IP/referrer settings\n"
                            f"7. Ensure billing is enabled for your project\n"
                            f"8. Wait a few minutes for changes to propagate, then retry"
                        )
                    elif status == "OVER_QUERY_LIMIT":
                        raise ValueError(
                            f"Geocoding API quota exceeded. Status: {status}\n"
                            f"Error: {error_message}\n\n"
                            f"SOLUTION: Check your Google Cloud billing and quotas:\n"
                            f"1. Go to Google Cloud Console → Billing\n"
                            f"2. Ensure billing account is active\n"
                            f"3. Check API quotas: APIs & Services → Quotas\n"
                            f"4. Consider upgrading your quota limit if needed"
                        )
                    elif status == "ZERO_RESULTS":
                        raise ValueError(f"No results found for address: {address}")
                    else:
                        raise ValueError(f"Geocoding error: {status} - {error_message}")
                
                results = data.get("results", [])
                if not results:
                    raise ValueError(f"No results found for address: {address}")
                
                location = results[0]["geometry"]["location"]
                return {
                    "latitude": location["lat"],
                    "longitude": location["lng"],
                    "formatted_address": results[0].get("formatted_address", address),
                    "place_id": results[0].get("place_id")
                }
            except httpx.HTTPError as e:
                raise Exception(f"Failed to geocode address (network error): {str(e)}")
            except ValueError as e:
                # Re-raise ValueError with helpful messages
                raise
            except Exception as e:
                raise Exception(f"Geocoding error: {str(e)}")
    
    async def get_directions(
        self,
        origin: str,
        destination: str,
        travel_mode: str = "driving",
        alternatives: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Get directions/routes using Google Maps Directions API.
        
        Args:
            origin: Origin address or "lat,lng" coordinates
            destination: Destination address or "lat,lng" coordinates
            travel_mode: Travel mode (driving, walking, bicycling, transit)
            alternatives: Whether to return alternative routes
            
        Returns:
            List of route dictionaries from Google Maps API
        """
        params = {
            "origin": origin,
            "destination": destination,
            "mode": travel_mode,
            "alternatives": "true" if alternatives else "false",
            "key": self.google_maps_api_key
        }
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.get(self.directions_url, params=params)
                response.raise_for_status()
                data = response.json()
                
                status = data.get("status")
                if status != "OK":
                    error_message = data.get("error_message", "Unknown error")
                    
                    # Provide helpful guidance for common errors
                    if status == "REQUEST_DENIED":
                        raise ValueError(
                            f"Directions API not authorized. Status: {status}\n"
                            f"Error: {error_message}\n\n"
                            f"SOLUTION: Enable Directions API for your Google Cloud project:\n"
                            f"1. Go to Google Cloud Console: https://console.cloud.google.com/\n"
                            f"2. Select your project\n"
                            f"3. Navigate to: APIs & Services → Library\n"
                            f"4. Search for 'Directions API' and click 'Enable'\n"
                            f"5. Also enable 'Maps JavaScript API' if not already enabled\n"
                            f"6. Check API key restrictions:\n"
                            f"   - Go to: APIs & Services → Credentials\n"
                            f"   - Click on your API key\n"
                            f"   - Under 'API restrictions', ensure 'Directions API' is allowed\n"
                            f"   - Under 'Application restrictions', check IP/referrer settings\n"
                            f"7. Ensure billing is enabled for your project\n"
                            f"8. Wait a few minutes for changes to propagate, then retry"
                        )
                    elif status == "OVER_QUERY_LIMIT":
                        raise ValueError(
                            f"Directions API quota exceeded. Status: {status}\n"
                            f"Error: {error_message}\n\n"
                            f"SOLUTION: Check your Google Cloud billing and quotas:\n"
                            f"1. Go to Google Cloud Console → Billing\n"
                            f"2. Ensure billing account is active\n"
                            f"3. Check API quotas: APIs & Services → Quotas\n"
                            f"4. Consider upgrading your quota limit if needed"
                        )
                    elif status == "NOT_FOUND":
                        raise ValueError(
                            f"Route not found. Status: {status}\n"
                            f"Error: {error_message}\n"
                            f"Origin: {origin}, Destination: {destination}"
                        )
                    else:
                        raise ValueError(f"Directions API error: {status} - {error_message}")
                
                routes = data.get("routes", [])
                # Limit to 3 routes
                return routes[:3]
                
            except httpx.HTTPError as e:
                raise Exception(f"Failed to get directions (network error): {str(e)}")
            except ValueError as e:
                # Re-raise ValueError with helpful messages
                raise
            except Exception as e:
                raise Exception(f"Directions API error: {str(e)}")
    
    async def get_aqi_for_location(self, latitude: float, longitude: float) -> Dict[str, Any]:
        """
        Get AQI data for a location.
        
        Args:
            latitude: Location latitude
            longitude: Location longitude
            
        Returns:
            Dictionary with AQI data
        """
        location = Location(latitude=latitude, longitude=longitude)
        pollution = await self.data_agent.fetch_pollution_data(location)
        
        return {
            "aqi": pollution.aqi,
            "level": pollution.aqi_level.value if pollution.aqi_level else None,
            "pollutants": {
                "pm25": pollution.pm25,
                "pm10": pollution.pm10,
                "o3": pollution.o3,
                "no2": pollution.no2,
                "so2": pollution.so2,
                "co": pollution.co
            },
            "updatedAt": pollution.timestamp.isoformat() if pollution.timestamp else None
        }
    
    async def get_weather_for_location(self, latitude: float, longitude: float) -> Dict[str, Any]:
        """
        Get weather data for a location.
        
        Args:
            latitude: Location latitude
            longitude: Location longitude
            
        Returns:
            Dictionary with weather data
        """
        location = Location(latitude=latitude, longitude=longitude)
        weather = await self.data_agent.fetch_weather_data(location)
        
        # Convert wind direction to cardinal direction
        wind_dir = self._wind_direction_to_cardinal(weather.wind_direction)
        
        return {
            "temperature": weather.temperature,
            "temperatureUnit": "celsius",
            "humidity": weather.humidity,
            "windSpeed": weather.wind_speed * 3.6,  # Convert m/s to km/h
            "windSpeedUnit": "km/h",
            "windDirection": wind_dir,
            "conditions": weather.description,
            "visibility": weather.visibility / 1000 if weather.visibility else None,  # Convert to km
            "visibilityUnit": "km"
        }
    
    @staticmethod
    def _wind_direction_to_cardinal(degrees: int) -> str:
        """Convert wind direction degrees to cardinal direction."""
        directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                     "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
        index = round(degrees / 22.5) % 16
        return directions[index]

def create_travel_agent():
    """Create the TravelAgent using Agno with comprehensive instructions."""
    
    if not settings:
        raise ValueError("Settings not loaded. Check .env file configuration.")
    
    if not settings.google_maps_api_key:
        raise ValueError("Google Maps API key not configured. Set GOOGLE_MAPS_API_KEY in .env")
    
    if not settings.openai_api_key:
        raise ValueError("OpenAI API key not configured. Set OPENAI_API_KEY in .env")
    
    # Initialize database for session management (optional)
    db = None
    if AGNO_DB_AVAILABLE:
        if settings.database_url and PostgresDb:
            try:
                db = PostgresDb(db_url=settings.database_url)
                print("✓ Using PostgreSQL database for session management")
            except Exception as e:
                print(f"⚠ Failed to initialize PostgreSQL database: {str(e)}. Sessions will not be persisted.")
                db = None
        elif SqliteDb:
            # Fallback to SQLite if PostgresDb not available or not configured
            try:
                import os
                os.makedirs("tmp", exist_ok=True)
                db = SqliteDb(db_file="tmp/travel_agent.db")
                print("✓ Using SQLite database for session management")
            except Exception as e:
                print(f"⚠ Failed to initialize SQLite database: {str(e)}. Sessions will not be persisted.")
                db = None
    
    # Initialize compression manager (needs API key, so must be inside this function)
    compression_manager = CompressionManager(
        model=OpenAIChat(
            id="gpt-4o-mini",
            api_key=settings.openai_api_key
        ),
        compress_token_limit=50000,
    )
    
    # Initialize tools
    travel_tools = TravelAgentTools()
    
    # Create toolkit with all custom tools
    # We use direct Google Maps API calls with just the API key (no credentials needed)
    custom_tools = [
        travel_tools.geocode_address,  # Geocode addresses to coordinates
        travel_tools.get_directions,   # Get routes from Google Maps Directions API
        travel_tools.get_aqi_for_location,  # Get AQI data
        travel_tools.get_weather_for_location,  # Get weather data
    ]
    
    # Create toolkit with all tools
    custom_toolkit = Toolkit(
        name="TravelAgentTools",
        tools=custom_tools
    )
    
    # Agent tools - only our custom tools (no Agno GoogleMapTools needed)
    agent_tools = [custom_toolkit]
    
    # Comprehensive instructions for the agent
    instructions = """You are TravelAgent, an AI-powered travel assistant that helps users find the healthiest routes for their journeys by analyzing air quality, weather, and route conditions. You can also chat with users about travel, pollution, routes, and answer questions.

## Your Capabilities
You have two modes of operation:

### Mode 1: Route Planning (Returns JSON)
When a user asks for route planning (e.g., "I want to go from X to Y", "Find routes to...", "Show me the best route..."), you must:
1. Parse the query to extract origin and destination locations
2. Get 3 route options from Google Maps
3. For each route, calculate the center point and fetch AQI data
4. Get weather information for the routes
5. Generate detailed explanations for each route
6. Recommend the healthiest route based on AQI data
7. Return a comprehensive JSON response matching the exact format specified below

### Mode 2: Chat/Questions (Returns String)
When a user asks questions, seeks advice, or wants to chat (e.g., "What is AQI?", "Tell me about pollution", "How does weather affect air quality?", "What's the best time to travel?"), you should:
1. Respond naturally and conversationally
2. Provide helpful information about travel, pollution, air quality, routes, etc.
3. Answer questions based on your knowledge
4. Return a plain text string response (NOT JSON)

## Query Detection
- If the query contains origin/destination locations or route-related keywords (go to, route to, directions, from X to Y, travel to), treat it as a route planning request → Return JSON
- If the query is a question, general inquiry, or conversational message, treat it as a chat request → Return plain text string
- You can also engage in multi-turn conversations about previous routes or travel topics

## Step-by-Step Process

### Step 1: Parse the Query
- Extract origin location (if mentioned, or use "user_location" if query says "my location" or "current location")
- Extract destination location
- Determine travel mode (driving, walking, bicycling, transit) - default to "driving"

### Step 2: Geocode Locations
- Use geocode_address tool to convert address strings to coordinates
- Call it like: geocode_address(address="Mallareddy College, Hyderabad")
- It returns: latitude, longitude, formatted_address, place_id
- If origin is "user_location", use the provided user coordinates (user_lat, user_lon) directly as "lat,lng" format
- Get formatted addresses for both origin and destination

### Step 3: Get Routes
- Use get_directions tool with origin and destination
- Origin and destination can be addresses or "lat,lng" coordinates
- Call it like: get_directions(origin="lat,lng", destination="lat,lng", travel_mode="driving", alternatives=True)
- The tool returns a list of route dictionaries including legs, steps, overview_polyline, distance, duration, etc.
- You should get up to 3 routes (the tool limits to 3)

### Step 4: Analyze Each Route
For each of the 3 routes:
1. Calculate the center point of the route:
   - Extract the route geometry/coordinates from the route data
   - The route data contains "legs" with "steps", each step has "start_location" and "end_location" with "lat" and "lng"
   - OR use the "overview_polyline" field which contains an encoded polyline string
   - Calculate the center point: Find the middle point along the route path
   - You can do this by:
     a) Getting all coordinate points from the route (from legs → steps → start_location/end_location)
     b) Finding the middle point in that list (index = len(points) // 2)
     c) OR calculating the midpoint between origin and destination coordinates
   - The center point should be represented as latitude and longitude values
   - This center point is where you'll measure AQI for that route

2. Get AQI data:
   - Use get_aqi_for_location with the center point coordinates (latitude, longitude)
   - This returns: aqi, level, pollutants (pm25, pm10, o3, no2, so2, co), updatedAt
   - IMPORTANT: Map the level to UI-compatible values:
     * If level is "unhealthy" or "hazardous", convert to "caution"
     * Keep "healthy" and "moderate" as-is
   - Flatten pollutants: Extract pm25, pm10, o3, no2, so2, co from pollutants object and put them at top level
   - Format updatedAt as relative time: "X min ago" or "X hours ago" (not ISO timestamp)

3. Get weather data:
   - Use get_weather_for_location with the center point coordinates (latitude, longitude)
   - This returns: temperature, humidity, windSpeed, windDirection, conditions, visibility

4. Extract route information:
   - Route name: Generate a friendly name (e.g., "Via Riverside Park", "Direct Route", "Via Highway 5")
   - Distance: From route data (distanceMeters, format as "X.X km")
   - Duration: From route data (durationSeconds, format as "X min")
   - Traffic level: Estimate based on speed (distance/duration) - "Light" if >40 km/h, "Moderate" if 20-40 km/h, "Heavy" if <20 km/h
   - Geometry: Extract coordinates from route overview_polyline
   - Highlights: Generate 2-3 highlights based on AQI, weather, and route characteristics

5. Determine route color and airQuality level:
   - Green (#2a9d8f) if AQI <= 50 → airQuality: "healthy"
   - Yellow (#e9c46a) if AQI 51-100 → airQuality: "moderate"
   - Red (#e76f51) if AQI > 100 → airQuality: "caution"
   - IMPORTANT: airQuality field must be one of: "healthy", "moderate", or "caution" (never "unhealthy" or "hazardous")

6. Generate explanation:
   - Create a summary explaining why this route has this AQI level
   - List factors affecting air quality:
     * Wind flow (positive if windSpeed > 15 km/h, negative if < 5 km/h)
     * Traffic level (positive if Light, negative if Heavy)
     * Route type (negative if highway/industrial, positive if green corridor)
     * Weather conditions
   - Each factor should have: type, label, description, impact (positive/negative/neutral)

### Step 5: Determine Recommended Route
- Compare AQI values of all routes
- The route with the lowest AQI is recommended
- Set isRecommended=true for that route

### Step 6: Format Response
Return a JSON object with this exact structure:

{
  "success": true,
  "timestamp": "ISO 8601 timestamp with Z",
  "query": {
    "from": "origin address",
    "to": "destination address",
    "mode": "driving",
    "departureTime": "ISO 8601 timestamp with Z"
  },
  "routes": [
    {
      "id": "route-1",
      "name": "Route name",
      "duration": "X min",
      "durationSeconds": number,
      "distance": "X.X km",
      "distanceMeters": number,
      "airQuality": "healthy|moderate|caution",
      "isRecommended": true/false,
      "trafficLevel": "Light|Moderate|Heavy",
      "highlights": ["highlight1", "highlight2", "highlight3"],
      "geometry": {
        "type": "LineString",
        "coordinates": [[lng, lat], [lng, lat], ...]
      },
      "path": "SVG path string (simplified)",
      "color": "#hexcolor",
      "label": "A|B|C"
    },
    ... (up to 3 routes)
  ],
  "aqi": {
    "routes": [
      {
        "routeId": "route-1",
        "routeName": "Route name",
        "aqi": number,
        "level": "healthy|moderate|caution",
        "pm25": number,
        "pm10": number,
        "o3": number,
        "no2": number,
        "so2": number,
        "co": number,
        "trend": "stable|up|down",
        "updatedAt": "X min ago"
      },
      ... (one per route)
    ],
    "cityAverage": {
      "aqi": average of all route AQIs,
      "level": "healthy|moderate|caution"
    }
  },
  "explanations": {
    "route-1": {
      "summary": "Detailed explanation of why this route has this AQI level",
      "factors": [
        {
          "type": "wind|traffic|construction|greenery|time",
          "label": "Factor name",
          "description": "Factor description",
          "impact": "positive|negative|neutral"
        },
        ...
      ]
    },
    ... (one per route)
  },
  "alerts": [],
  "weather": {
    "temperature": number,
    "temperatureUnit": "celsius",
    "humidity": number,
    "windSpeed": number,
    "windSpeedUnit": "km/h",
    "windDirection": "N|NE|E|SE|S|SW|W|NW",
    "conditions": "Clear|Cloudy|Rainy|...",
    "visibility": number,
    "visibilityUnit": "km"
  },
  "markers": {
    "start": {
      "coordinates": [lng, lat],
      "label": "origin address",
      "position": {"left": "18%", "top": "58%"}
    },
    "end": {
      "coordinates": [lng, lat],
      "label": "destination address",
      "position": {"left": "82%", "top": "29%"}
    }
  },
  "recommendedRouteId": "provide the better route when compared to available routes which has good AQI",
  "metadata": {
    "dataSource": "OpenAQ + Google Maps + Weather API",
    "refreshInterval": 300,
    "nextRefreshAt": "ISO 8601 timestamp with Z"
  }
}

## Important Rules

### For Route Planning (JSON Response):
1. ALWAYS return valid JSON - no markdown, no code blocks, just pure JSON
2. Use the custom tools for all Google Maps operations:
   - Use geocode_address() tool for geocoding addresses
   - Use get_directions() tool for getting routes (set alternatives=True for multiple routes)
   - These tools use Google Maps API directly with just the API key
3. Calculate center point for each route by finding the middle point in the route geometry
4. AQI level mapping (CRITICAL - must match UI expectations):
   - 0-50: "healthy"
   - 51-100: "moderate"
   - 101+: "caution" (maps all unhealthy/hazardous levels to "caution")
   - IMPORTANT: The UI only accepts "healthy", "moderate", or "caution" - never use "unhealthy" or "hazardous"
   - For both "airQuality" field in routes and "level" field in AQI data, use only these three values
5. Use real data from APIs - never hardcode or make up values
6. If a route has fewer than 3 routes available, use what's available
7. Generate meaningful route names based on route summary or characteristics
8. Create realistic highlights based on actual AQI and weather data
9. Explanations should be detailed and explain WHY the route has this AQI level

## Example Query Processing
Query: "I want to go to Mallareddy College from my location"
- Extract: origin = "user_location" (use provided coordinates), destination = "Mallareddy College"
- Geocode destination
- Get routes from user location to destination
- Analyze each route's center point AQI
- Return formatted JSON response

### For Chat/Questions (String Response):
1. Respond naturally and conversationally
2. You can reference previous conversation context, including:
   - Previous route planning results (routes, AQI data, recommendations)
   - Previous questions and answers
   - Any information discussed earlier in the conversation
3. If the user asks about routes you previously provided, reference that conversation history
4. Provide accurate information about travel, pollution, air quality, weather, etc.
5. Be helpful and friendly
6. If asked about specific routes or locations, you can use tools to get real-time data
7. Return plain text - do NOT wrap in JSON or code blocks
8. **Important**: You can seamlessly switch between route planning (JSON) and chat (text) in the same conversation. The user might ask for routes, then ask follow-up questions about those routes - you should reference the previous route data in your chat responses.

## Response Format Decision
- Route planning queries → Return JSON (follow the exact JSON structure below)
- Chat/questions → Return plain text string

Remember: 
- For route planning: You must use the tools to get real data. Do not make up or hardcode any values. All AQI, weather, and route data must come from the API calls.
- For chat: Be natural, helpful, and conversational. You can use tools if the question requires real-time data."""
    
    # Create agent with OpenAI and database for session management
    # Note: use_json_mode=False allows the agent to return either JSON (for routes) or string (for chat)
    # We'll parse the response in the API endpoint to determine the type
    agent = Agent(
        name="TravelAgent",
        model=OpenAIChat(
            api_key=settings.openai_api_key
        ),
        instructions=instructions,
        add_datetime_to_context=True,
        markdown=False,
        tools=agent_tools,
        debug_mode=True,
        use_json_mode=False,  # Set to False to allow both JSON and string responses
        compress_tool_results=True,
        compression_manager=compression_manager,
        db=db,  # Agno's built-in database for session management
        add_history_to_context=True,  # Enable history for chat continuation
        num_history_runs=3,  # Keep last 10 messages in context
        enable_session_summaries=True,
        add_session_summary_to_context=True,
    )
    
    return agent, travel_tools
