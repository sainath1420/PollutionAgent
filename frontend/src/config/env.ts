export const config = {
  apiUrl: (window as any).env?.VITE_API_URL || import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
};

