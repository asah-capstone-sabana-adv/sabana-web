export const ADMIN_BG_STORAGE_KEY = 'sabana_admin_bg_v1';

export interface AdminBackgroundPreset {
  id: string;
  label: string;
  url: string;
}

export const ADMIN_BG_PRESETS: AdminBackgroundPreset[] = [
  { id: 'mountain', label: 'Pegunungan', url: '/assets/overview-mountain-bg.jpg' },
  { id: 'savana', label: 'Savana', url: '/assets/beranda-savana-bg.jpg' },
  { id: 'meadow', label: 'Padang Rumput', url: '/assets/beranda-meadow-bg.jpg' },
  { id: 'hiker', label: 'Jalur Pendaki', url: '/assets/splash-bg.jpg?v=2' },
  { id: 'welcome-scene', label: 'Lari Puncak', url: '/assets/welcome-bg.jpg' },
  { id: 'login-scene', label: 'Jalur Bukit', url: '/assets/login-bg.jpg' },
  { id: 'sage', label: 'Sage Cream', url: '/assets/sage-cream-bg.jpg' },
  { id: 'warm', label: 'Hangat', url: '/assets/auth-warm-bg.jpg' },
];

export interface AdminBackgroundConfig {
  presetId: string;
  customUrl?: string;
  applyToAllPages: boolean;
}

export const DEFAULT_ADMIN_BG: AdminBackgroundConfig = {
  presetId: 'mountain',
  applyToAllPages: true,
};

export function isValidBackgroundUrl(raw: string | undefined | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('data:image/')
  );
}

export function readAdminBackground(): AdminBackgroundConfig {
  if (typeof window === 'undefined') return DEFAULT_ADMIN_BG;
  try {
    const raw = window.localStorage.getItem(ADMIN_BG_STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_BG;
    const parsed = JSON.parse(raw) as Partial<AdminBackgroundConfig>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_ADMIN_BG;
    const presetId = typeof parsed.presetId === 'string' && parsed.presetId ? parsed.presetId : 'mountain';
    const customUrl = isValidBackgroundUrl(parsed.customUrl) ? parsed.customUrl!.trim() : undefined;
    const applyToAllPages = typeof parsed.applyToAllPages === 'boolean' ? parsed.applyToAllPages : true;

    if ((presetId === 'custom-upload' || presetId === 'custom-url') && !customUrl) {
      return { presetId: 'mountain', applyToAllPages };
    }
    return { presetId, ...(customUrl ? { customUrl } : {}), applyToAllPages };
  } catch {
    return DEFAULT_ADMIN_BG;
  }
}

export function saveAdminBackground(config: AdminBackgroundConfig): boolean {
  if (typeof window === 'undefined') return true;
  try {
    window.localStorage.setItem(ADMIN_BG_STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function resetAdminBackground(): AdminBackgroundConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(ADMIN_BG_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }
  return DEFAULT_ADMIN_BG;
}

export function resolveAdminBackgroundUrl(config: AdminBackgroundConfig): string {
  if (
    (config.presetId === 'custom-upload' || config.presetId === 'custom-url') &&
    isValidBackgroundUrl(config.customUrl)
  ) {
    return config.customUrl!;
  }
  const found = ADMIN_BG_PRESETS.find((p) => p.id === config.presetId);
  return found ? found.url : ADMIN_BG_PRESETS[0].url;
}

export function getAdminBackgroundLabel(config: AdminBackgroundConfig): string {
  if (config.presetId === 'custom-upload' && isValidBackgroundUrl(config.customUrl)) {
    return 'Foto Unggahan';
  }
  if (config.presetId === 'custom-url' && isValidBackgroundUrl(config.customUrl)) {
    return 'URL Kustom';
  }
  const found = ADMIN_BG_PRESETS.find((p) => p.id === config.presetId);
  if (!found || found.id === 'mountain') {
    return 'Pegunungan (Default)';
  }
  return found.label;
}

export function compressImageFileToDataUrl(
  file: File,
  maxDimension = 1280,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File yang dipilih harus berupa gambar (JPG/PNG/WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar dari perangkat.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('File gambar kosong atau tidak valid.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung oleh browser.'));
      img.onload = () => {
        try {
          const width = img.naturalWidth || img.width;
          const height = img.naturalHeight || img.height;
          const scale = Math.min(1, maxDimension / Math.max(width, height, 1));
          const targetWidth = Math.max(1, Math.round(width * scale));
          const targetHeight = Math.max(1, Math.round(height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          reject(new Error('Gagal memproses ukuran gambar.'));
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
