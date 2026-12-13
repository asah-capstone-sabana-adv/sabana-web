import type { DetailedStockItem } from './inventory';
import type { OrderRecord } from './order';

export type AssistantFunction =
  | 'cari_stok'
  | 'info_alat'
  | 'rekap_harian'
  | 'cari_pesanan'
  | 'daftar_anomali'
  | 'briefing'
  | 'kondisi_stok';

export type AssistantStatus = 'answered' | 'clarify' | 'rejected' | 'error';

export type AssistantAnsweredBy = 'template' | 'llm';

export type AssistantRowTone = 'default' | 'warning' | 'danger' | 'success';

export interface AssistantDataRow {
  label: string;
  value: string;
  tone?: AssistantRowTone;
}

export interface AssistantDataCard {
  function: AssistantFunction;
  as_of: string;
  rows: AssistantDataRow[];
  total_rows: number;
  truncated: boolean;
}

export interface AssistantOption {
  label: string;
  query: string;
  function_hint?: AssistantFunction | null;
}

export interface AssistantMeta {
  request_id: string;
  function: AssistantFunction | null;
  args: Record<string, unknown>;
  answered_by: AssistantAnsweredBy;
  router_confidence: number | null;
}

export interface AssistantAskResponse {
  status: AssistantStatus;
  answer: string;
  data: AssistantDataCard | null;
  options: AssistantOption[];
  meta: AssistantMeta;
}

export type AssistantFeedbackVerdict = 'correct' | 'incorrect';

export interface AssistantFeedbackPayload {
  request_id: string;
  verdict: AssistantFeedbackVerdict;
  selected_option?: string | null;
}

export interface AssistantLocalContext {
  stocks: DetailedStockItem[];
  orders: OrderRecord[];
  today?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'staff' | 'assistant';
  text: string;
  timestamp: string;
  response?: AssistantAskResponse;
  feedback?: AssistantFeedbackVerdict;
  redirectToQuickOrder?: boolean;
  originalQuery?: string;
}
