export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type StylePreset =
  | 'apple-ios'
  | 'apple-ios-dark'
  | 'hiking-dark'
  | 'cardy-light'
  | 'cardy-dark'
  | 'forest-light'
  | 'mountain-glass'
  | 'mountain-glass-dark';
export type StyleFamily = 'apple-ios' | 'cardy' | 'mountain-glass';

export const THEME_STORAGE_KEY = 'sabana_theme';
export const STYLE_STORAGE_KEY = 'sabana_style_preset';

export function isAppleIosPreset(preset: StylePreset): boolean {
  return preset === 'apple-ios' || preset === 'apple-ios-dark';
}

export function isMountainGlassPreset(preset: StylePreset): boolean {
  return preset === 'mountain-glass' || preset === 'mountain-glass-dark';
}

export function isDarkStylePreset(preset: StylePreset): boolean {
  return (
    preset === 'apple-ios-dark' ||
    preset === 'hiking-dark' ||
    preset === 'cardy-dark' ||
    preset === 'mountain-glass-dark'
  );
}

export function toggleStyleDarkMode(preset: StylePreset): StylePreset {
  if (preset === 'apple-ios') return 'apple-ios-dark';
  if (preset === 'apple-ios-dark') return 'apple-ios';
  if (preset === 'mountain-glass') return 'mountain-glass-dark';
  if (preset === 'mountain-glass-dark') return 'mountain-glass';
  if (preset === 'cardy-dark' || preset === 'hiking-dark') return 'cardy-light';
  return 'cardy-dark';
}

export function switchStyleFamily(
  preset: StylePreset,
  family: StyleFamily
): StylePreset {
  const dark = isDarkStylePreset(preset);
  if (family === 'apple-ios') {
    return dark ? 'apple-ios-dark' : 'apple-ios';
  }
  if (family === 'mountain-glass') {
    return dark ? 'mountain-glass-dark' : 'mountain-glass';
  }
  return dark ? 'cardy-dark' : 'cardy-light';
}

export function normalizeStylePreset(raw: string | null | undefined): StylePreset {
  if (
    raw === 'apple-ios' ||
    raw === 'apple-ios-dark' ||
    raw === 'cardy-light' ||
    raw === 'cardy-dark' ||
    raw === 'forest-light' ||
    raw === 'hiking-dark' ||
    raw === 'mountain-glass' ||
    raw === 'mountain-glass-dark'
  ) {
    return raw;
  }
  return 'apple-ios';
}

export function readStylePreset(): StylePreset {
  if (typeof window === 'undefined') return 'apple-ios';
  try {
    return normalizeStylePreset(window.localStorage.getItem(STYLE_STORAGE_KEY));
  } catch {
    return 'apple-ios';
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
