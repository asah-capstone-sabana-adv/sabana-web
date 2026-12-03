import { apiClient } from './client';
import { createMockAiFailureError, getMockAiFailureMode } from './aiError';
import { isMockChat } from './env';
import { mockChatApi } from '../mocks/mockChat';
import { toChatDraftResult } from './mappers';
import type { ChatExtractionResponse } from './contracts';
import type { ChatDraftResult } from '../types/chat';

export const chatApi = {
  async extractChat(rawText: string): Promise<ChatDraftResult> {
    if (isMockChat()) {
      const injectedFailure = getMockAiFailureMode();
      if (injectedFailure) {
        throw createMockAiFailureError(injectedFailure);
      }
      return mockChatApi.extractChat(rawText);
    }

    const res = await apiClient.post<ChatExtractionResponse>(
      '/chat-extractions',
      { chat_text: rawText },
      { timeout: 30000 }
    );
    const headerReqId = res.headers?.['x-request-id'];
    return toChatDraftResult(
      res.data.data,
      typeof headerReqId === 'string' ? headerReqId : undefined
    );
  },
};
