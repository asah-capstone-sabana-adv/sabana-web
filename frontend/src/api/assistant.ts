import { apiClient } from './client';
import {
  classifyAiError,
  createMockAiFailureError,
  getMockAiFailureMode,
} from './aiError';
import { isMockAssistant } from './env';
import { ApiRequestError } from './errors';
import { askMockAssistant } from '../mocks/mockAssistant';
import type {
  AssistantAskResponse,
  AssistantFeedbackPayload,
  AssistantLocalContext,
} from '../types/assistant';

export const ASSISTANT_MAX_CHARS = 500;
const FEEDBACK_STORAGE_KEY = 'sabana_assistant_feedback_v1';
const MAX_FEEDBACK_HISTORY = 100;

interface StoredAssistantFeedback extends AssistantFeedbackPayload {
  recorded_at: string;
}

function recordFeedbackLocally(payload: AssistantFeedbackPayload): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as StoredAssistantFeedback[]) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const entry: StoredAssistantFeedback = {
      ...payload,
      recorded_at: new Date().toISOString(),
    };
    const next = [...list.filter((item) => item.request_id !== payload.request_id), entry].slice(
      -MAX_FEEDBACK_HISTORY
    );
    window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi
  }
}

export function readLocalAssistantFeedbackLog(): StoredAssistantFeedback[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as StoredAssistantFeedback[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function simulateMockLatency(): Promise<void> {
  if (typeof window === 'undefined') return;
  await new Promise((resolve) => window.setTimeout(resolve, 260));
}

export const assistantApi = {
  async ask(
    question: string,
    localContext: AssistantLocalContext
  ): Promise<AssistantAskResponse> {
    const trimmed = question.trim();

    if (!trimmed) {
      return {
        status: 'clarify',
        answer: 'Ketik pertanyaan seputar stok, harga alat, rekap harian, atau cek pesanan.',
        data: null,
        options: [
          { label: 'Stok tenda hari ini', query: 'Stok tenda hari ini berapa?', function_hint: 'cari_stok' },
          { label: 'Rekap hari ini', query: 'Rekap jadwal ambil & telat hari ini', function_hint: 'rekap_harian' },
          { label: 'Cek pesanan diambil', query: 'Cari pesanan status diambil & jaminannya', function_hint: 'cari_pesanan' },
        ],
        meta: {
          request_id: createRequestId(),
          function: null,
          args: {},
          answered_by: 'template',
          router_confidence: null,
        },
      };
    }

    if (trimmed.length > ASSISTANT_MAX_CHARS) {
      return {
        status: 'rejected',
        answer:
          'Pertanyaan melebihi batas 500 karakter. Jika ini salinan chat WA pelanggan, gunakan menu Tambah Pesanan (Sabana AI).',
        data: null,
        options: [],
        meta: {
          request_id: createRequestId(),
          function: null,
          args: { redirect: 'quick-order', char_count: trimmed.length },
          answered_by: 'template',
          router_confidence: null,
        },
      };
    }

    if (isMockAssistant()) {
      await simulateMockLatency();
      const injectedFailure = getMockAiFailureMode();
      if (injectedFailure) {
        const classified = classifyAiError(createMockAiFailureError(injectedFailure));
        return {
          status: classified.kind === 'validation' ? 'rejected' : 'error',
          answer: classified.message,
          data: null,
          options: [],
          meta: {
            request_id: classified.requestId,
            function: null,
            args: {
              failure_kind: classified.kind,
              retryable: classified.retryable,
            },
            answered_by: 'template',
            router_confidence: null,
          },
        };
      }
      return askMockAssistant(trimmed, localContext);
    }

    try {
      const res = await apiClient.post<
        { data?: AssistantAskResponse } & Partial<AssistantAskResponse>
      >('/assistant/ask', { question: trimmed }, { timeout: 20000 });

      const payload =
        res.data && 'status' in res.data && res.data.status
          ? (res.data as AssistantAskResponse)
          : res.data?.data;

      if (payload && payload.status && typeof payload.answer === 'string') {
        return {
          ...payload,
          options: Array.isArray(payload.options) ? payload.options : [],
        };
      }

      const headerReqId = res.headers?.['x-request-id'];
      throw new ApiRequestError('Format respons asisten tidak valid.', {
        code: 'AI_OUTPUT_INVALID',
        status: 502,
        requestId: typeof headerReqId === 'string' ? headerReqId : undefined,
      });
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        error.status === 401 &&
        error.code !== 'AI_CONFIG_ERROR'
      ) {
        throw error;
      }

      const classified = classifyAiError(error);
      if (classified.kind === 'validation') {
        return {
          status: 'rejected',
          answer: classified.message,
          data: null,
          options: [],
          meta: {
            request_id: classified.requestId,
            function: null,
            args: {
              failure_kind: classified.kind,
              retryable: false,
            },
            answered_by: 'template',
            router_confidence: null,
          },
        };
      }

      return {
        status: 'error',
        answer: classified.message,
        data: null,
        options: [],
        meta: {
          request_id: classified.requestId,
          function: null,
          args: {
            failure_kind: classified.kind,
            retryable: classified.retryable,
          },
          answered_by: 'template',
          router_confidence: null,
        },
      };
    }
  },

  async sendFeedback(payload: AssistantFeedbackPayload): Promise<void> {
    recordFeedbackLocally(payload);
    if (isMockAssistant()) return;
    try {
      await apiClient.post('/assistant/feedback', payload, { timeout: 5000 });
    } catch {
      // Umpan balik tersimpan lokal dan tidak mengganggu interaksi chat
    }
  },
};
