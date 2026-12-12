export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type StylePreset =
  | 'apple-ios'
  | 'apple-ios-dark'
  | 'mountain-glass'
  | 'mountain-glass-dark';
export type StyleFamily = 'apple-ios' | 'mountain-glass';

export const THEME_STORAGE_KEY = 'sabana_theme';
export const STYLE_STORAGE_KEY = 'sabana_style_preset';
export const DARK_DEFAULT_MIGRATION_KEY = 'sabana_default_dark_v1';

export function isAppleIosPreset(preset: StylePreset): boolean {
  return preset === 'apple-ios' || preset === 'apple-ios-dark';
}

export function isMountainGlassPreset(preset: StylePreset): boolean {
  return preset === 'mountain-glass' || preset === 'mountain-glass-dark';
}

export function isDarkStylePreset(preset: StylePreset): boolean {
  return preset === 'apple-ios-dark' || preset === 'mountain-glass-dark';
}

export function toggleStyleDarkMode(preset: StylePreset): StylePreset {
  if (preset === 'apple-ios') return 'apple-ios-dark';
  if (preset === 'apple-ios-dark') return 'apple-ios';
  if (preset === 'mountain-glass') return 'mountain-glass-dark';
  return 'mountain-glass';
}

export function switchStyleFamily(
  preset: StylePreset,
  family: StyleFamily
): StylePreset {
  const dark = isDarkStylePreset(preset);
  if (family === 'mountain-glass') {
    return dark ? 'mountain-glass-dark' : 'mountain-glass';
  }
  return dark ? 'apple-ios-dark' : 'apple-ios';
}

export function normalizeStylePreset(raw: string | null | undefined): StylePreset {
  if (raw === 'apple-ios' || raw === 'apple-ios-dark') {
    return raw;
  }
  if (raw === 'mountain-glass') {
    return 'apple-ios';
  }
  return 'apple-ios-dark';
}

export function readStylePreset(): StylePreset {
  if (typeof window === 'undefined') return 'apple-ios-dark';
  try {
    if (window.localStorage.getItem(DARK_DEFAULT_MIGRATION_KEY) !== '1') {
      window.localStorage.setItem(STYLE_STORAGE_KEY, 'apple-ios-dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
      window.localStorage.setItem(DARK_DEFAULT_MIGRATION_KEY, '1');
      return 'apple-ios-dark';
    }
    return normalizeStylePreset(window.localStorage.getItem(STYLE_STORAGE_KEY));
  } catch {
    return 'apple-ios-dark';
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
  const theme: ThemePreference = isDarkStylePreset(preset) ? 'dark' : 'light';
  saveThemePreference(theme);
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

export function syncThemeColor(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta instanceof HTMLMetaElement) {
    meta.setAttribute('content', resolved === 'dark' ? '#09110F' : '#F2F5F2');
  }
}

export function applyThemePreference(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(preference, getSystemPrefersDark());
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;
    syncThemeColor(resolved);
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
