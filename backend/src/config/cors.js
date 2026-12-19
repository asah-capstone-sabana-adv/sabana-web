const LOCAL_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
];

const PROJECT_VERCEL_ORIGIN_REGEX =
  /^https:\/\/sabana-(?:adventure|web)(?:-[a-zA-Z0-9-]+)*\.vercel\.app$/;

const normalizeOrigin = (origin) => String(origin || '').trim().replace(/\/+$/, '');

const buildAllowedOrigins = (allowedOriginsEnv = '') => [
  'https://sabana-adventure.vercel.app',
  ...(allowedOriginsEnv
    ? String(allowedOriginsEnv)
        .split(',')
        .map((origin) => normalizeOrigin(origin))
        .filter(Boolean)
    : []),
];

const isAllowedCorsOrigin = (origin, { nodeEnv = 'development', allowedOriginsEnv = '' } = {}) => {
  // Non-browser request (health check internal, server-side call)
  if (!origin) {
    return true;
  }

  const sanitizedOrigin = normalizeOrigin(origin);

  // Lingkungan pengujian dan pengembangan lokal
  if (nodeEnv !== 'production' && LOCAL_DEV_ORIGINS.includes(sanitizedOrigin)) {
    return true;
  }

  // Verifikasi domain frontend yang terdaftar secara eksplisit
  const configuredOrigins = buildAllowedOrigins(allowedOriginsEnv);
  if (configuredOrigins.some((allowed) => normalizeOrigin(allowed) === sanitizedOrigin)) {
    return true;
  }

  // Izinkan hanya domain preview Vercel milik proyek Sabana
  if (PROJECT_VERCEL_ORIGIN_REGEX.test(sanitizedOrigin)) {
    return true;
  }

  return false;
};

module.exports = {
  LOCAL_DEV_ORIGINS,
  PROJECT_VERCEL_ORIGIN_REGEX,
  isAllowedCorsOrigin,
};
