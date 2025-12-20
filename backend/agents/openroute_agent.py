"""OpenRouteService Agent - Free alternative to Google Maps Directions API (no billing required)."""
import httpx
from typing import List, Dict, Any, Optional
from config import settings
from models import Location


class OpenRouteServiceAgent:
    """
    Free routing service alternative to Google Maps Directions API.
    No billing account required!
    
    Get free API key from: https://openrouteservice.org/dev/#/signup
    """
    
    def __init__(self, api_key: Optional[str] = None):
        self.base_url = "https://api.openrouteservice.org/v2"
        # Use provided key or try to get from settings
        self.api_key = api_key or getattr(settings, 'openroute_api_key', None)
        if not self.api_key:
            print("Warning: OpenRouteService API key not set. Get free key from: https://openrouteservice.org/dev/#/signup")
    
    async def get_routes(
        self,
        origin: Location,
        destination: Location,
        profile: str = "driving-car",  # driving-car, driving-hgv, cycling-regular, foot-walking
        alternatives: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Get multiple route options from OpenRouteService.
        
        Args:
            origin: Start location
            destination: End location
            profile: Route profile (driving-car, cycling-regular, foot-walking)
            alternatives: Whether to return alternative routes
            
        Returns:
            List of route dictionaries
        """
        if not self.api_key:
            raise ValueError("OpenRouteService API key not configured")
        
        url = f"{self.base_url}/directions/{profile}"
        
        headers = {
            "Authorization": self.api_key,
            "Content-Type": "application/json"
        }
        
        coordinates = [
            [origin.longitude, origin.latitude],  # OpenRouteService uses [lon, lat]
            [destination.longitude, destination.latitude]
        ]
        
        params = {
            "coordinates": coordinates,
            "alternatives": alternatives,
            "geometry": True,
            "instructions": True
        }
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.post(url, json=params, headers=headers)
                response.raise_for_status()
                data = response.json()
                
                routes = data.get("routes", [])
                
                # Transform to similar format as Google Maps
                transformed_routes = []
                for i, route in enumerate(routes):
                    transformed_routes.append({
                        "route_id": f"ors_route_{i}",
                        "summary": route.get("summary", {}),
                        "geometry": route.get("geometry", {}),
                        "legs": self._transform_legs(route),
                        "distance": route.get("summary", {}).get("distance", 0),
                        "duration": route.get("summary", {}).get("duration", 0)
                    })
                
                return transformed_routes
                
            except httpx.HTTPError as e:
                raise Exception(f"Failed to fetch routes from OpenRouteService: {str(e)}")
            except Exception as e:
                raise Exception(f"Error processing routes: {str(e)}")
    
    def _transform_legs(self, route: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Transform OpenRouteService route format to Google Maps-like format."""
        segments = route.get("segments", [])
        legs = []
        
        for segment in segments:
            steps = segment.get("steps", [])
            leg = {
                "distance": {"value": segment.get("distance", 0)},
                "duration": {"value": int(segment.get("duration", 0))},
                "start_location": {
                    "lat": segment.get("start_location", [0, 0])[1] if isinstance(segment.get("start_location"), list) else 0,
                    "lng": segment.get("start_location", [0, 0])[0] if isinstance(segment.get("start_location"), list) else 0
                },
                "end_location": {
                    "lat": segment.get("end_location", [0, 0])[1] if isinstance(segment.get("end_location"), list) else 0,
                    "lng": segment.get("end_location", [0, 0])[0] if isinstance(segment.get("end_location"), list) else 0
                },
                "steps": []
            }
            
            for step in steps:
                leg["steps"].append({
                    "distance": {"value": step.get("distance", 0)},
                    "duration": {"value": int(step.get("duration", 0))},
                    "start_location": {
                        "lat": step.get("start_location", [0, 0])[1] if isinstance(step.get("start_location"), list) else 0,
                        "lng": step.get("start_location", [0, 0])[0] if isinstance(step.get("start_location"), list) else 0
                    },
                    "end_location": {
                        "lat": step.get("end_location", [0, 0])[1] if isinstance(step.get("end_location"), list) else 0,
                        "lng": step.get("end_location", [0, 0])[0] if isinstance(step.get("end_location"), list) else 0
                    },
                    "polyline": {"points": step.get("geometry", "")}
                })
            
            legs.append(leg)
        
        return legs

