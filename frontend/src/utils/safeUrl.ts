const DEFAULT_PRODUCT_IMAGE = '/assets/products/tenda_catalog.jpg';

/**
 * Memvalidasi URL gambar (dari database atau metadata lokal) agar hanya
 * mengizinkan path relatif aman (`/assets/...`) atau URL HTTPS valid.
 * Menolak skema berbahaya seperti `javascript:`, `data:`, `http:`, dan `//`.
 */
export function sanitizeImageUrl(
  rawUrl?: string | null,
  fallback: string = DEFAULT_PRODUCT_IMAGE
): string {
  const safeFallback =
    fallback && fallback.startsWith('/') && !fallback.startsWith('//')
      ? fallback
      : DEFAULT_PRODUCT_IMAGE;

  if (typeof rawUrl !== 'string') return safeFallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return safeFallback;

  // Tolak karakter kontrol ASCII atau backslash
  if (/[\u0000-\u001F\u007F\\]/.test(trimmed)) {
    return safeFallback;
  }

  // Izinkan path relatif root-based (mis. /assets/products/foo.jpg) tanpa traversal
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return safeFallback;
    const segments = trimmed.split('?')[0].split('#')[0].split('/');
    if (segments.includes('..')) return safeFallback;
    return trimmed;
  }

  // Hanya izinkan URL eksternal dengan protokol HTTPS
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' && parsed.hostname.length > 0) {
      return parsed.toString();
    }
  } catch {
    return safeFallback;
  }

  return safeFallback;
}
