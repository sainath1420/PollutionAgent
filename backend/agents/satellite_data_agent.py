"""Satellite Data Agent - Fetches satellite-derived pollution data."""
import httpx
from typing import Dict, Any, Optional
from datetime import datetime
from config import settings
from models import Location, PollutionData, AQILevel


class SatelliteDataAgent:
    """Agent responsible for fetching satellite-derived pollution data."""
    
    def __init__(self):
        self.openweather_key = settings.openweather_api_key
        self.openweather_air_pollution_url = f"{settings.openweather_air_pollution_base_url}/air_pollution"
    
    async def fetch_openweather_air_pollution(self, location: Location) -> Optional[PollutionData]:
        """
        Fetch air pollution data from OpenWeather Air Pollution API.
        This uses satellite and ground-based data.
        
        Args:
            location: Geographic location
            
        Returns:
            PollutionData object or None if unavailable
        """
        if not self.openweather_key:
            return None
        
        url = f"{self.openweather_air_pollution_url}"
        params = {
            "lat": location.latitude,
            "lon": location.longitude,
            "appid": self.openweather_key
        }
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                response = await client.get(url, params=params)
                response.raise_for_status()
                data = response.json()
                
                # OpenWeather Air Pollution API returns a list directly
                # Check if we have valid data
                if not data.get("list") or len(data.get("list", [])) == 0:
                    return None
                
                # OpenWeather Air Pollution API returns list with one item
                air_data = data.get("list", [{}])[0]
                components = air_data.get("components", {})  # Note: it's "components", not "main"
                aqi_value = air_data.get("aqi", 1)  # 1-5 scale, convert to 0-500
                
                # Convert OpenWeather AQI (1-5) to standard AQI (0-500)
                aqi_standard = self._convert_openweather_aqi(aqi_value)
                
                pollution = PollutionData(
                    pm25=components.get("pm2_5"),
                    pm10=components.get("pm10"),
                    no2=components.get("no2"),
                    o3=components.get("o3"),
                    co=components.get("co"),  # OpenWeather returns CO in µg/m³
                    so2=components.get("so2"),
                    aqi=aqi_standard,
                    aqi_level=self._get_aqi_level(aqi_standard),
                    timestamp=datetime.fromtimestamp(air_data.get("dt", datetime.now().timestamp()))
                )
                
                return pollution
                
            except Exception as e:
                print(f"OpenWeather Air Pollution API error: {str(e)}")
                return None
    
    async def fetch_satellite_pollution_data(self, location: Location) -> Dict[str, Any]:
        """
        Fetch satellite-derived pollution data from all available sources.
        
        Args:
            location: Geographic location
            
        Returns:
            Dictionary with satellite data from multiple sources
        """
        results = {
            "openweather": None,
            "sources": []
        }
        
        # Fetch from OpenWeather Air Pollution API
        openweather_data = await self.fetch_openweather_air_pollution(location)
        if openweather_data:
            results["openweather"] = openweather_data
            results["sources"].append("OpenWeather Air Pollution API")
        
        return results
    
    def merge_satellite_with_ground_data(
        self,
        ground_data: PollutionData,
        satellite_data: Dict[str, Any]
    ) -> PollutionData:
        """
        Merge satellite data with ground-based data for comprehensive analysis.
        Satellite data fills gaps where ground sensors are unavailable.
        
        Args:
            ground_data: Ground-based pollution data (from WAQI)
            satellite_data: Satellite-derived data
            
        Returns:
            Enhanced PollutionData with merged values
        """
        # Start with ground data
        merged = PollutionData(
            pm25=ground_data.pm25,
            pm10=ground_data.pm10,
            no2=ground_data.no2,
            o3=ground_data.o3,
            co=ground_data.co,
            so2=ground_data.so2,
            aqi=ground_data.aqi,
            aqi_level=ground_data.aqi_level,
            timestamp=ground_data.timestamp
        )
        
        # Enhance with OpenWeather satellite data if available
        if satellite_data.get("openweather"):
            ow_data = satellite_data["openweather"]
            # Use satellite data where ground data is missing
            if not merged.no2 and ow_data.no2:
                merged.no2 = ow_data.no2
            if not merged.so2 and ow_data.so2:
                merged.so2 = ow_data.so2
            if not merged.o3 and ow_data.o3:
                merged.o3 = ow_data.o3
            if not merged.co and ow_data.co:
                merged.co = ow_data.co
            # Average PM values if both available for better accuracy
            if merged.pm25 and ow_data.pm25:
                merged.pm25 = (merged.pm25 + ow_data.pm25) / 2
            elif not merged.pm25 and ow_data.pm25:
                merged.pm25 = ow_data.pm25
        
        # Recalculate AQI if we have more complete data now
        if merged.pm25 or merged.no2 or merged.o3:
            # Simple AQI calculation based on highest pollutant
            calculated_aqi = self._calculate_aqi_from_components(merged)
            if calculated_aqi and (not merged.aqi or calculated_aqi > merged.aqi):
                merged.aqi = calculated_aqi
                merged.aqi_level = self._get_aqi_level(calculated_aqi)
        
        return merged
    
    @staticmethod
    def _convert_openweather_aqi(ow_aqi: int) -> int:
        """Convert OpenWeather AQI (1-5) to standard AQI (0-500)."""
        # OpenWeather uses 1-5 scale: 1=Good, 2=Fair, 3=Moderate, 4=Poor, 5=Very Poor
        conversion_map = {
            1: 50,   # Good
            2: 100,  # Fair
            3: 150,  # Moderate
            4: 200,  # Poor
            5: 300   # Very Poor
        }
        return conversion_map.get(ow_aqi, 100)
    
    @staticmethod
    def _calculate_aqi_from_components(pollution: PollutionData) -> Optional[int]:
        """Calculate AQI from pollutant components."""
        # Use the highest AQI from available pollutants
        aqi_values = []
        
        if pollution.pm25:
            # PM2.5 AQI calculation (simplified)
            if pollution.pm25 <= 12:
                aqi_values.append(int(50 * (pollution.pm25 / 12)))
            elif pollution.pm25 <= 35.4:
                aqi_values.append(int(50 + 50 * ((pollution.pm25 - 12) / 23.4)))
            elif pollution.pm25 <= 55.4:
                aqi_values.append(int(100 + 50 * ((pollution.pm25 - 35.4) / 20)))
            else:
                aqi_values.append(int(150 + 50 * ((pollution.pm25 - 55.4) / 44.6)))
        
        if pollution.no2:
            # NO2 AQI (simplified)
            if pollution.no2 <= 53:
                aqi_values.append(int(50 * (pollution.no2 / 53)))
            elif pollution.no2 <= 100:
                aqi_values.append(int(50 + 50 * ((pollution.no2 - 53) / 47)))
            else:
                aqi_values.append(int(100 + 50 * ((pollution.no2 - 100) / 100)))
        
        return max(aqi_values) if aqi_values else None
    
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

