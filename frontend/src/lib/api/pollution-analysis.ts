import axiosInstance from './axios-instance';

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface PollutionData {
  pm25?: number;
  pm10?: number;
  no2?: number;
  o3?: number;
  co?: number;
  so2?: number;
  aqi?: number;
  aqi_level?: string;
  timestamp?: string;
}

export interface WeatherData {
  temperature?: number;
  humidity?: number;
  wind_speed?: number;
  wind_direction?: number;
  pressure?: number;
  visibility?: number;
  description?: string;
  timestamp?: string;
}

export interface ReasoningResult {
  explanation: string;
  primary_cause: string;
  secondary_factors: string[];
  confidence_score: number;
  sources: string[];
  health_advisory?: string;
}

export interface Evidence {
  aqi_trend_summary: string;
  confidence_score: number;
  data_sources: string[];
  satellite_images?: {
    [key: string]: {
      image_url?: string;
      view_type: string;
      metadata?: any;
    };
  };
}

export interface FusedData {
  location: Location;
  pollution: PollutionData;
  weather: WeatherData;
  trend: string;
  anomaly_detected: boolean;
  baseline_comparison?: any;
  timestamp?: string;
}

export interface AnalysisResponse {
  location: Location;
  fused_data: FusedData;
  reasoning: ReasoningResult;
  evidence: Evidence;
  timestamp?: string;
}

const pollutionAnalysisApi = {
  /**
   * Analyze pollution for a location using backend /api/analyze endpoint
   */
  analyze: async (location: { lat: number; lng: number }, address?: string): Promise<AnalysisResponse> => {
    try {
      const response = await axiosInstance.post('/analyze', {
        latitude: location.lat,
        longitude: location.lng,
        address: address,
      });
      return response;
    } catch (error: any) {
      console.error('Error analyzing pollution:', error);
      throw new Error(error.response?.data?.detail || error.message || 'Failed to analyze pollution');
    }
  },
};

export default pollutionAnalysisApi;

