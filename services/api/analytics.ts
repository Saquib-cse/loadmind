import { apiClient, API_ENDPOINTS } from './client';
import type {
  AnalyticsData,
  Environment,
  ErrorRatePoint,
  InfrastructureMetric,
  LatencyPoint,
  TimeRange,
  TrafficPoint,
} from '@/types/loadmind';

export interface AnalyticsParams {
  projectId: string;
  environment: Environment;
  range: TimeRange;
}

export async function fetchAnalyticsTraffic(params: AnalyticsParams): Promise<TrafficPoint[]> {
  const { data } = await apiClient.get<TrafficPoint[]>(API_ENDPOINTS.analytics.traffic, { params });
  return data;
}

export async function fetchAnalyticsLatency(params: AnalyticsParams): Promise<LatencyPoint[]> {
  const { data } = await apiClient.get<LatencyPoint[]>(API_ENDPOINTS.analytics.latency, { params });
  return data;
}

export async function fetchAnalyticsErrors(params: AnalyticsParams): Promise<ErrorRatePoint[]> {
  const { data } = await apiClient.get<ErrorRatePoint[]>(API_ENDPOINTS.analytics.errors, { params });
  return data;
}

export async function fetchAnalyticsOverview(params: AnalyticsParams): Promise<AnalyticsData> {
  const [trafficSeries, latencySeries, errorSeries] = await Promise.all([
    fetchAnalyticsTraffic(params),
    fetchAnalyticsLatency(params),
    fetchAnalyticsErrors(params),
  ]);
  const totalRequests = trafficSeries.reduce((acc, p) => acc + p.total, 0);
  const successfulRequests = trafficSeries.reduce((acc, p) => acc + p.success, 0);
  const failedRequests = trafficSeries.reduce((acc, p) => acc + p.failed, 0);
  const avgRps = trafficSeries.length
    ? Math.round(trafficSeries.reduce((acc, p) => acc + p.rps, 0) / trafficSeries.length)
    : 0;
  return {
    rps: avgRps,
    rpm: avgRps * 60,
    totalRequests,
    successfulRequests,
    failedRequests,
    trafficSeries,
    latencySeries,
    errorSeries,
    methodDistribution: [],
    statusDistribution: [],
    topEndpoints: [],
  };
}

export async function fetchInfrastructureMetrics(params: {
  projectId: string;
  environment: Environment;
  range: TimeRange;
}): Promise<InfrastructureMetric[]> {
  const { data } = await apiClient.get<InfrastructureMetric[]>(
    API_ENDPOINTS.infrastructure.metrics,
    { params }
  );
  return data;
}
