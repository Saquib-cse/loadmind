import { apiClient, API_ENDPOINTS } from './client';
import type {
  DashboardSummary,
  Environment,
  LatencyPoint,
  TimeRange,
  TrafficPoint,
} from '@/types/loadmind';

export interface DashboardQueryParams {
  projectId: string;
  environment: Environment;
  range: TimeRange;
}

export async function fetchDashboardSummary(params: DashboardQueryParams): Promise<DashboardSummary> {
  const { data } = await apiClient.get<DashboardSummary>(API_ENDPOINTS.dashboard.summary, {
    params,
  });
  return data;
}

export async function fetchDashboardTraffic(params: DashboardQueryParams): Promise<TrafficPoint[]> {
  const { data } = await apiClient.get<TrafficPoint[]>(API_ENDPOINTS.dashboard.traffic, {
    params,
  });
  return data;
}

export async function fetchDashboardPerformance(
  params: DashboardQueryParams
): Promise<LatencyPoint[]> {
  const { data } = await apiClient.get<LatencyPoint[]>(API_ENDPOINTS.dashboard.performance, {
    params,
  });
  return data;
}
