import { apiClient } from './client';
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
          answered_by: 'mock-local',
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
          answered_by: 'mock-local',
          router_confidence: null,
        },
      };
    }

    if (isMockAssistant()) {
      await simulateMockLatency();
      return askMockAssistant(trimmed, localContext);
    }

    try {
      const res = await apiClient.post<
        { data?: AssistantAskResponse } & Partial<AssistantAskResponse>
      >('/assistant/ask', { question: trimmed }, { timeout: 15000 });

      const payload =
        res.data && 'status' in res.data && res.data.status
          ? (res.data as AssistantAskResponse)
          : res.data?.data;

      if (payload && payload.status && typeof payload.answer === 'string') {
        return payload;
      }
      return askMockAssistant(trimmed, localContext);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        throw error;
      }
      if (
        error instanceof ApiRequestError &&
        error.status === 422
      ) {
        return {
          status: 'rejected',
          answer: error.message || 'Pertanyaan tidak valid atau melebihi batas panjang.',
          data: null,
          options: [],
          meta: {
            request_id: createRequestId(),
            function: null,
            args: {},
            answered_by: 'template',
            router_confidence: null,
          },
        };
      }
      // Saat route Backend FS-A2 belum dideploy (404/503/504/jaringan), fallback aman ke mock lokal
      if (localContext.stocks.length > 0 || localContext.orders.length > 0) {
        return askMockAssistant(trimmed, localContext);
      }
      return {
        status: 'error',
        answer: 'Data belum bisa diambil, coba lagi beberapa saat lagi.',
        data: null,
        options: [],
        meta: {
          request_id: createRequestId(),
          function: null,
          args: {},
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
