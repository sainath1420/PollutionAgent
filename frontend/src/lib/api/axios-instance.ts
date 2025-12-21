import axios from 'axios';
import { toast } from '@/hooks/use-toast';
import { config } from '@/config/env';
import { getAccessToken, setAccessToken, redirectToAuth } from '@/lib/utils';
import authApi from './auth';

// Create axios instance with common configuration
const axiosInstance = axios.create({
  // Ensure baseURL is properly formatted
  baseURL: config.apiUrl,
  timeout: 30000, // 30 seconds timeout
  withCredentials: true, // Enable sending cookies with requests
});

// Flag to prevent multiple refresh token requests
let isRefreshing = false;
let failedQueue: Array<{ resolve: (value?: any) => void; reject: (reason?: any) => void; }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  failedQueue = [];
};

// Request interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    // Add authentication token from cookie
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Only set Content-Type to application/json if we're not sending FormData
    if (!(config.data instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json';
    }

    // Log the full URL in development mode for debugging
    if (import.meta.env.DEV) {
      const baseURL = config.baseURL || '';
      const url = config.url || '';
      console.log('API Request URL:', baseURL + url);
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
axiosInstance.interceptors.response.use(
  (response) => {
    return response.data;
  },
  async (error) => {
    const originalRequest = error.config;

    // If the error is 401 and we haven't tried to refresh the token yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      // If we're already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => {
          return axiosInstance(originalRequest);
        }).catch((err) => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Attempt to refresh the token
        const response = await authApi.refreshToken() as any;
        if (response && response.access_token) {
          setAccessToken(response.access_token);
          // Update the original request with the new token
          originalRequest.headers.Authorization = `Bearer ${response.access_token}`;
          // Process any queued requests
          processQueue(null, response.access_token);
          // Retry the original request
          return axiosInstance(originalRequest);
        } else {
          throw new Error('No access token received from refresh');
        }
      } catch (refreshError) {
        // Refresh token failed, redirect to login
        processQueue(refreshError, null);
        redirectToAuth();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // For network errors (no response), provide helpful message
    if (!error.response) {
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        // Handle timeout errors specifically
        const timeoutError = new Error('Request timed out. The server is taking longer than expected to respond. Please try again.');
        (timeoutError as any).isTimeoutError = true;
        return Promise.reject(timeoutError);
      }
      if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK') {
        const networkError = new Error(`Cannot connect to backend server. Please ensure the backend is running on ${config.apiUrl}`);
        (networkError as any).isNetworkError = true;
        return Promise.reject(networkError);
      }
    }

    // For other errors, show toast and reject
    const message = error.response?.data?.message || error.response?.data?.detail || error.message || 'An error occurred';
    
    // Only show toast for non-401 and non-404 errors to avoid duplicate messages
    if (error.response?.status !== 401 && error.response?.status !== 404) {
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;

