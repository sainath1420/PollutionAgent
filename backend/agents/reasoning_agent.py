"""Reasoning Agent - Uses Agno Agent to explain pollution causes."""
from agno.agent import Agent
from agno.models.openai import OpenAIChat
from typing import Dict, Any
from models import FusedData, ReasoningResult, Location, RouteComparison, Route
from config import settings


class ReasoningAgent:
    """Agent responsible for reasoning about pollution causes using Agno Agent."""
    
    def __init__(self):
        # Create Agno agent for reasoning
        self.agent = Agent(
            name="ReasoningAgent",
            model=OpenAIChat(
                id="gpt-4o-mini",
                api_key=settings.openai_api_key
            ),
            instructions="""You are an environmental expert analyzing air pollution data. 
Your task is to explain why air quality is at a certain level, identify pollution sources, 
and provide evidence-backed reasoning. Always respond in JSON format with these keys:
- explanation: string (detailed explanation)
- primary_cause: string (main cause of pollution)
- secondary_factors: array of strings (contributing factors)
- confidence_score: number 0-100 (confidence in assessment)
- sources: array of strings (identified pollution sources)
- health_advisory: string (optional health advice if AQI is unhealthy)

Consider wind patterns, weather conditions, time of day, and known pollution sources.""",
            markdown=False,
        )
    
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
            
            # Validate that we got real reasoning, not fallback
            if reasoning.explanation and len(reasoning.explanation) > 50:
                return reasoning
            else:
                # If response is too short, use data-driven fallback
                print("LLM response too short, using data-driven reasoning")
                return self._generate_fallback_reasoning(fused_data)
            
        except Exception as e:
            # Log the error for debugging
            print(f"Reasoning agent error: {str(e)}")
            # Fallback to data-driven reasoning (not hardcoded)
            return self._generate_fallback_reasoning(fused_data)
    
    def _build_reasoning_prompt(
        self,
        fused_data: FusedData,
        location: Location
    ) -> str:
        """Build prompt for reasoning agent."""
        pollution = fused_data.pollution
        weather = fused_data.weather
        
        # Build location string dynamically
        location_str = f"{location.latitude}, {location.longitude}"
        if location.address:
            location_str = location.address
        elif location.city:
            location_str = f"{location.city}, {location.country or ''}"
        
        prompt = f"""You are an environmental expert analyzing air pollution data.

Location: {location_str}
Coordinates: {location.latitude}, {location.longitude}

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
- Local geography and known pollution sources in the area
- Construction activity
- Weather conditions affecting pollution
"""
        return prompt
    
    def _generate_reasoning(self, prompt: str) -> str:
        """Generate reasoning using Agno Agent."""
        try:
            # Use Agno agent to generate reasoning
            response = self.agent.run(
                input=prompt,
                stream=False
            )
            
            if not response or not response.content:
                raise Exception("Empty response from Agno agent")
            
            return response.content
        except Exception as e:
            # Log the actual error for debugging
            print(f"Agno Agent error: {str(e)}")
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
        """Parse text response when JSON parsing fails - extract info from actual LLM response."""
        import re
        
        # Use the full response as explanation
        explanation = response_text.strip()
        if len(explanation) > 1000:
            explanation = explanation[:1000] + "..."
        
        # Try to extract structured info from text using patterns
        primary_cause = None
        secondary_factors = []
        sources = []
        
        # Look for patterns in the text
        cause_patterns = [
            r"primary cause[:\s]+([^\.\n]+)",
            r"main reason[:\s]+([^\.\n]+)",
            r"caused by[:\s]+([^\.\n]+)",
        ]
        
        for pattern in cause_patterns:
            match = re.search(pattern, explanation, re.IGNORECASE)
            if match:
                primary_cause = match.group(1).strip()
                break
        
        # Extract factors
        factors_pattern = r"(?:secondary|contributing|additional).*?factors?[:\s]+([^\.\n]+)"
        match = re.search(factors_pattern, explanation, re.IGNORECASE)
        if match:
            factors_text = match.group(1)
            secondary_factors = [f.strip() for f in re.split(r'[,;]', factors_text) if f.strip()]
        
        # Extract sources
        sources_pattern = r"(?:sources?|origins?)[:\s]+([^\.\n]+)"
        match = re.search(sources_pattern, explanation, re.IGNORECASE)
        if match:
            sources_text = match.group(1)
            sources = [s.strip() for s in re.split(r'[,;]', sources_text) if s.strip()]
        
        # Fallback to data-driven analysis if extraction fails
        if not primary_cause:
            pollution = fused_data.pollution
            if pollution.pm25 and pollution.pm25 > 100:
                primary_cause = f"High PM2.5 levels ({pollution.pm25} µg/m³) from particulate matter sources"
            elif pollution.no2 and pollution.no2 > 80:
                primary_cause = f"Elevated NO₂ levels ({pollution.no2} µg/m³) from traffic and industrial emissions"
            elif pollution.aqi and pollution.aqi > 150:
                primary_cause = "Elevated air pollution levels (AQI > 150)"
            else:
                primary_cause = "Multiple contributing factors based on current pollution levels"
        
        if not secondary_factors:
            weather = fused_data.weather
            secondary_factors = []
            if weather.wind_speed < 2:
                secondary_factors.append("Low wind speed limiting pollution dispersion")
            if weather.humidity > 70:
                secondary_factors.append("High humidity trapping pollutants")
            if not secondary_factors:
                secondary_factors = ["Weather conditions", "Local emissions"]
        
        if not sources:
            pollution = fused_data.pollution
            sources = []
            if pollution.no2 and pollution.no2 > 50:
                sources.append("Traffic emissions")
            if pollution.pm25 and pollution.pm25 > 50:
                sources.append("Industrial sources")
            if pollution.so2 and pollution.so2 > 20:
                sources.append("Industrial/energy production")
            if not sources:
                sources = ["Local emissions", "Regional transport"]
        
        # Health advisory
        health_advisory = None
        if fused_data.pollution.aqi and fused_data.pollution.aqi > 150:
            health_advisory = f"Air quality is unhealthy (AQI: {fused_data.pollution.aqi}). Sensitive groups should avoid outdoor activities."
        elif fused_data.pollution.aqi and fused_data.pollution.aqi > 100:
            health_advisory = "Air quality is moderate. Sensitive individuals may experience minor symptoms."
        
        return ReasoningResult(
            explanation=explanation,
            primary_cause=primary_cause,
            secondary_factors=secondary_factors,
            confidence_score=65.0,  # Lower confidence for text parsing
            sources=sources,
            health_advisory=health_advisory
        )
    
    def _generate_fallback_reasoning(self, fused_data: FusedData) -> ReasoningResult:
        """Generate data-driven fallback reasoning if LLM fails - based on actual data, not hardcoded."""
        pollution = fused_data.pollution
        weather = fused_data.weather
        
        # Build explanation from actual data
        explanation_parts = []
        explanation_parts.append(f"Air quality index: {pollution.aqi} ({pollution.aqi_level.value if pollution.aqi_level else 'Unknown'})")
        
        if pollution.pm25:
            pm25_status = "high" if pollution.pm25 > 100 else "moderate" if pollution.pm25 > 50 else "low"
            explanation_parts.append(f"PM2.5: {pollution.pm25} µg/m³ ({pm25_status})")
        
        if pollution.no2:
            no2_status = "high" if pollution.no2 > 80 else "moderate" if pollution.no2 > 50 else "low"
            explanation_parts.append(f"NO₂: {pollution.no2} µg/m³ ({no2_status})")
        
        if pollution.o3:
            explanation_parts.append(f"O₃: {pollution.o3} µg/m³")
        
        wind_dir = self._wind_direction_name(weather.wind_direction)
        explanation_parts.append(f"Weather: {weather.wind_speed} m/s winds from {wind_dir}, {weather.temperature}°C, {weather.humidity}% humidity")
        
        explanation = ". ".join(explanation_parts) + "."
        
        # Determine primary cause from actual data
        primary_cause = None
        if pollution.pm25 and pollution.pm25 > 100:
            primary_cause = f"High PM2.5 particulate matter ({pollution.pm25} µg/m³) - likely from traffic, construction, or industrial sources"
        elif pollution.no2 and pollution.no2 > 80:
            primary_cause = f"Elevated NO₂ levels ({pollution.no2} µg/m³) - primarily from vehicle emissions and industrial activity"
        elif pollution.o3 and pollution.o3 > 100:
            primary_cause = f"High ozone levels ({pollution.o3} µg/m³) - formed by chemical reactions in sunlight"
        elif pollution.aqi and pollution.aqi > 150:
            primary_cause = "Elevated air pollution from multiple sources"
        else:
            primary_cause = "Moderate pollution levels from local sources"
        
        # Determine secondary factors from weather data
        secondary_factors = []
        if weather.wind_speed < 2:
            secondary_factors.append(f"Low wind speed ({weather.wind_speed} m/s) limiting pollution dispersion")
        if weather.humidity > 70:
            secondary_factors.append(f"High humidity ({weather.humidity}%) trapping pollutants")
        if weather.visibility and weather.visibility < 5000:
            secondary_factors.append(f"Reduced visibility ({weather.visibility}m) indicating high particulate concentration")
        if not secondary_factors:
            secondary_factors = [f"Weather conditions ({weather.description})", "Local emission patterns"]
        
        # Determine sources from pollutant levels
        sources = []
        if pollution.no2 and pollution.no2 > 50:
            sources.append("Traffic emissions")
        if pollution.pm25 and pollution.pm25 > 50:
            sources.append("Particulate sources (traffic/construction)")
        if pollution.so2 and pollution.so2 > 20:
            sources.append("Industrial/energy production")
        if pollution.co and pollution.co > 1:
            sources.append("Vehicle exhaust")
        if not sources:
            sources = ["Local emissions", "Regional transport"]
        
        # Health advisory based on actual AQI
        health_advisory = None
        if pollution.aqi and pollution.aqi > 200:
            health_advisory = f"Very unhealthy air quality (AQI: {pollution.aqi}). Everyone should avoid outdoor activities."
        elif pollution.aqi and pollution.aqi > 150:
            health_advisory = f"Unhealthy air quality (AQI: {pollution.aqi}). Sensitive groups should avoid outdoor activities."
        elif pollution.aqi and pollution.aqi > 100:
            health_advisory = "Moderate air quality. Sensitive individuals may experience minor symptoms."
        
        return ReasoningResult(
            explanation=explanation,
            primary_cause=primary_cause,
            secondary_factors=secondary_factors,
            confidence_score=50.0,  # Lower confidence for fallback
            sources=sources,
            health_advisory=health_advisory
        )
    
    @staticmethod
    def _wind_direction_name(degrees: int) -> str:
        """Convert wind direction degrees to cardinal direction."""
        directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                     "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
        index = round(degrees / 22.5) % 16
        return directions[index]

