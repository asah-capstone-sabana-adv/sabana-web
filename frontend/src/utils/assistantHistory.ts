import type { AssistantMessage } from '../types/assistant';

export const ASSISTANT_HISTORY_STORAGE_KEY = 'sabana_assistant_history_v1';
export const MAX_ASSISTANT_HISTORY_MESSAGES = 50;

export interface SessionStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

interface StoredAssistantHistory {
  scope: string;
  messages: AssistantMessage[];
}

function getDefaultStorage(): SessionStorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage ?? null;
  } catch {
    return null;
  }
}

function normalizeScope(scope?: string): string {
  const trimmed = scope?.trim().toLowerCase();
  return trimmed || 'default';
}

export function loadAssistantHistory(
  scope?: string,
  storage: SessionStorageLike | null = getDefaultStorage()
): AssistantMessage[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(ASSISTANT_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<StoredAssistantHistory> | null;
    if (!parsed || !Array.isArray(parsed.messages)) return [];
    if (normalizeScope(parsed.scope) !== normalizeScope(scope)) return [];

    return parsed.messages
      .filter(
        (msg): msg is AssistantMessage =>
          Boolean(msg) &&
          typeof msg.id === 'string' &&
          (msg.role === 'staff' || msg.role === 'assistant') &&
          typeof msg.text === 'string' &&
          typeof msg.timestamp === 'string'
      )
      .slice(-MAX_ASSISTANT_HISTORY_MESSAGES);
  } catch {
    return [];
  }
}

export function saveAssistantHistory(
  messages: AssistantMessage[],
  scope?: string,
  storage: SessionStorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    if (messages.length === 0) {
      storage.removeItem(ASSISTANT_HISTORY_STORAGE_KEY);
      return;
    }
    const payload: StoredAssistantHistory = {
      scope: normalizeScope(scope),
      messages: messages.slice(-MAX_ASSISTANT_HISTORY_MESSAGES),
    };
    storage.setItem(ASSISTANT_HISTORY_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan error kuota/izin storage agar obrolan tetap berjalan
  }
}

export function clearAssistantHistory(
  storage: SessionStorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(ASSISTANT_HISTORY_STORAGE_KEY);
  } catch {
    // Abaikan error akses storage
  }
}
