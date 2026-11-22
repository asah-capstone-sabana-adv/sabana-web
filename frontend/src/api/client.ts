import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { getEnv } from './env';
import { normalizeAxiosError } from './errors';
import { clearSession, getAuthToken } from '../utils/authSession';

export const API_BASE_URL = getEnv('VITE_API_URL', '/api/v1');

const MAX_GET_RETRIES = 2;
const RETRY_DELAYS_MS = [500, 1200];

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  __retryCount?: number;
}

export function isTransientServerError(error: AxiosError): boolean {
  if (!error.response) {
    return error.code !== 'ERR_CANCELED';
  }
  const status = error.response.status;
  return status === 502 || status === 503 || status === 504;
}

function emitServerEvent(name: 'sabana:server-recovering' | 'sabana:server-recovered'): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(name));
  }
}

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

// Response Interceptor: Auto-retry GET pada 502/503/504/network & tangani global 401
apiClient.interceptors.response.use(
  (response) => {
    emitServerEvent('sabana:server-recovered');
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as RetryableRequestConfig | undefined;
    const isIdempotentGet = config?.method?.toLowerCase() === 'get';
    const retryCount = config?.__retryCount ?? 0;

    if (
      config &&
      isIdempotentGet &&
      isTransientServerError(error) &&
      retryCount < MAX_GET_RETRIES
    ) {
      config.__retryCount = retryCount + 1;
      emitServerEvent('sabana:server-recovering');
      const delay = RETRY_DELAYS_MS[retryCount] ?? 1200;
      await new Promise((resolve) => setTimeout(resolve, delay));
      return apiClient.request(config);
    }

    const requestUrl = config?.url || '';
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
