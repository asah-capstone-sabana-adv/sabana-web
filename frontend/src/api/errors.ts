import type { AxiosError } from 'axios';

export class ApiRequestError extends Error {
  readonly code?: string;
  readonly status?: number;
  readonly details?: unknown;

  constructor(
    message: string,
    options: { code?: string; status?: number; details?: unknown } = {}
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = options.code;
    this.status = options.status;
    this.details = options.details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function normalizeAxiosError(error: AxiosError): ApiRequestError {
  const data = error.response?.data;
  const body = isRecord(data) ? data : undefined;
  const message = typeof body?.message === 'string' ? body.message : undefined;
  const isTimeout =
    error.code === 'ECONNABORTED' || /timeout of \d+ms exceeded/i.test(error.message || '');
  const fallback = isTimeout
    ? 'Server sedang bangun atau koneksi lambat. Tunggu beberapa detik lalu coba lagi.'
    : typeof data === 'string' && data.trim().length > 0
      ? data
      : typeof body?.detail === 'string'
        ? body.detail
        : error.message;

  return new ApiRequestError(message || fallback || 'Terjadi kesalahan pada server.', {
    code: typeof body?.code === 'string' ? body.code : isTimeout ? 'TIMEOUT' : undefined,
    status: error.response?.status,
    details: body?.details,
  });
}
