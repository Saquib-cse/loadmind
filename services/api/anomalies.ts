import { apiClient, API_ENDPOINTS } from './client';
import type { Anomaly, Environment } from '@/types/loadmind';

export async function fetchAnomalies(params: {
  projectId: string;
  environment: Environment;
}): Promise<Anomaly[]> {
  const { data } = await apiClient.get<Anomaly[]>(API_ENDPOINTS.anomalies.list, { params });
  return data;
}

export async function fetchAnomalyDetail(id: string): Promise<Anomaly> {
  const { data } = await apiClient.get<Anomaly>(API_ENDPOINTS.anomalies.detail(id));
  return data;
}
