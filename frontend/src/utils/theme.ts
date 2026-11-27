export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type StylePreset = 'hiking-dark' | 'cardy-light' | 'cardy-dark' | 'forest-light';

export const THEME_STORAGE_KEY = 'sabana_theme';
export const STYLE_STORAGE_KEY = 'sabana_style_preset';

export function normalizeStylePreset(raw: string | null | undefined): StylePreset {
  if (
    raw === 'cardy-light' ||
    raw === 'cardy-dark' ||
    raw === 'forest-light' ||
    raw === 'hiking-dark'
  ) {
    return raw;
  }
  return 'cardy-light';
}

export function readStylePreset(): StylePreset {
  if (typeof window === 'undefined') return 'cardy-light';
  try {
    return normalizeStylePreset(window.localStorage.getItem(STYLE_STORAGE_KEY));
  } catch {
    return 'cardy-light';
  }
}

export function saveStylePreset(preset: StylePreset): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STYLE_STORAGE_KEY, preset);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function applyStylePreset(preset: StylePreset): ResolvedTheme {
  const theme: ThemePreference =
    preset === 'hiking-dark' || preset === 'cardy-dark' ? 'dark' : 'light';
  const resolved = applyThemePreference(theme);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.style = preset;
  }
  return resolved;
}

export function normalizeThemePreference(raw: string | null | undefined): ThemePreference {
  if (raw === 'light' || raw === 'system' || raw === 'dark') {
    return raw;
  }
  return 'dark';
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (preference === 'system') {
    return systemPrefersDark ? 'dark' : 'light';
  }
  return preference;
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function readThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'dark';
  try {
    return normalizeThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'dark';
  }
}

export function saveThemePreference(preference: ThemePreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function applyThemePreference(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(preference, getSystemPrefersDark());
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;
  }
  return resolved;
}

export function subscribeSystemTheme(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}
