import type { LoginResult, StaffUser } from '../types/auth';
import { ASSISTANT_HISTORY_STORAGE_KEY } from './assistantHistory';

const TOKEN_KEY = 'sabana_auth_token';
const USER_KEY = 'sabana_current_user';
const EXPIRES_KEY = 'sabana_auth_expires_at';

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

interface SessionData {
  token: string;
  user: StaffUser;
  expiresAt?: number;
}

function getLocalStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function getSessionStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage ?? null;
  } catch {
    return null;
  }
}

function getStorages(): StorageLike[] {
  return [getLocalStorage(), getSessionStorage()].filter(
    (storage): storage is StorageLike => storage !== null
  );
}

/**
 * Menyimpan sesi login. `rememberMe = true` memakai localStorage agar sesi
 * bertahan setelah browser ditutup, sedangkan `false` memakai sessionStorage
 * yang berakhir saat tab ditutup.
 */
export function persistSession(result: LoginResult, rememberMe: boolean): void {
  const local = getLocalStorage();
  const session = getSessionStorage();
  const target = rememberMe ? local ?? session : session ?? local;
  if (!target) return;

  clearSession();
  target.setItem(TOKEN_KEY, result.token);
  target.setItem(USER_KEY, JSON.stringify(result.user));

  if (result.expiresIn && result.expiresIn > 0) {
    target.setItem(EXPIRES_KEY, String(Date.now() + result.expiresIn * 1000));
  }
}

export function isSessionExpired(expiresAt?: number, now: number = Date.now()): boolean {
  return typeof expiresAt === 'number' && Number.isFinite(expiresAt) && now >= expiresAt;
}

export function normalizeStoredUser(
  raw: Partial<StaffUser> | null | undefined
): StaffUser | null {
  if (!raw || typeof raw !== 'object') return null;

  return {
    id: String(raw.id ?? ''),
    username: raw.username || raw.email || 'pegawai',
    name: raw.name || 'Pegawai Toko',
    role: raw.role || 'staff',
    ...(raw.email ? { email: raw.email } : {}),
  };
}

/**
 * Membaca sesi aktif dari localStorage atau sessionStorage.
 */
export function readSession(): SessionData | null {
  for (const storage of getStorages()) {
    const token = storage.getItem(TOKEN_KEY);
    const rawUser = storage.getItem(USER_KEY);
    if (!token || !rawUser) continue;

    const rawExpiresAt = storage.getItem(EXPIRES_KEY);
    const expiresAt = rawExpiresAt ? Number(rawExpiresAt) : undefined;

    if (isSessionExpired(expiresAt)) {
      storage.removeItem(TOKEN_KEY);
      storage.removeItem(USER_KEY);
      storage.removeItem(EXPIRES_KEY);
      continue;
    }

    try {
      const user = normalizeStoredUser(JSON.parse(rawUser) as Partial<StaffUser>);
      if (!user) throw new Error('Invalid stored user');
      return expiresAt ? { token, user, expiresAt } : { token, user };
    } catch {
      storage.removeItem(TOKEN_KEY);
      storage.removeItem(USER_KEY);
      storage.removeItem(EXPIRES_KEY);
    }
  }

  return null;
}

export function getAuthToken(): string | null {
  return readSession()?.token ?? null;
}

export function clearSession(): void {
  for (const storage of getStorages()) {
    storage.removeItem(TOKEN_KEY);
    storage.removeItem(USER_KEY);
    storage.removeItem(EXPIRES_KEY);
    storage.removeItem(ASSISTANT_HISTORY_STORAGE_KEY);
  }
}

export function updateSessionUserName(name: string): StaffUser | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) return null;

  for (const storage of getStorages()) {
    const token = storage.getItem(TOKEN_KEY);
    const rawUser = storage.getItem(USER_KEY);
    if (!token || !rawUser) continue;

    try {
      const user = normalizeStoredUser(JSON.parse(rawUser) as Partial<StaffUser>);
      if (!user) continue;
      const updated: StaffUser = { ...user, name: trimmed };
      storage.setItem(USER_KEY, JSON.stringify(updated));
      return updated;
    } catch {
      continue;
    }
  }

  return null;
}
