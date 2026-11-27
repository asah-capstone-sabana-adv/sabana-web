import { apiClient } from './client';
import { isMockAuth } from './env';
import { mockAuthApi } from '../mocks/mockAuth';
import { clearSession, persistSession, updateSessionUserName } from '../utils/authSession';
import { toLoginResult, toStaffUser } from './mappers';
import type { AuthData, LoginResponse, MeResponse } from './contracts';
import type { LoginPayload, LoginResult, StaffUser } from '../types/auth';

export const authApi = {
  async login(payload: LoginPayload): Promise<LoginResult> {
    const { rememberMe = false, ...credentials } = payload;

    let data: AuthData;
    if (isMockAuth()) {
      data = await mockAuthApi.login(credentials);
    } else {
      const res = await apiClient.post<LoginResponse>('/auth/login', credentials);
      data = res.data.data;
    }

    const result = toLoginResult(data);
    persistSession(result, rememberMe);
    return result;
  },

  async getProfile(): Promise<StaffUser> {
    if (isMockAuth()) {
      return toStaffUser(await mockAuthApi.getProfile());
    }
    const res = await apiClient.get<MeResponse>('/auth/me');
    return toStaffUser(res.data.data);
  },

  async updateProfile(name: string): Promise<StaffUser> {
    const trimmed = name.trim();
    const data = isMockAuth()
      ? await mockAuthApi.updateProfile(trimmed)
      : (await apiClient.patch<MeResponse>('/auth/me', { name: trimmed })).data.data;

    const updated = toStaffUser(data);
    updateSessionUserName(updated.name);
    return updated;
  },

  async logout(): Promise<void> {
    if (isMockAuth()) {
      return mockAuthApi.logout();
    }
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearSession();
    }
  },
};
