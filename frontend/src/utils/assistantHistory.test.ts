import test from 'node:test';
import assert from 'node:assert/strict';
import type { AssistantMessage } from '../types/assistant';
import {
  ASSISTANT_HISTORY_STORAGE_KEY,
  MAX_ASSISTANT_HISTORY_MESSAGES,
  clearAssistantHistory,
  loadAssistantHistory,
  saveAssistantHistory,
  type SessionStorageLike,
} from './assistantHistory';

function createMemoryStorage(): SessionStorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function makeMessage(index: number): AssistantMessage {
  return {
    id: `msg-${index}`,
    role: index % 2 === 0 ? 'staff' : 'assistant',
    text: `Pesan ke-${index}`,
    timestamp: '2026-12-13T00:45:00.000Z',
  };
}

test('saveAssistantHistory and loadAssistantHistory persist messages within the same staff scope', () => {
  const storage = createMemoryStorage();
  const sample = [makeMessage(1), makeMessage(2)];

  saveAssistantHistory(sample, 'Pegawai1', storage);
  assert.deepEqual(loadAssistantHistory('pegawai1', storage), sample);
  assert.deepEqual(loadAssistantHistory('pegawai2', storage), []);
});

test('saveAssistantHistory caps stored history to MAX_ASSISTANT_HISTORY_MESSAGES and clears when empty', () => {
  const storage = createMemoryStorage();
  const many = Array.from({ length: MAX_ASSISTANT_HISTORY_MESSAGES + 12 }, (_, i) =>
    makeMessage(i + 1)
  );

  saveAssistantHistory(many, 'kasir', storage);
  const loaded = loadAssistantHistory('kasir', storage);
  assert.equal(loaded.length, MAX_ASSISTANT_HISTORY_MESSAGES);
  assert.equal(loaded[0].id, 'msg-13');
  assert.equal(loaded[loaded.length - 1].id, `msg-${MAX_ASSISTANT_HISTORY_MESSAGES + 12}`);

  saveAssistantHistory([], 'kasir', storage);
  assert.equal(storage.getItem(ASSISTANT_HISTORY_STORAGE_KEY), null);
});

test('loadAssistantHistory handles corrupted JSON safely and clearAssistantHistory removes data', () => {
  const storage = createMemoryStorage();
  storage.setItem(ASSISTANT_HISTORY_STORAGE_KEY, '{broken-json');
  assert.deepEqual(loadAssistantHistory('kasir', storage), []);

  saveAssistantHistory([makeMessage(1)], 'kasir', storage);
  clearAssistantHistory(storage);
  assert.deepEqual(loadAssistantHistory('kasir', storage), []);
});
