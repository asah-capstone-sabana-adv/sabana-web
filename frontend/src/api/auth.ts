import { apiClient } from './client';
import { isMockMode } from './env';
import { mockAuthApi } from '../mocks/mockAuth';
import { clearSession, persistSession } from '../utils/authSession';
import type { LoginPayload, LoginResult, StaffUser } from '../types/auth';

export const authApi = {
  async login(payload: LoginPayload): Promise<LoginResult> {
    const { rememberMe = true, ...credentials } = payload;

    if (isMockMode()) {
      return mockAuthApi.login({ ...credentials, rememberMe });
    }

    const res = await apiClient.post<{ data: LoginResult }>('/auth/login', credentials);
    const data = res.data.data;
    persistSession(data, rememberMe);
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
      clearSession();
    }
  },
};
