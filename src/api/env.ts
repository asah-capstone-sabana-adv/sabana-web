/**
 * Safe Environment Variable Accessor
 * Mendukung Vite browser runtime (import.meta.env) dan Node/tsx test runner (process.env)
 */

export function getEnv(key: string, fallback: string = ''): string {
  // 1. Cek import.meta.env (Vite runtime)
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
    if (metaEnv && metaEnv[key] !== undefined) {
      return metaEnv[key];
    }
  } catch {}

  // 2. Cek process.env (Node runtime saat test / SSR)
  try {
    if (typeof process !== 'undefined' && process.env && process.env[key] !== undefined) {
      return process.env[key];
    }
  } catch {}

  return fallback;
}

export const isMockMode = (): boolean => {
  const val = getEnv('VITE_USE_MOCK', 'true');
  return val === 'true';
};
