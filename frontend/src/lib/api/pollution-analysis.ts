import { config } from '@/config/env';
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
      // Note: axiosInstance interceptor returns response.data, so response is already AnalysisResponse
      const response = await axiosInstance.post('/analyze', {
        latitude: location.lat,
        longitude: location.lng,
        address: address,
      }) as unknown as AnalysisResponse;
      return response;
    } catch (error: any) {
      console.error('Error analyzing pollution:', error);
      
      // Handle different types of errors
      if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK') {
        throw new Error(`Cannot connect to backend server. Please ensure the backend is running on ${config.apiUrl}`);
      }
      
      if (error.response) {
        // HTTP error response
        const detail = error.response.data?.detail || error.response.data?.message || 'Unknown server error';
        throw new Error(detail);
      }
      
      if (error.request) {
        // Request was made but no response received
        throw new Error('Backend server did not respond. Please check if the server is running.');
      }
      
      // Other errors
      throw new Error(error.message || 'Failed to analyze pollution. Please try again.');
    }
  },
};

export default pollutionAnalysisApi;

