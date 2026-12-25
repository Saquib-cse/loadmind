import { apiClient, API_ENDPOINTS } from './client';
import type { Recommendation, RecommendationStatus } from '@/types/loadmind';

export async function fetchRecommendations(params: {
  projectId: string;
}): Promise<Recommendation[]> {
  const { data } = await apiClient.get<Recommendation[]>(API_ENDPOINTS.recommendations.list, {
    params,
  });
  return data;
}

export async function updateRecommendationStatus(
  id: string,
  status: RecommendationStatus
): Promise<Recommendation> {
  const { data } = await apiClient.patch<Recommendation>(API_ENDPOINTS.recommendations.detail(id), {
    status,
  });
  return data;
}
