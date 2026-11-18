import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { getEnv } from './env';
import { normalizeAxiosError } from './errors';
import { clearSession, getAuthToken } from '../utils/authSession';

export const API_BASE_URL = getEnv('VITE_API_URL', '/api/v1');

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request Interceptor: Sisipkan Bearer Token jika tersimpan di sesi
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAuthToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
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
    const requestUrl = error.config?.url || '';
    const isLoginRequest = requestUrl.endsWith('/auth/login');
    if (
      error.response?.status === 401 &&
      !isLoginRequest &&
      typeof window !== 'undefined'
    ) {
      clearSession();
      window.dispatchEvent(new CustomEvent('sabana:unauthorized'));
    }
    return Promise.reject(normalizeAxiosError(error));
  }
);

export default apiClient;
