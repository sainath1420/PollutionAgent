import axiosInstance from './axios-instance';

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
}

const travelApi = {
  query: async (query: TravelQuery): Promise<TravelResponse> => {
    return axiosInstance.post('/travel/query', query);
  },
};

export default travelApi;

