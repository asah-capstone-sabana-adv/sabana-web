import { apiClient } from './client';
import { isMockMode } from './env';
import { mockChatApi } from '../mocks/mockChat';
import type { ChatDraftResult } from '../types/chat';

export const chatApi = {
  async extractChat(rawText: string): Promise<ChatDraftResult> {
    if (isMockMode()) {
      return mockChatApi.extractChat(rawText);
    }
    const res = await apiClient.post<{ data: ChatDraftResult }>('/chat/extract', {
      text: rawText,
    });
    return res.data.data;
  },
};
