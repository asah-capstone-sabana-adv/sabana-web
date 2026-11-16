import { clearSession, persistSession, readSession } from '../utils/authSession';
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
    const { email, password, rememberMe = true } = payload;

    // Kredensial default untuk pengujian lokal
    if (
      email.trim().toLowerCase() === 'admin@sabanaoutdoor.id' &&
      password === 'sabana2026!'
    ) {
      const token = 'mock-jwt-token-staff-jombor-2026';
      persistSession({ token, user: MOCK_STAFF }, rememberMe);
      return { token, user: MOCK_STAFF };
    }

    throw new Error('Email atau kata sandi salah. Silakan periksa kembali.');
  },

  async getProfile(): Promise<StaffUser> {
    await sleep(SIMULATED_DELAY);
    return readSession()?.user ?? MOCK_STAFF;
  },

  async logout(): Promise<void> {
    await sleep(SIMULATED_DELAY);
    clearSession();
  },
};
