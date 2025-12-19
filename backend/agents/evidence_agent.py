"""Evidence Agent - Generates explainable proof and evidence."""
from typing import Dict, Any, Optional
from datetime import datetime, timedelta
from models import FusedData, ReasoningResult, Evidence, Location


class EvidenceAgent:
    """Agent responsible for generating evidence and proof."""
    
    def generate_evidence(
        self,
        fused_data: FusedData,
        reasoning: ReasoningResult,
        location: Location
    ) -> Evidence:
        """
        Generate evidence for pollution analysis.
        
        Args:
            fused_data: Fused pollution and weather data
            reasoning: Reasoning result from reasoning agent
            location: Geographic location
            
        Returns:
            Evidence object with proof and trace
        """
        # Generate AQI trend summary
        trend_summary = self._generate_trend_summary(fused_data)
        
        # Generate satellite image URL (cached/placeholder)
        satellite_url = self._generate_satellite_url(location)
        
        # Create reasoning trace
        reasoning_trace = self._create_reasoning_trace(fused_data, reasoning)
        
        # Calculate confidence score
        confidence = self._calculate_confidence(fused_data, reasoning)
        
        # List data sources
        data_sources = [
            "World Air Quality Index (WAQI)",
            "OpenWeather API",
            "Google Maps",
            "Sentinel-5P Satellite Data (cached)"
        ]
        
        return Evidence(
            aqi_trend_summary=trend_summary,
            satellite_image_url=satellite_url,
            reasoning_trace=reasoning_trace,
            confidence_score=confidence,
            data_sources=data_sources
        )
    
    def _generate_trend_summary(self, fused_data: FusedData) -> str:
        """Generate summary of AQI trends."""
        pollution = fused_data.pollution
        trend = fused_data.trend
        
        summary = f"Current AQI: {pollution.aqi} ({pollution.aqi_level.value if pollution.aqi_level else 'Unknown'})\n"
        summary += f"Trend: {trend.value} "
        
        if trend.value == "↑":
            summary += "(Spike detected - pollution levels are elevated)"
        elif trend.value == "↓":
            summary += "(Normal - pollution levels are below baseline)"
        else:
            summary += "(Stable - pollution levels are consistent)"
        
        if pollution.pm25:
            summary += f"\nPM2.5: {pollution.pm25} µg/m³"
        if pollution.pm10:
            summary += f"\nPM10: {pollution.pm10} µg/m³"
        if pollution.no2:
            summary += f"\nNO₂: {pollution.no2} µg/m³"
        
        if fused_data.baseline_comparison:
            summary += "\n\nBaseline Comparison:"
            for pollutant, comp in fused_data.baseline_comparison.items():
                pct_change = comp.get("percentage_change", 0)
                summary += f"\n{pollutant.upper()}: {pct_change:+.1f}% from baseline"
        
        return summary
    
    def _generate_satellite_url(self, location: Location) -> Optional[str]:
        """
        Generate satellite image URL.
        
        Note: In production, this would fetch from Google Earth Engine.
        For demo purposes, we use a placeholder or cached image.
        """
        # Placeholder URL - in production, generate from Earth Engine
        # For now, return None or a placeholder
        return None
        # Example: return f"https://api.example.com/satellite/{location.latitude}/{location.longitude}"
    
    def _create_reasoning_trace(
        self,
        fused_data: FusedData,
        reasoning: ReasoningResult
    ) -> Dict[str, Any]:
        """Create structured reasoning trace."""
        return {
            "data_collected": {
                "pollution_metrics": {
                    "pm25": fused_data.pollution.pm25,
                    "pm10": fused_data.pollution.pm10,
                    "no2": fused_data.pollution.no2,
                    "aqi": fused_data.pollution.aqi
                },
                "weather_conditions": {
                    "wind_speed": fused_data.weather.wind_speed,
                    "wind_direction": fused_data.weather.wind_direction,
                    "temperature": fused_data.weather.temperature,
                    "humidity": fused_data.weather.humidity
                }
            },
            "analysis": {
                "anomaly_detected": fused_data.anomaly_detected,
                "trend": fused_data.trend.value,
                "baseline_comparison": fused_data.baseline_comparison
            },
            "reasoning": {
                "primary_cause": reasoning.primary_cause,
                "secondary_factors": reasoning.secondary_factors,
                "identified_sources": reasoning.sources
            },
            "timestamp": datetime.now().isoformat()
        }
    
    def _calculate_confidence(
        self,
        fused_data: FusedData,
        reasoning: ReasoningResult
    ) -> float:
        """
        Calculate overall confidence score.
        
        Factors:
        - Data completeness
        - Anomaly detection confidence
        - Reasoning agent confidence
        - Data quality
        """
        confidence = reasoning.confidence_score
        
        # Adjust based on data completeness
        pollution = fused_data.pollution
        data_points = sum([
            1 if pollution.pm25 else 0,
            1 if pollution.pm10 else 0,
            1 if pollution.no2 else 0,
            1 if pollution.aqi else 0
        ])
        
        # Reduce confidence if data is incomplete
        if data_points < 3:
            confidence *= 0.8
        
        # Increase confidence if anomaly is clearly detected
        if fused_data.anomaly_detected and pollution.aqi and pollution.aqi > 150:
            confidence = min(confidence * 1.1, 100)
        
        return round(confidence, 1)

