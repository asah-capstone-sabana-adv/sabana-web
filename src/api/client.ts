import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { getEnv } from './env';

const API_BASE_URL = getEnv('VITE_API_URL', '/api');

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request Interceptor: Sisipkan Bearer Token jika tersimpan di sesi
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('sabana_auth_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Tangani error global 401 (Unauthenticated)
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('sabana_auth_token');
        localStorage.removeItem('sabana_current_user');
      }
      window.dispatchEvent(new CustomEvent('sabana:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default apiClient;
