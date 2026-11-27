import { clearSession, readSession } from '../utils/authSession';
import type { AuthData, ContractUser } from '../api/contracts';
import type { LoginPayload } from '../types/auth';

export const MOCK_DEMO_USERNAME = 'pegawai1';
export const MOCK_DEMO_PASSWORD = 'sabana2026!';

export const MOCK_STAFF_ACCOUNTS: Record<string, ContractUser> = {
  admin1: { id: 1, username: 'admin1', name: 'Admin Toko 1 (Kasir)', role: 'STAFF' },
  admin2: { id: 2, username: 'admin2', name: 'Admin Toko 2 (Kasir)', role: 'STAFF' },
  admin3: { id: 3, username: 'admin3', name: 'Admin Toko 3 (Gudang)', role: 'STAFF' },
  admin4: { id: 4, username: 'admin4', name: 'Admin Toko 4 (Gudang)', role: 'STAFF' },
  admin5: { id: 5, username: 'admin5', name: 'Admin Toko 5 (Pencucian)', role: 'STAFF' },
  admin6: { id: 6, username: 'admin6', name: 'Admin Toko 6 (Servis)', role: 'STAFF' },
  pegawai1: { id: 1, username: 'pegawai1', name: 'Pegawai Toko Jombor', role: 'STAFF' },
  pegawai2: { id: 2, username: 'pegawai2', name: 'Pegawai Toko 2 (Kasir)', role: 'STAFF' },
  pegawai3: { id: 3, username: 'pegawai3', name: 'Pegawai Toko 3 (Gudang)', role: 'STAFF' },
  pegawai4: { id: 4, username: 'pegawai4', name: 'Pegawai Toko 4 (Gudang)', role: 'STAFF' },
  pegawai5: { id: 5, username: 'pegawai5', name: 'Pegawai Toko 5 (Pencucian)', role: 'STAFF' },
  pegawai6: { id: 6, username: 'pegawai6', name: 'Pegawai Toko 6 (Servis)', role: 'STAFF' },
};

const MOCK_STAFF: ContractUser = MOCK_STAFF_ACCOUNTS.pegawai1;

const SIMULATED_DELAY = 150;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const mockAuthApi = {
  async login(payload: LoginPayload): Promise<AuthData> {
    await sleep(SIMULATED_DELAY);
    const { username, password } = payload;
    const normalized = username.trim().toLowerCase().split('@')[0];
    const matchedUser = MOCK_STAFF_ACCOUNTS[normalized];

    if (matchedUser && password === MOCK_DEMO_PASSWORD) {
      return {
        token: `mock-jwt-token-${matchedUser.username}-2026`,
        expires_in: 28800,
        user: matchedUser,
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

  async updateProfile(name: string): Promise<ContractUser> {
    await sleep(SIMULATED_DELAY);
    const current = await this.getProfile();
    return {
      ...current,
      name: name.trim(),
    };
  },

  async logout(): Promise<void> {
    await sleep(SIMULATED_DELAY);
    clearSession();
  },
};
