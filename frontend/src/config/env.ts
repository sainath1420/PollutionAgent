export const config = {
  apiUrl: (window as any).env?.VITE_API_URL || import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  googleMapsApiKey: (window as any).env?.VITE_GOOGLE_MAPS_API_KEY || import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
};
 
