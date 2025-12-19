"""Data Agent - Fetches live pollution and weather data."""
import httpx
from typing import Dict, Any, Optional
from datetime import datetime
from config import settings
from models import PollutionData, WeatherData, Location, AQILevel


class DataAgent:
    """Agent responsible for fetching pollution and weather data."""
    
    def __init__(self):
        self.waqi_base_url = settings.waqi_base_url
        self.openweather_base_url = settings.openweather_base_url
        self.waqi_token = settings.waqi_api_key
        self.openweather_key = settings.openweather_api_key
    
    async def fetch_pollution_data(self, location: Location) -> PollutionData:
        """
        Fetch pollution data from WAQI API.
        
        Args:
            location: Geographic location
            
        Returns:
            PollutionData object with AQI metrics
        """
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
        Fetch both pollution and weather data concurrently.
        
        Args:
            location: Geographic location
            
        Returns:
            Dictionary with pollution and weather data
        """
        import asyncio
        
        pollution_task = self.fetch_pollution_data(location)
        weather_task = self.fetch_weather_data(location)
        
        pollution, weather = await asyncio.gather(pollution_task, weather_task)
        
        return {
            "pollution": pollution,
            "weather": weather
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

