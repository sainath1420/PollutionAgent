"""Route Data Agent - Fetches routes and pollution data along routes."""
import httpx
from typing import List, Dict, Any, Optional
from datetime import datetime
import asyncio
from config import settings
from models import Location, Route, RouteSegment, PollutionData, WeatherData, AQILevel
from agents.data_agent import DataAgent


class RouteDataAgent:
    """Agent responsible for fetching routes and analyzing pollution along routes."""
    
    def __init__(self):
        self.data_agent = DataAgent()
        # Google Maps API - commented out for now (requires billing setup)
        # self.google_maps_api_key = settings.google_maps_api_key
        self.google_maps_api_key = settings.google_maps_api_key if settings.google_maps_api_key else None
        self.directions_base_url = "https://maps.googleapis.com/maps/api/directions/json"
    
    async def get_routes(
        self,
        origin: Location,
        destination: Location,
        travel_mode: str = "driving",
        alternatives: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Get multiple route options from Google Maps Directions API.
        
        Args:
            origin: Start location
            destination: End location
            travel_mode: driving, walking, bicycling, transit
            alternatives: Whether to return alternative routes
            
        Returns:
            List of route dictionaries from Google Maps API
        """
        params = {
            "origin": f"{origin.latitude},{origin.longitude}",
            "destination": f"{destination.latitude},{destination.longitude}",
            "mode": travel_mode,
            "alternatives": "true" if alternatives else "false",
            "key": self.google_maps_api_key
        }
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.get(self.directions_base_url, params=params)
                response.raise_for_status()
                data = response.json()
                
                if data.get("status") != "OK":
                    raise ValueError(f"Google Maps API error: {data.get('status')}")
                
                return data.get("routes", [])
                
            except httpx.HTTPError as e:
                raise Exception(f"Failed to fetch routes: {str(e)}")
            except Exception as e:
                raise Exception(f"Error processing routes: {str(e)}")
    
    def _extract_route_segments(self, route: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Extract segments from a Google Maps route."""
        segments = []
        legs = route.get("legs", [])
        
        for leg in legs:
            steps = leg.get("steps", [])
            for step in steps:
                start_location = step.get("start_location", {})
                end_location = step.get("end_location", {})
                
                segments.append({
                    "start": {
                        "lat": start_location.get("lat"),
                        "lng": start_location.get("lng")
                    },
                    "end": {
                        "lat": end_location.get("lat"),
                        "lng": end_location.get("lng")
                    },
                    "distance": step.get("distance", {}).get("value", 0),  # meters
                    "duration": step.get("duration", {}).get("value", 0),  # seconds
                    "polyline": step.get("polyline", {}).get("points", "")
                })
        
        return segments
    
    async def analyze_route_pollution(
        self,
        route: Dict[str, Any],
        route_id: str
    ) -> Route:
        """
        Analyze pollution along a route by sampling multiple points.
        
        Args:
            route: Route dictionary from Google Maps API
            route_id: Unique identifier for the route
            
        Returns:
            Route object with pollution analysis
        """
        legs = route.get("legs", [])
        if not legs:
            raise ValueError("Route has no legs")
        
        # Get route summary
        summary = route.get("summary", "Unknown route")
        
        # Extract start and end locations
        start_leg = legs[0]
        end_leg = legs[-1]
        
        start_location = Location(
            latitude=start_leg.get("start_location", {}).get("lat", 0),
            longitude=start_leg.get("start_location", {}).get("lng", 0),
            address=start_leg.get("start_address")
        )
        
        end_location = Location(
            latitude=end_leg.get("end_location", {}).get("lat", 0),
            longitude=end_leg.get("end_location", {}).get("lng", 0),
            address=end_leg.get("end_address")
        )
        
        # Calculate total distance and duration
        total_distance = sum(leg.get("distance", {}).get("value", 0) for leg in legs)
        total_duration = sum(leg.get("duration", {}).get("value", 0) for leg in legs)
        
        # Sample points along the route (every 2km or at major waypoints)
        sample_points = self._get_sample_points(route)
        
        # Fetch pollution data for sample points
        segments = []
        aqi_values = []
        
        for i, point in enumerate(sample_points):
            try:
                loc = Location(latitude=point["lat"], longitude=point["lng"])
                
                # Fetch pollution and weather data
                data = await self.data_agent.fetch_all_data(loc)
                pollution = data["pollution"]
                weather = data["weather"]
                
                if pollution.aqi:
                    aqi_values.append(pollution.aqi)
                
                # Create segment
                if i < len(sample_points) - 1:
                    next_point = sample_points[i + 1]
                    segment = RouteSegment(
                        start_location=loc,
                        end_location=Location(
                            latitude=next_point["lat"],
                            longitude=next_point["lng"]
                        ),
                        distance_meters=point.get("distance", 0),
                        duration_seconds=point.get("duration", 0),
                        pollution=pollution,
                        weather=weather,
                        polyline=point.get("polyline")
                    )
                    segments.append(segment)
                    
            except Exception as e:
                # Continue with other points if one fails
                print(f"Error fetching data for point {i}: {str(e)}")
                continue
        
        # Calculate route-level metrics
        average_aqi = sum(aqi_values) / len(aqi_values) if aqi_values else None
        max_aqi = max(aqi_values) if aqi_values else None
        
        # Calculate pollution exposure score (0-100, lower is better)
        pollution_exposure_score = self._calculate_exposure_score(aqi_values, total_duration)
        
        # Determine health rating
        health_rating = self._get_health_rating(average_aqi)
        
        return Route(
            route_id=route_id,
            summary=summary,
            start_location=start_location,
            end_location=end_location,
            total_distance_meters=total_distance,
            total_duration_seconds=total_duration,
            segments=segments,
            average_aqi=average_aqi,
            max_aqi=max_aqi,
            pollution_exposure_score=pollution_exposure_score,
            health_rating=health_rating
        )
    
    def _get_sample_points(self, route: Dict[str, Any], max_samples: int = 10) -> List[Dict[str, Any]]:
        """Get sample points along the route for pollution analysis."""
        points = []
        legs = route.get("legs", [])
        
        # Sample from start, middle points, and end
        for leg in legs:
            # Start point
            start_loc = leg.get("start_location", {})
            points.append({
                "lat": start_loc.get("lat"),
                "lng": start_loc.get("lng"),
                "distance": 0,
                "duration": 0
            })
            
            # Sample from steps (every few steps)
            steps = leg.get("steps", [])
            step_interval = max(1, len(steps) // max_samples)
            
            for i in range(0, len(steps), step_interval):
                step = steps[i]
                end_loc = step.get("end_location", {})
                points.append({
                    "lat": end_loc.get("lat"),
                    "lng": end_loc.get("lng"),
                    "distance": step.get("distance", {}).get("value", 0),
                    "duration": step.get("duration", {}).get("value", 0),
                    "polyline": step.get("polyline", {}).get("points", "")
                })
        
        # End point
        if legs:
            end_leg = legs[-1]
            end_loc = end_leg.get("end_location", {})
            points.append({
                "lat": end_loc.get("lat"),
                "lng": end_loc.get("lng"),
                "distance": end_leg.get("distance", {}).get("value", 0),
                "duration": end_leg.get("duration", {}).get("value", 0)
            })
        
        # Remove duplicates and limit samples
        unique_points = []
        seen = set()
        for point in points:
            key = (round(point["lat"], 4), round(point["lng"], 4))
            if key not in seen and len(unique_points) < max_samples:
                seen.add(key)
                unique_points.append(point)
        
        return unique_points
    
    def _calculate_exposure_score(self, aqi_values: List[float], duration_seconds: int) -> float:
        """Calculate pollution exposure score (0-100, lower is better)."""
        if not aqi_values:
            return 50.0  # Default moderate score
        
        # Weight by AQI and time
        weighted_sum = sum(aqi * (duration_seconds / len(aqi_values)) for aqi in aqi_values)
        total_time = duration_seconds
        
        # Normalize to 0-100 scale
        # Higher AQI and longer exposure = higher score
        avg_aqi = sum(aqi_values) / len(aqi_values)
        time_factor = min(total_time / 3600, 2.0)  # Cap at 2 hours
        
        score = (avg_aqi / 500.0) * 70 + (time_factor / 2.0) * 30
        return min(score, 100.0)
    
    def _get_health_rating(self, average_aqi: Optional[float]) -> str:
        """Get health rating based on average AQI."""
        if average_aqi is None:
            return "Unknown"
        
        if average_aqi <= 50:
            return "Excellent"
        elif average_aqi <= 100:
            return "Good"
        elif average_aqi <= 150:
            return "Moderate"
        elif average_aqi <= 200:
            return "Poor"
        else:
            return "Unhealthy"
    
    async def analyze_routes(
        self,
        origin: Location,
        destination: Location,
        travel_mode: str = "driving",
        alternatives: bool = True
    ) -> List[Route]:
        """
        Analyze multiple routes and return Route objects with pollution data.
        
        NOTE: Requires Google Maps API key. Currently disabled.
        Set GOOGLE_MAPS_API_KEY in .env to enable.
        
        Args:
            origin: Start location
            destination: End location
            travel_mode: Travel mode
            alternatives: Whether to get alternative routes
            
        Returns:
            List of Route objects with pollution analysis
        """
        # Check if Google Maps API is available
        if not self.google_maps_api_key:
            raise ValueError(
                "Google Maps API key not configured. "
                "Route analysis is currently disabled. "
                "To enable: Set GOOGLE_MAPS_API_KEY in .env file. "
                "See GOOGLE_MAPS_BILLING_SETUP.md for setup instructions."
            )
        
        # Get routes from Google Maps
        routes_data = await self.get_routes(origin, destination, travel_mode, alternatives)
        
        # Analyze each route
        analyzed_routes = []
        for i, route_data in enumerate(routes_data):
            try:
                route = await self.analyze_route_pollution(route_data, f"route_{i}")
                analyzed_routes.append(route)
            except Exception as e:
                print(f"Error analyzing route {i}: {str(e)}")
                continue
        
        return analyzed_routes

