"""Data Agent - Fetches live pollution and weather data."""
import httpx
from typing import Dict, Any, Optional
from datetime import datetime
from config import settings
from models import PollutionData, WeatherData, Location, AQILevel
from agents.satellite_data_agent import SatelliteDataAgent


class DataAgent:
    """Agent responsible for fetching pollution and weather data."""
    
    def __init__(self):
        self.waqi_base_url = settings.waqi_base_url
        self.openweather_base_url = settings.openweather_base_url
        self.waqi_token = settings.waqi_api_key
        self.openweather_key = settings.openweather_api_key
        self.satellite_agent = SatelliteDataAgent()
    
    async def fetch_pollution_data(self, location: Location) -> PollutionData:
        """
        Fetch pollution data from WAQI API.
        
        Args:
            location: Geographic location
            
        Returns:
            PollutionData object with AQI metrics
            
        Raises:
            Exception: If WAQI API key is not configured or API call fails
        """
        if not self.waqi_token:
            raise Exception("WAQI API key is not configured. Please set WAQI_API_KEY in your .env file.")
        
        url = f"{self.waqi_base_url}/feed/geo:{location.latitude};{location.longitude}/"
        params = {"token": self.waqi_token}
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                response = await client.get(url, params=params)
                response.raise_for_status()
                data = response.json()
                
                if data.get("status") != "ok":
                    raise ValueError(f"WAQI API error: {data.get('data', {}).get('msg', 'Unknown error')}")
                
                aqi_data = data.get("data", {})
                iaqi = aqi_data.get("iaqi", {})
                
                # Extract pollution metrics
                pollution = PollutionData(
                    pm25=iaqi.get("pm25", {}).get("v"),
                    pm10=iaqi.get("pm10", {}).get("v"),
                    no2=iaqi.get("no2", {}).get("v"),
                    o3=iaqi.get("o3", {}).get("v"),
                    co=iaqi.get("co", {}).get("v"),
                    so2=iaqi.get("so2", {}).get("v"),
                    aqi=aqi_data.get("aqi"),
                    aqi_level=self._get_aqi_level(aqi_data.get("aqi")),
                    timestamp=datetime.now()
                )
                
                return pollution
                
            except httpx.HTTPError as e:
                raise Exception(f"Failed to fetch pollution data: {str(e)}")
            except Exception as e:
                raise Exception(f"Error processing pollution data: {str(e)}")
    
    async def reverse_geocode(self, location: Location) -> Optional[str]:
        """
        Get location name from coordinates using OpenWeather reverse geocoding.
        
        Args:
            location: Geographic location
            
        Returns:
            Location name string or None if geocoding fails
        """
        url = f"{self.openweather_base_url}/weather"
        params = {
            "lat": location.latitude,
            "lon": location.longitude,
            "appid": self.openweather_key,
            "units": "metric"
        }
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                response = await client.get(url, params=params)
                response.raise_for_status()
                data = response.json()
                
                # Extract location name from OpenWeather response
                name = data.get("name", "")
                country = data.get("sys", {}).get("country", "")
                
                if name:
                    location_name = name
                    if country:
                        location_name += f", {country}"
                    return location_name
                
                return None
                
            except Exception:
                # Silently fail - geocoding is optional
                return None
    
    async def fetch_weather_data(self, location: Location) -> WeatherData:
        """
        Fetch weather data from OpenWeather API.
        
        Args:
            location: Geographic location
            
        Returns:
            WeatherData object with meteorological data
        """
        url = f"{self.openweather_base_url}/weather"
        params = {
            "lat": location.latitude,
            "lon": location.longitude,
            "appid": self.openweather_key,
            "units": "metric"
        }
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                response = await client.get(url, params=params)
                response.raise_for_status()
                data = response.json()
                
                weather_main = data.get("weather", [{}])[0]
                wind = data.get("wind", {})
                
                weather = WeatherData(
                    temperature=data.get("main", {}).get("temp", 0),
                    humidity=data.get("main", {}).get("humidity", 0),
                    wind_speed=wind.get("speed", 0),
                    wind_direction=wind.get("deg", 0),
                    pressure=data.get("main", {}).get("pressure", 0),
                    visibility=data.get("visibility"),
                    description=weather_main.get("description", "Unknown"),
                    timestamp=datetime.now()
                )
                
                return weather
                
            except httpx.HTTPError as e:
                raise Exception(f"Failed to fetch weather data: {str(e)}")
            except Exception as e:
                raise Exception(f"Error processing weather data: {str(e)}")
    
    async def fetch_all_data(self, location: Location) -> Dict[str, Any]:
        """
        Fetch pollution, weather, and satellite data concurrently.
        
        Args:
            location: Geographic location
            
        Returns:
            Dictionary with pollution, weather, and satellite data
        """
        import asyncio
        
        # Fetch ground-based data
        pollution_task = self.fetch_pollution_data(location)
        weather_task = self.fetch_weather_data(location)
        
        # Fetch satellite data in parallel
        satellite_task = self.satellite_agent.fetch_satellite_pollution_data(location)
        
        pollution, weather, satellite_data = await asyncio.gather(
            pollution_task, weather_task, satellite_task,
            return_exceptions=True
        )
        
        # Handle weather errors
        if isinstance(weather, Exception):
            raise Exception(f"Failed to fetch weather data: {str(weather)}")
        
        # Handle pollution data - fallback to satellite if WAQI fails
        if isinstance(pollution, Exception):
            # Log the actual error for debugging
            error_msg = str(pollution)
            print(f"WAQI API error: {error_msg}")
            
            # WAQI failed, try to use satellite data as primary source
            if isinstance(satellite_data, dict) and satellite_data.get("openweather"):
                # Use OpenWeather satellite data as primary pollution source
                pollution = satellite_data["openweather"]
                print(f"WAQI API unavailable, using OpenWeather Air Pollution data: {str(pollution)}")
            else:
                # No pollution data available from any source
                raise Exception(f"Failed to fetch pollution data: {error_msg}. Please configure WAQI_API_KEY or ensure OpenWeather API is working.")
        elif isinstance(pollution, PollutionData) and isinstance(satellite_data, dict):
            # Both WAQI and satellite data available - merge them
            pollution = self.satellite_agent.merge_satellite_with_ground_data(
                pollution, satellite_data
            )
        
        return {
            "pollution": pollution,
            "weather": weather,
            "satellite_sources": satellite_data.get("sources", []) if isinstance(satellite_data, dict) else []
        }
    
    @staticmethod
    def _get_aqi_level(aqi: Optional[int]) -> Optional[AQILevel]:
        """Convert AQI value to level category."""
        if aqi is None:
            return None
        
        if aqi <= 50:
            return AQILevel.GOOD
        elif aqi <= 100:
            return AQILevel.MODERATE
        elif aqi <= 150:
            return AQILevel.UNHEALTHY_SENSITIVE
        elif aqi <= 200:
            return AQILevel.UNHEALTHY
        elif aqi <= 300:
            return AQILevel.VERY_UNHEALTHY
        else:
            return AQILevel.HAZARDOUS

