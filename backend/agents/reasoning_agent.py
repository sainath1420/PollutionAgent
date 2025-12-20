"""Reasoning Agent - Uses Gemini LLM to explain pollution causes."""
import google.generativeai as genai
from typing import Dict, Any
from models import FusedData, ReasoningResult, Location, RouteComparison, Route
from config import settings


class ReasoningAgent:
    """Agent responsible for reasoning about pollution causes using LLM."""
    
    def __init__(self):
        genai.configure(api_key=settings.gemini_api_key)
        self.model = genai.GenerativeModel('gemini-pro')
    
    async def reason_about_pollution(
        self,
        fused_data: FusedData,
        location: Location
    ) -> ReasoningResult:
        """
        Generate reasoning about pollution causes.
        
        Args:
            fused_data: Fused pollution and weather data
            location: Geographic location
            
        Returns:
            ReasoningResult with explanation and confidence
        """
        # Build context prompt
        prompt = self._build_reasoning_prompt(fused_data, location)
        
        try:
            # Generate reasoning using Gemini
            response = self._generate_reasoning(prompt)
            
            # Parse response
            reasoning = self._parse_reasoning_response(response, fused_data)
            
            return reasoning
            
        except Exception as e:
            # Fallback reasoning if LLM fails
            return self._generate_fallback_reasoning(fused_data)
    
    def _build_reasoning_prompt(
        self,
        fused_data: FusedData,
        location: Location
    ) -> str:
        """Build prompt for reasoning agent."""
        pollution = fused_data.pollution
        weather = fused_data.weather
        
        prompt = f"""You are an environmental expert analyzing air pollution data for Hyderabad, India.

Location: {location.latitude}, {location.longitude}
{f"Address: {location.address}" if location.address else ""}

Current Pollution Data:
- PM2.5: {pollution.pm25} µg/m³
- PM10: {pollution.pm10} µg/m³
- NO₂: {pollution.no2} µg/m³
- O₃: {pollution.o3} µg/m³
- Overall AQI: {pollution.aqi} ({pollution.aqi_level.value if pollution.aqi_level else 'Unknown'})

Weather Conditions:
- Temperature: {weather.temperature}°C
- Wind Speed: {weather.wind_speed} m/s
- Wind Direction: {weather.wind_direction}° ({self._wind_direction_name(weather.wind_direction)})
- Humidity: {weather.humidity}%
- Visibility: {weather.visibility} meters
- Condition: {weather.description}

Anomaly Detected: {fused_data.anomaly_detected}
Trend: {fused_data.trend.value}

Based on this data, provide:
1. A clear explanation of why the air quality is at this level
2. The primary cause of pollution (if elevated)
3. Secondary contributing factors
4. A confidence score (0-100) for your assessment
5. Identified pollution sources (e.g., traffic, industry, construction)
6. A brief health advisory if AQI is unhealthy

Format your response as JSON with these keys:
- explanation: string
- primary_cause: string
- secondary_factors: array of strings
- confidence_score: number (0-100)
- sources: array of strings
- health_advisory: string (optional)

Consider:
- Wind direction and speed (affects pollution dispersion)
- Time of day (traffic patterns)
- Known industrial areas in Hyderabad
- Construction activity
- Weather conditions affecting pollution
"""
        return prompt
    
    def _generate_reasoning(self, prompt: str) -> str:
        """Generate reasoning using Gemini."""
        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            raise Exception(f"Failed to generate reasoning: {str(e)}")
    
    def _parse_reasoning_response(
        self,
        response_text: str,
        fused_data: FusedData
    ) -> ReasoningResult:
        """Parse LLM response into ReasoningResult."""
        import json
        import re
        
        try:
            # Try to extract JSON from response
            json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
            if json_match:
                data = json.loads(json_match.group())
            else:
                # Fallback: parse as text
                return self._parse_text_response(response_text, fused_data)
            
            return ReasoningResult(
                explanation=data.get("explanation", "Unable to generate explanation"),
                primary_cause=data.get("primary_cause", "Unknown"),
                secondary_factors=data.get("secondary_factors", []),
                confidence_score=float(data.get("confidence_score", 70)),
                sources=data.get("sources", []),
                health_advisory=data.get("health_advisory")
            )
            
        except Exception as e:
            # Fallback parsing
            return self._parse_text_response(response_text, fused_data)
    
    def _parse_text_response(
        self,
        response_text: str,
        fused_data: FusedData
    ) -> ReasoningResult:
        """Parse text response when JSON parsing fails."""
        # Extract key information from text
        explanation = response_text[:500]  # First 500 chars
        
        # Determine primary cause from data
        primary_cause = "Multiple factors"
        if fused_data.pollution.pm25 and fused_data.pollution.pm25 > 100:
            primary_cause = "High PM2.5 levels from particulate matter"
        elif fused_data.pollution.no2 and fused_data.pollution.no2 > 80:
            primary_cause = "Elevated NO₂ from traffic and industry"
        
        # Health advisory
        health_advisory = None
        if fused_data.pollution.aqi and fused_data.pollution.aqi > 150:
            health_advisory = "Unhealthy air quality. Sensitive groups should avoid outdoor activities."
        
        return ReasoningResult(
            explanation=explanation,
            primary_cause=primary_cause,
            secondary_factors=["Weather conditions", "Traffic patterns"],
            confidence_score=60.0,
            sources=["Traffic", "Industry"],
            health_advisory=health_advisory
        )
    
    def _generate_fallback_reasoning(self, fused_data: FusedData) -> ReasoningResult:
        """Generate fallback reasoning if LLM fails."""
        pollution = fused_data.pollution
        weather = fused_data.weather
        
        explanation = f"The air quality index is {pollution.aqi} ({pollution.aqi_level.value if pollution.aqi_level else 'Unknown'}). "
        
        if pollution.pm25:
            explanation += f"PM2.5 levels are at {pollution.pm25} µg/m³. "
        if pollution.no2:
            explanation += f"NO₂ levels are at {pollution.no2} µg/m³. "
        
        explanation += f"Current weather shows {weather.wind_speed} m/s winds from {self._wind_direction_name(weather.wind_direction)} direction. "
        
        primary_cause = "Multiple contributing factors"
        if pollution.pm25 and pollution.pm25 > 100:
            primary_cause = "High particulate matter (PM2.5) from various sources"
        
        health_advisory = None
        if pollution.aqi and pollution.aqi > 150:
            health_advisory = "Air quality is unhealthy. Limit outdoor activities, especially for sensitive groups."
        
        return ReasoningResult(
            explanation=explanation,
            primary_cause=primary_cause,
            secondary_factors=["Traffic emissions", "Weather conditions"],
            confidence_score=50.0,
            sources=["Traffic", "Industry"],
            health_advisory=health_advisory
        )
    
    @staticmethod
    def _wind_direction_name(degrees: int) -> str:
        """Convert wind direction degrees to cardinal direction."""
        directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                     "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
        index = round(degrees / 22.5) % 16
        return directions[index]

