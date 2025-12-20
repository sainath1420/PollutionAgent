"""Fusion Agent - Combines and normalizes data from multiple sources."""
from typing import Dict, Any, Optional
from models import FusedData, Location, PollutionData, WeatherData, TrendIndicator


class FusionAgent:
    """Agent responsible for fusing and normalizing data from multiple sources."""
    
    # Baseline values for pollution thresholds (can be made location-specific)
    BASELINE_PM25 = 50.0  # µg/m³
    BASELINE_PM10 = 80.0  # µg/m³
    BASELINE_NO2 = 40.0   # µg/m³
    
    SPIKE_THRESHOLD = 1.5  # 50% above baseline
    
    def fuse_data(
        self,
        location: Location,
        pollution: PollutionData,
        weather: WeatherData
    ) -> FusedData:
        """
        Fuse pollution and weather data into a unified structure.
        
        Args:
            location: Geographic location
            pollution: Pollution data
            weather: Weather data
            
        Returns:
            FusedData object with normalized and analyzed data
        """
        # Detect anomalies
        anomaly_detected = self._detect_anomaly(pollution)
        
        # Determine trend
        trend = self._determine_trend(pollution)
        
        # Compare with baseline
        baseline_comparison = self._compare_with_baseline(pollution)
        
        return FusedData(
            location=location,
            pollution=pollution,
            weather=weather,
            trend=trend,
            anomaly_detected=anomaly_detected,
            baseline_comparison=baseline_comparison
        )
    
    def _detect_anomaly(self, pollution: PollutionData) -> bool:
        """
        Detect if pollution levels are anomalously high.
        
        Args:
            pollution: Pollution data
            
        Returns:
            True if anomaly detected, False otherwise
        """
        # Check PM2.5
        if pollution.pm25 and pollution.pm25 > self.BASELINE_PM25 * self.SPIKE_THRESHOLD:
            return True
        
        # Check PM10
        if pollution.pm10 and pollution.pm10 > self.BASELINE_PM10 * self.SPIKE_THRESHOLD:
            return True
        
        # Check NO2
        if pollution.no2 and pollution.no2 > self.BASELINE_NO2 * self.SPIKE_THRESHOLD:
            return True
        
        # Check overall AQI
        if pollution.aqi and pollution.aqi > 150:  # Unhealthy threshold
            return True
        
        return False
    
    def _determine_trend(self, pollution: PollutionData) -> TrendIndicator:
        """
        Determine pollution trend based on current levels.
        
        Args:
            pollution: Pollution data
            
        Returns:
            TrendIndicator (SPIKE, NORMAL, or STABLE)
        """
        # Check if levels are significantly above baseline
        if pollution.pm25 and pollution.pm25 > self.BASELINE_PM25 * self.SPIKE_THRESHOLD:
            return TrendIndicator.SPIKE
        
        if pollution.pm10 and pollution.pm10 > self.BASELINE_PM10 * self.SPIKE_THRESHOLD:
            return TrendIndicator.SPIKE
        
        # Check if levels are below baseline
        if pollution.pm25 and pollution.pm25 < self.BASELINE_PM25 * 0.8:
            return TrendIndicator.NORMAL
        
        # Otherwise stable
        return TrendIndicator.STABLE
    
    def _compare_with_baseline(self, pollution: PollutionData) -> Dict[str, Any]:
        """
        Compare current pollution levels with baseline.
        
        Args:
            pollution: Pollution data
            
        Returns:
            Dictionary with comparison metrics
        """
        comparison = {}
        
        if pollution.pm25:
            comparison["pm25"] = {
                "current": pollution.pm25,
                "baseline": self.BASELINE_PM25,
                "difference": pollution.pm25 - self.BASELINE_PM25,
                "percentage_change": ((pollution.pm25 - self.BASELINE_PM25) / self.BASELINE_PM25) * 100
            }
        
        if pollution.pm10:
            comparison["pm10"] = {
                "current": pollution.pm10,
                "baseline": self.BASELINE_PM25,
                "difference": pollution.pm10 - self.BASELINE_PM10,
                "percentage_change": ((pollution.pm10 - self.BASELINE_PM10) / self.BASELINE_PM10) * 100
            }
        
        if pollution.no2:
            comparison["no2"] = {
                "current": pollution.no2,
                "baseline": self.BASELINE_NO2,
                "difference": pollution.no2 - self.BASELINE_NO2,
                "percentage_change": ((pollution.no2 - self.BASELINE_NO2) / self.BASELINE_NO2) * 100
            }
        
        return comparison
    
    def normalize_aqi(self, aqi_value: Optional[int]) -> float:
        """
        Normalize AQI value to 0-1 scale.
        
        Args:
            aqi_value: AQI value
            
        Returns:
            Normalized value between 0 and 1
        """
        if aqi_value is None:
            return 0.0
        
        # Normalize to 0-1 scale (assuming max AQI of 500)
        return min(aqi_value / 500.0, 1.0)

