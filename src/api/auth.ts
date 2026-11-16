import { apiClient } from './client';
import { isMockMode } from './env';
import { mockAuthApi } from '../mocks/mockAuth';
import type { LoginPayload, LoginResult, StaffUser } from '../types/auth';

export const authApi = {
  async login(payload: LoginPayload): Promise<LoginResult> {
    if (isMockMode()) {
      return mockAuthApi.login(payload);
    }
    const res = await apiClient.post<{ data: LoginResult }>('/auth/login', payload);
    const data = res.data.data;
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined' && data.token) {
      localStorage.setItem('sabana_auth_token', data.token);
      localStorage.setItem('sabana_current_user', JSON.stringify(data.user));
    }
    return data;
  },

  async getProfile(): Promise<StaffUser> {
    if (isMockMode()) {
      return mockAuthApi.getProfile();
    }
    const res = await apiClient.get<{ data: StaffUser }>('/auth/me');
    return res.data.data;
  },

  async logout(): Promise<void> {
    if (isMockMode()) {
      return mockAuthApi.logout();
    }
    try {
      await apiClient.post('/auth/logout');
    } finally {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.removeItem('sabana_auth_token');
        localStorage.removeItem('sabana_current_user');
      }
    }
  },
};
