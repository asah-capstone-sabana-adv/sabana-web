import { apiClient } from './client';
import { isMockChat } from './env';
import { ApiRequestError } from './errors';
import { mockChatApi } from '../mocks/mockChat';
import { toChatDraftResult } from './mappers';
import type { ChatExtractionResponse } from './contracts';
import type { ChatDraftResult } from '../types/chat';

export const chatApi = {
  async extractChat(rawText: string): Promise<ChatDraftResult> {
    if (isMockChat()) {
      return mockChatApi.extractChat(rawText);
    }
    try {
      const res = await apiClient.post<ChatExtractionResponse>(
        '/chat-extractions',
        { chat_text: rawText },
        { timeout: 30000 }
      );
      return toChatDraftResult(res.data.data);
    } catch (error) {
      // Tetap lempar error validasi / autentikasi (4xx kecuali 408/429) agar input invalid tidak disamarkan
      if (
        error instanceof ApiRequestError &&
        error.status !== undefined &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408 &&
        error.status !== 429
      ) {
        throw error;
      }
      // Fallback otomatis ke parser lokal saat microservice AI sedang unavailable/timeout/5xx
      return mockChatApi.extractChat(rawText);
    }
  },
};
