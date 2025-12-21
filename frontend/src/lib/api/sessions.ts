import axiosInstance from './axios-instance';

export interface TripSession {
  id: number;
  session_id: string;
  created_at: string;
  updated_at: string;
  title: string | null;
  origin: string | null;
  destination: string | null;
  travel_data: any; // Full travel response data
  route_count: number;
  recommended_route_id: string | null;
}

export interface TripSessionCreate {
  travel_data: any;
  title?: string;
  origin?: string;
  destination?: string;
}

const sessionsApi = {
  /**
   * Get all trip sessions
   */
  getAll: async (limit: number = 50): Promise<TripSession[]> => {
    const response = await axiosInstance.get('/sessions', {
      params: { limit },
    });
    return response.data;
  },

  /**
   * Get a specific trip session by session_id
   */
  getById: async (sessionId: string): Promise<TripSession> => {
    const response = await axiosInstance.get(`/sessions/${sessionId}`);
    return response.data;
  },

  /**
   * Create a new trip session
   */
  create: async (sessionData: TripSessionCreate): Promise<TripSession> => {
    const response = await axiosInstance.post('/sessions', sessionData);
    return response.data;
  },

  /**
   * Delete a trip session
   */
  delete: async (sessionId: string): Promise<void> => {
    await axiosInstance.delete(`/sessions/${sessionId}`);
  },
};

export default sessionsApi;

