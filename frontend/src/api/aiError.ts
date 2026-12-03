import { getEnv } from './env';
import { ApiRequestError } from './errors';

export type AiFailureKind = 'transient' | 'output_invalid' | 'config' | 'validation';

export interface ClassifiedAiError {
  kind: AiFailureKind;
  message: string;
  retryable: boolean;
  requestId: string;
  code?: string;
}

export const AI_GENERIC_ERROR_MESSAGE = 'Fitur gagal dijalankan. Mohon coba lagi.';

const VALID_MOCK_FAILURE_MODES = new Set<AiFailureKind>([
  'transient',
  'output_invalid',
  'config',
  'validation',
]);

export function formatShortRequestId(raw?: string): string {
  const trimmed = raw?.trim();
  if (trimmed) {
    return trimmed.length > 12 ? trimmed.slice(0, 8) : trimmed;
  }
  return `loc-${Math.random().toString(36).slice(2, 6)}`;
}

export function classifyAiError(error: unknown): ClassifiedAiError {
  const isApiErr = error instanceof ApiRequestError;
  const code = isApiErr ? error.code : undefined;
  const status = isApiErr ? error.status : undefined;
  const requestId = formatShortRequestId(isApiErr ? error.requestId : undefined);

  if (code === 'VALIDATION_ERROR' || status === 422) {
    const specificMessage =
      error instanceof Error && error.message.trim()
        ? error.message.trim()
        : 'Masukan tidak valid. Periksa kembali teks yang dikirim.';
    return {
      kind: 'validation',
      message: specificMessage,
      retryable: false,
      requestId,
      code: code || 'VALIDATION_ERROR',
    };
  }

  if (code === 'AI_OUTPUT_INVALID' || code === 'OUTPUT_INVALID') {
    return {
      kind: 'output_invalid',
      message: AI_GENERIC_ERROR_MESSAGE,
      retryable: false,
      requestId,
      code,
    };
  }

  if (code === 'AI_CONFIG_ERROR') {
    console.warn('[Sabana AI] Configuration error', {
      code,
      status,
      requestId,
    });
    return {
      kind: 'config',
      message: AI_GENERIC_ERROR_MESSAGE,
      retryable: false,
      requestId,
      code,
    };
  }

  return {
    kind: 'transient',
    message: AI_GENERIC_ERROR_MESSAGE,
    retryable: true,
    requestId,
    code,
  };
}

export function getMockAiFailureMode(): AiFailureKind | null {
  const raw = getEnv('VITE_MOCK_AI_FAILURE', '').trim().toLowerCase();
  if (VALID_MOCK_FAILURE_MODES.has(raw as AiFailureKind)) {
    return raw as AiFailureKind;
  }
  return null;
}

export function createMockAiFailureError(mode: AiFailureKind): ApiRequestError {
  switch (mode) {
    case 'validation':
      return new ApiRequestError(
        'Teks chat harus antara 10 hingga 8.000 karakter.',
        {
          code: 'VALIDATION_ERROR',
          status: 422,
          requestId: 'mock-422-val',
        }
      );
    case 'output_invalid':
      return new ApiRequestError('Output AI tidak valid.', {
        code: 'AI_OUTPUT_INVALID',
        status: 502,
        requestId: 'mock-502-out',
      });
    case 'config':
      return new ApiRequestError('Konfigurasi AI_API_KEY tidak valid.', {
        code: 'AI_CONFIG_ERROR',
        status: 500,
        requestId: 'mock-500-cfg',
      });
    case 'transient':
      return new ApiRequestError('Layanan AI sementara tidak tersedia.', {
        code: 'AI_UNAVAILABLE',
        status: 503,
        requestId: 'mock-503-tmp',
      });
  }
}
