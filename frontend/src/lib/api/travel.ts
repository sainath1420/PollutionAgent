import axiosInstance from './axios-instance';
import { getSessionId, updateSessionFromResponse } from '../utils/session';

export interface TravelQuery {
  startLocation: string;
  destination: string;
  preferences?: {
    avoidPollution?: boolean;
    avoidTraffic?: boolean;
  };
}

export interface Route {
  id: string;
  duration: number; // in minutes
  distance: number; // in km
  pollutionLevel: 'low' | 'moderate' | 'high';
  pm25Exposure: number;
  co2Saved: number;
  waypoints: Array<{ lat: number; lng: number }>;
}

export interface TravelResponse {
  routes: Route[];
  recommendedRoute: Route;
  message: string;
  session_id?: string;
}

export interface TravelChatRequest {
  query: string;
  user_lat?: number;
  user_lon?: number;
  session_id?: string | null;
}

export interface TravelChatResponse {
  type?: 'chat';
  response?: string;
  session_id: string;
  // Route planning response fields
  success?: boolean;
  routes?: any[];
  aqi?: any;
  explanations?: any;
  weather?: any;
  markers?: any;
  [key: string]: any; // Allow other fields from route planning response
}

const travelApi = {
  /**
   * Send a travel query or chat message
   * Automatically handles session management
   */
  query: async (
    query: string,
    userLat?: number,
    userLon?: number
  ): Promise<TravelChatResponse> => {
    // Get existing session_id from storage
    const sessionId = getSessionId();
    
    const request: TravelChatRequest = {
      query,
      ...(userLat && userLon && { user_lat: userLat, user_lon: userLon }),
      ...(sessionId && { session_id: sessionId }),
    };
    
    // Use a longer timeout for travel API (1 minute = 60000ms)
    // Travel API can take time due to geocoding, route fetching, AQI data, etc.
    const response = await axiosInstance.post<TravelChatResponse>('/travel', request, {
      timeout: 60000, // 1 minute timeout for travel API
    });
    
    // Update session_id from response
    updateSessionFromResponse(response.data);
    
    return response.data;
  },
  
  /**
   * Legacy method for backward compatibility
   */
  queryLegacy: async (query: TravelQuery): Promise<TravelResponse> => {
    return axiosInstance.post('/travel/query', query);
  },
  
  /**
   * Clear the current session (start a new conversation)
   */
  clearSession: () => {
    const { clearSessionId } = require('../utils/session');
    clearSessionId();
  },
};

export default travelApi;

