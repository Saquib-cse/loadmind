import { apiClient, API_ENDPOINTS } from './client';
import type { Environment, LoadTestConfig, LoadTestRun } from '@/types/loadmind';

export async function startLoadTest(
  config: LoadTestConfig & { projectId: string; environment: Environment }
): Promise<LoadTestRun> {
  const { data } = await apiClient.post<LoadTestRun>(API_ENDPOINTS.loadTesting.list, config);
  return data;
}

export async function fetchLoadTests(params: {
  projectId: string;
  environment: Environment;
}): Promise<LoadTestRun[]> {
  const { data } = await apiClient.get<LoadTestRun[]>(API_ENDPOINTS.loadTesting.list, { params });
  return data;
}

export async function fetchLoadTestDetail(id: string): Promise<LoadTestRun> {
  const { data } = await apiClient.get<LoadTestRun>(API_ENDPOINTS.loadTesting.detail(id));
  return data;
}

export async function stopLoadTest(id: string): Promise<LoadTestRun> {
  const { data } = await apiClient.post<LoadTestRun>(API_ENDPOINTS.loadTesting.stop(id));
  return data;
}
