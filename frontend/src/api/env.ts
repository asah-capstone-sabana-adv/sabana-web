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
  const val = getEnv('VITE_USE_MOCK', 'false');
  return val === 'true';
};

const parseModuleMock = (key: string): boolean => {
  const val = getEnv(key, '');
  if (val === 'true') return true;
  if (val === 'false') return false;
  return isMockMode();
};

export const isMockAuth = (): boolean => parseModuleMock('VITE_USE_MOCK_AUTH');
export const isMockInventory = (): boolean => parseModuleMock('VITE_USE_MOCK_ITEMS');
export const isMockOrders = (): boolean => parseModuleMock('VITE_USE_MOCK_ORDERS');
export const isMockChat = (): boolean => parseModuleMock('VITE_USE_MOCK_CHAT');
export const isMockPublic = (): boolean => parseModuleMock('VITE_USE_MOCK_PUBLIC');

/**
 * Default mockup frontend-only sampai endpoint Backend FS-A2 (/assistant/ask) siap.
 * Set VITE_USE_MOCK_ASSISTANT=false saat integrasi live dengan Backend + sabana-ai.
 */
export const isMockAssistant = (): boolean => {
  const val = getEnv('VITE_USE_MOCK_ASSISTANT', '');
  if (val === 'false') return false;
  if (val === 'true') return true;
  return true;
};
