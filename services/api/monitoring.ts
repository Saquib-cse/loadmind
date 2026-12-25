import { apiClient, API_ENDPOINTS } from './client';
import type { Endpoint, EndpointDetail, Environment, HttpMethod } from '@/types/loadmind';

export interface CreateEndpointPayload {
  url: string;
  service: string;
  method: HttpMethod;
  timeoutMs: number;
  expectedStatus: number;
  intervalSeconds: number;
  description?: string;
  monitoringEnabled: boolean;
  environment: Environment;
  projectId: string;
}

export type UpdateEndpointPayload = Partial<CreateEndpointPayload>;

export async function fetchEndpoints(params: {
  projectId: string;
  environment: Environment;
}): Promise<Endpoint[]> {
  const { data } = await apiClient.get<Endpoint[]>(API_ENDPOINTS.monitoring.list, { params });
  return data;
}

export async function fetchEndpointDetail(id: string): Promise<EndpointDetail> {
  const { data } = await apiClient.get<EndpointDetail>(API_ENDPOINTS.monitoring.detail(id));
  return data;
}

export async function createEndpoint(payload: CreateEndpointPayload): Promise<Endpoint> {
  const { data } = await apiClient.post<Endpoint>(API_ENDPOINTS.monitoring.list, payload);
  return data;
}

export async function updateEndpoint(id: string, payload: UpdateEndpointPayload): Promise<Endpoint> {
  const { data } = await apiClient.put<Endpoint>(API_ENDPOINTS.monitoring.detail(id), payload);
  return data;
}

export async function deleteEndpoint(id: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.monitoring.detail(id));
}
