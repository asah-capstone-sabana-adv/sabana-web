import { apiClient } from './client';
import { isMockMode } from './env';
import { mockChatApi } from '../mocks/mockChat';
import { toChatDraftResult } from './mappers';
import type { ChatExtractionResponse } from './contracts';
import type { ChatDraftResult } from '../types/chat';

export const chatApi = {
  async extractChat(rawText: string): Promise<ChatDraftResult> {
    if (isMockMode()) {
      return mockChatApi.extractChat(rawText);
    }
    const res = await apiClient.post<ChatExtractionResponse>(
      '/chat-extractions',
      { chat_text: rawText },
      { timeout: 30000 }
    );
    return toChatDraftResult(res.data.data);
  },
};
