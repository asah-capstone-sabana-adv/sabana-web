import type { LoginPayload, LoginResult, StaffUser } from '../types/auth';

const MOCK_STAFF: StaffUser = {
  id: 'usr-jombor-01',
  email: 'admin@sabanaoutdoor.id',
  name: 'Pegawai Toko Jombor',
  role: 'staff',
};

const SIMULATED_DELAY = 150;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const mockAuthApi = {
  async login(payload: LoginPayload): Promise<LoginResult> {
    await sleep(SIMULATED_DELAY);
    const { email, password } = payload;

    // Kredensial default untuk pengujian lokal
    if (
      email.trim().toLowerCase() === 'admin@sabanaoutdoor.id' &&
      password === 'sabana2026!'
    ) {
      const token = 'mock-jwt-token-staff-jombor-2026';
      if (typeof window !== 'undefined') {
        localStorage.setItem('sabana_auth_token', token);
        localStorage.setItem('sabana_current_user', JSON.stringify(MOCK_STAFF));
      }
      return { token, user: MOCK_STAFF };
    }

    throw new Error('Email atau kata sandi salah. Silakan periksa kembali.');
  },

  async getProfile(): Promise<StaffUser> {
    await sleep(SIMULATED_DELAY);
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('sabana_current_user');
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {}
      }
    }
    return MOCK_STAFF;
  },

  async logout(): Promise<void> {
    await sleep(SIMULATED_DELAY);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('sabana_auth_token');
      localStorage.removeItem('sabana_current_user');
    }
  },
};
