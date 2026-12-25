import { apiClient, API_ENDPOINTS } from './client';
import type { AssistantStructuredResponse, Environment, TimeRange } from '@/types/loadmind';

export interface AssistantChatPayload {
  message: string;
  projectId: string;
  environment: Environment;
  range: TimeRange;
  conversationId?: string;
}

export async function sendAssistantMessage(
  payload: AssistantChatPayload
): Promise<AssistantStructuredResponse> {
  const { data } = await apiClient.post<AssistantStructuredResponse>(
    API_ENDPOINTS.assistant.chat,
    payload
  );
  return data;
}
