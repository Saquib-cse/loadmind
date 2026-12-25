import { apiClient, API_ENDPOINTS } from './client';
import type { Environment, Incident, IncidentStatus } from '@/types/loadmind';

export async function fetchIncidents(params: {
  projectId: string;
  environment: Environment;
}): Promise<Incident[]> {
  const { data } = await apiClient.get<Incident[]>(API_ENDPOINTS.incidents.list, { params });
  return data;
}

export async function fetchIncidentDetail(id: string): Promise<Incident> {
  const { data } = await apiClient.get<Incident>(API_ENDPOINTS.incidents.detail(id));
  return data;
}

export async function updateIncident(
  id: string,
  payload: {
    status?: IncidentStatus;
    note?: string;
    resolutionNotes?: string;
  }
): Promise<Incident> {
  const { data } = await apiClient.patch<Incident>(API_ENDPOINTS.incidents.detail(id), payload);
  return data;
}
