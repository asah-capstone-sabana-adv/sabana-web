import { clearSession, readSession } from '../utils/authSession';
import type { AuthData, ContractUser } from '../api/contracts';
import type { LoginPayload } from '../types/auth';

export const MOCK_DEMO_USERNAME = 'pegawai1';
export const MOCK_DEMO_PASSWORD = 'sabana2026!';

const MOCK_STAFF: ContractUser = {
  id: 1,
  username: MOCK_DEMO_USERNAME,
  name: 'Pegawai Toko Jombor',
  role: 'STAFF',
};

const SIMULATED_DELAY = 150;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const mockAuthApi = {
  async login(payload: LoginPayload): Promise<AuthData> {
    await sleep(SIMULATED_DELAY);
    const { username, password } = payload;

    if (
      username.trim().toLowerCase() === MOCK_DEMO_USERNAME &&
      password === MOCK_DEMO_PASSWORD
    ) {
      return {
        token: 'mock-jwt-token-staff-jombor-2026',
        expires_in: 28800,
        user: MOCK_STAFF,
      };
    }

    throw new Error('Username atau kata sandi salah. Silakan periksa kembali.');
  },

  async getProfile(): Promise<ContractUser> {
    await sleep(SIMULATED_DELAY);
    const sessionUser = readSession()?.user;
    if (!sessionUser) return MOCK_STAFF;

    return {
      id: Number(sessionUser.id) || MOCK_STAFF.id,
      username: sessionUser.username,
      name: sessionUser.name,
      role: sessionUser.role === 'staff' ? 'STAFF' : sessionUser.role,
    };
  },

  async logout(): Promise<void> {
    await sleep(SIMULATED_DELAY);
    clearSession();
  },
};
