import type { LoginResult, StaffUser } from '../types/auth';

const TOKEN_KEY = 'sabana_auth_token';
const USER_KEY = 'sabana_current_user';

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

interface SessionData {
  token: string;
  user: StaffUser;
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
}

/**
 * Membaca sesi aktif dari localStorage atau sessionStorage.
 */
export function readSession(): SessionData | null {
  for (const storage of getStorages()) {
    const token = storage.getItem(TOKEN_KEY);
    const rawUser = storage.getItem(USER_KEY);
    if (!token || !rawUser) continue;

    try {
      const user = JSON.parse(rawUser) as StaffUser;
      return { token, user };
    } catch {
      storage.removeItem(TOKEN_KEY);
      storage.removeItem(USER_KEY);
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
  }
}
