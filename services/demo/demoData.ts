import {
  computePercentChange,
  createSeededRandom,
  extractPathFromUrl,
  formatCompactNumber,
} from '@/lib/metrics';
import type {
  AlertThreshold,
  AnalyticsData,
  Anomaly,
  ApiKeyRecord,
  DashboardSummary,
  Endpoint,
  EndpointDetail,
  Environment,
  ErrorRatePoint,
  HttpMethod,
  Incident,
  InfrastructureMetric,
  LatencyPoint,
  LoadTestRun,
  NotificationItem,
  Project,
  Recommendation,
  TimeRange,
  TrafficPoint,
  User,
} from '@/types/loadmind';

/**
 * Centralized deterministic demo dataset.
 * Used exclusively when the application is in DEMO MODE.
 * Never mixed with live FastAPI backend responses.
 */

export const DEMO_USER: User = {
  id: 'usr_demo_01',
  name: 'Alex Rivera',
  email: 'alex.rivera@loadmind.dev',
  role: 'Staff Backend Engineer',
  avatarUrl: '/images/developer-avatar.jpg',
  organization: 'Acme Cloud Systems',
};

export const DEMO_PROJECTS: Project[] = [
  {
    id: 'proj_core_api',
    name: 'Core API Gateway',
    slug: 'core-api',
    region: 'us-east-1',
    description: 'Primary FastAPI ingress handling auth, checkout, orders, and webhooks.',
    activeEndpoints: 8,
  },
  {
    id: 'proj_billing',
    name: 'Billing & Ledger',
    slug: 'billing-ledger',
    region: 'eu-central-1',
    description: 'Subscription invoicing, payment webhooks, and reconciliation workers.',
    activeEndpoints: 5,
  },
  {
    id: 'proj_search',
    name: 'Search & Indexing',
    slug: 'search-index',
    region: 'ap-southeast-1',
    description: 'Full-text query service backed by PostgreSQL read replicas and Redis.',
    activeEndpoints: 4,
  },
];

const RANGE_POINTS: Record<TimeRange, { count: number; labelFn: (i: number, n: number) => string; mult: number }> = {
  '15m': {
    count: 15,
    labelFn: (i, n) => `${n - i}m`,
    mult: 0.08,
  },
  '1h': {
    count: 20,
    labelFn: (i, n) => {
      const min = (n - 1 - i) * 3;
      return min === 0 ? 'now' : `-${min}m`;
    },
    mult: 0.25,
  },
  '24h': {
    count: 24,
    labelFn: (i) => `${String(i).padStart(2, '0')}:00`,
    mult: 1,
  },
  '7d': {
    count: 14,
    labelFn: (i) => {
      const days = ['Dec 18', 'Dec 19', 'Dec 20', 'Dec 21', 'Dec 22', 'Dec 23', 'Dec 24'];
      const day = days[Math.floor(i / 2)] || 'Dec 24';
      return i % 2 === 0 ? `${day} AM` : `${day} PM`;
    },
    mult: 6.4,
  },
};

function seedFor(projectId: string, environment: Environment, range: TimeRange): number {
  const str = `${projectId}:${environment}:${range}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDemoTrafficSeries(
  projectId: string,
  environment: Environment,
  range: TimeRange
): TrafficPoint[] {
  const cfg = RANGE_POINTS[range];
  const rand = createSeededRandom(seedFor(projectId, environment, range) + 11);
  const envScale = environment === 'production' ? 1 : 0.24;
  const projScale = projectId === 'proj_core_api' ? 1 : projectId === 'proj_billing' ? 0.56 : 0.72;
  const baseTotal = 4200 * cfg.mult * envScale * projScale;

  return Array.from({ length: cfg.count }, (_, i) => {
    const wave = Math.sin((i / cfg.count) * Math.PI * 2 - 0.8) * 0.28 + 1;
    const spike = i === Math.floor(cfg.count * 0.72) ? 1.32 : 1;
    const total = Math.max(80, Math.round(baseTotal * wave * spike * (0.88 + rand() * 0.24)));
    const errFactor =
      i === Math.floor(cfg.count * 0.72)
        ? 0.041
        : environment === 'production'
          ? 0.008 + rand() * 0.007
          : 0.015 + rand() * 0.015;
    const failed = Math.round(total * errFactor);
    const success = Math.max(0, total - failed);
    const rps = Math.max(1, Math.round((total / (range === '15m' ? 60 : range === '1h' ? 180 : 3600)) * 10) / 10);
    return {
      time: cfg.labelFn(i, cfg.count),
      total,
      success,
      failed,
      rps,
    };
  });
}

export function getDemoLatencySeries(
  projectId: string,
  environment: Environment,
  range: TimeRange
): LatencyPoint[] {
  const cfg = RANGE_POINTS[range];
  const rand = createSeededRandom(seedFor(projectId, environment, range) + 29);
  const base = environment === 'production' ? 92 : 134;
  const projOffset = projectId === 'proj_billing' ? 28 : projectId === 'proj_search' ? 14 : 0;

  return Array.from({ length: cfg.count }, (_, i) => {
    const spike = i === Math.floor(cfg.count * 0.72) ? 1.78 : i === Math.floor(cfg.count * 0.75) ? 1.35 : 1;
    const avg = Math.round((base + projOffset + rand() * 24) * spike);
    const p50 = Math.round(avg * 0.76);
    const p95 = Math.round(avg * 1.92 + rand() * 18);
    const p99 = Math.round(avg * 2.85 + rand() * 34);
    return {
      time: cfg.labelFn(i, cfg.count),
      avg,
      p50,
      p95,
      p99,
    };
  });
}

export function getDemoErrorSeries(
  projectId: string,
  environment: Environment,
  range: TimeRange
): ErrorRatePoint[] {
  const cfg = RANGE_POINTS[range];
  const rand = createSeededRandom(seedFor(projectId, environment, range) + 53);
  return Array.from({ length: cfg.count }, (_, i) => {
    const spike = i === Math.floor(cfg.count * 0.72) ? 3.2 : 1;
    const base4xx = (environment === 'production' ? 0.6 : 1.1) + rand() * 0.4;
    const base5xx = (environment === 'production' ? 0.22 : 0.48) * spike + rand() * 0.18;
    const errorRate = Math.round((base4xx + base5xx) * 100) / 100;
    return {
      time: cfg.labelFn(i, cfg.count),
      errorRate,
      rate4xx: Math.round(base4xx * 100) / 100,
      rate5xx: Math.round(base5xx * 100) / 100,
    };
  });
}

export function getDemoDashboardSummary(
  projectId: string,
  environment: Environment,
  range: TimeRange
): DashboardSummary {
  const traffic = getDemoTrafficSeries(projectId, environment, range);
  const latency = getDemoLatencySeries(projectId, environment, range);

  const totalRequests = traffic.reduce((sum, p) => sum + p.total, 0);
  const failedRequests = traffic.reduce((sum, p) => sum + p.failed, 0);
  const avgLatency = Math.round(latency.reduce((sum, p) => sum + p.avg, 0) / latency.length);
  const errRate = totalRequests > 0 ? Math.round((failedRequests / totalRequests) * 10000) / 100 : 0;
  const avgRps = Math.round((traffic.reduce((sum, p) => sum + p.rps, 0) / traffic.length) * 10) / 10;
  const healthScore = Math.max(82.4, Math.round((100 - errRate * 3.1 - (avgLatency > 160 ? 2.4 : 0)) * 10) / 10);

  const prevRequests = Math.round(totalRequests * 0.89);
  const prevLatency = Math.round(avgLatency * 0.93);
  const prevErrRate = Math.max(0.2, Math.round((errRate * 0.84) * 100) / 100);
  const prevRps = Math.round(avgRps * 0.91 * 10) / 10;
  const prevHealth = Math.min(99.9, Math.round((healthScore + 0.6) * 10) / 10);

  return {
    systemHealthNote:
      environment === 'production'
        ? '1 endpoint degraded · 2 open anomalies'
        : 'Staging traffic nominal · elevated latency variance',
    metrics: [
      {
        id: 'total-requests',
        label: 'Total Requests',
        value: totalRequests,
        formattedValue: formatCompactNumber(totalRequests),
        previousValue: formatCompactNumber(prevRequests),
        changePercent: computePercentChange(totalRequests, prevRequests),
        positiveDirection: 'up',
        sparkline: traffic.map((p) => ({ t: p.time, v: p.total })),
        caption: `vs previous ${range}`,
      },
      {
        id: 'avg-latency',
        label: 'Average Latency',
        value: avgLatency,
        formattedValue: `${avgLatency} ms`,
        previousValue: `${prevLatency} ms`,
        changePercent: computePercentChange(avgLatency, prevLatency),
        positiveDirection: 'down',
        sparkline: latency.map((p) => ({ t: p.time, v: p.avg })),
        caption: `vs previous ${range}`,
      },
      {
        id: 'error-rate',
        label: 'Error Rate',
        value: errRate,
        formattedValue: `${errRate.toFixed(2)}%`,
        previousValue: `${prevErrRate.toFixed(2)}%`,
        changePercent: computePercentChange(errRate, prevErrRate),
        positiveDirection: 'down',
        sparkline: traffic.map((p) => ({
          t: p.time,
          v: p.total > 0 ? Math.round((p.failed / p.total) * 10000) / 100 : 0,
        })),
        caption: `vs previous ${range}`,
      },
      {
        id: 'rps',
        label: 'Requests / Second',
        value: avgRps,
        formattedValue: avgRps.toFixed(1),
        previousValue: prevRps.toFixed(1),
        changePercent: computePercentChange(avgRps, prevRps),
        positiveDirection: 'up',
        sparkline: traffic.map((p) => ({ t: p.time, v: p.rps })),
        caption: `vs previous ${range}`,
      },
      {
        id: 'system-health',
        label: 'System Health',
        value: healthScore,
        formattedValue: `${healthScore.toFixed(1)}%`,
        previousValue: `${prevHealth.toFixed(1)}%`,
        changePercent: computePercentChange(healthScore, prevHealth),
        positiveDirection: 'up',
        sparkline: traffic.map((p) => {
          const r = p.total > 0 ? (p.failed / p.total) * 100 : 0;
          return { t: p.time, v: Math.max(82, Math.round((100 - r * 3) * 10) / 10) };
        }),
        caption: 'synthetic availability index',
      },
    ],
    infrastructureSnapshot: {
      cpuPercent: environment === 'production' ? 62 : 34,
      memoryPercent: environment === 'production' ? 74 : 49,
      activeConnections: environment === 'production' ? 148 : 38,
      maxConnections: environment === 'production' ? 200 : 100,
      redisMemoryMb: environment === 'production' ? 1290 : 410,
      redisMaxMb: 2048,
    },
    aiSummary: {
      observations: [
        `Traffic volume rose ${Math.abs(computePercentChange(totalRequests, prevRequests))}% compared with the preceding ${range} window, peaking near the late interval.`,
        `P95 latency diverged sharply on POST /api/v1/orders/checkout during the same burst window.`,
        'PostgreSQL connection pool utilization reached 74% of configured capacity (148 / 200 active connections).',
      ],
      issues: [
        'Elevated 5xx error spike detected on /api/v1/orders/checkout (4.1% peak failure rate).',
        'Repeated uncached catalog reads driving higher read-replica CPU utilization.',
      ],
      recommendedActions: [
        'Inspect PostgreSQL slow-query logs for checkout transaction lock contention.',
        'Evaluate Redis cache-aside TTL tuning for GET /api/v1/catalog/search.',
        'Review pool size and connection timeout headroom before the next peak window.',
      ],
      generatedAt: '2026-12-25T03:28:00Z',
      isSimulated: true,
    },
  };
}

export const INITIAL_DEMO_ENDPOINTS: Endpoint[] = [
  {
    id: 'ep_checkout',
    url: 'https://api.loadmind.dev/api/v1/orders/checkout',
    path: '/api/v1/orders/checkout',
    service: 'Orders',
    method: 'POST',
    status: 'degraded',
    avgLatencyMs: 284,
    p95LatencyMs: 612,
    p99LatencyMs: 940,
    requestCount: 48210,
    errorRate: 3.18,
    uptimePercent: 98.42,
    lastChecked: '2026-12-25T03:29:42Z',
    monitoringEnabled: true,
    timeoutMs: 5000,
    expectedStatus: 201,
    intervalSeconds: 30,
    description: 'Transactional order creation and payment intent orchestration.',
    environment: 'production',
    projectId: 'proj_core_api',
  },
  {
    id: 'ep_auth_token',
    url: 'https://api.loadmind.dev/api/v1/auth/token',
    path: '/api/v1/auth/token',
    service: 'Identity',
    method: 'POST',
    status: 'healthy',
    avgLatencyMs: 68,
    p95LatencyMs: 124,
    p99LatencyMs: 186,
    requestCount: 126400,
    errorRate: 0.42,
    uptimePercent: 99.94,
    lastChecked: '2026-12-25T03:29:50Z',
    monitoringEnabled: true,
    timeoutMs: 3000,
    expectedStatus: 200,
    intervalSeconds: 15,
    description: 'JWT issuance and refresh token rotation handler.',
    environment: 'production',
    projectId: 'proj_core_api',
  },
  {
    id: 'ep_catalog_search',
    url: 'https://api.loadmind.dev/api/v1/catalog/search',
    path: '/api/v1/catalog/search',
    service: 'Catalog',
    method: 'GET',
    status: 'healthy',
    avgLatencyMs: 146,
    p95LatencyMs: 318,
    p99LatencyMs: 492,
    requestCount: 284920,
    errorRate: 0.65,
    uptimePercent: 99.88,
    lastChecked: '2026-12-25T03:29:55Z',
    monitoringEnabled: true,
    timeoutMs: 4000,
    expectedStatus: 200,
    intervalSeconds: 30,
    description: 'Faceted catalog search querying PostgreSQL read replica.',
    environment: 'production',
    projectId: 'proj_core_api',
  },
  {
    id: 'ep_users_me',
    url: 'https://api.loadmind.dev/api/v1/users/me',
    path: '/api/v1/users/me',
    service: 'Identity',
    method: 'GET',
    status: 'healthy',
    avgLatencyMs: 31,
    p95LatencyMs: 58,
    p99LatencyMs: 88,
    requestCount: 412880,
    errorRate: 0.11,
    uptimePercent: 99.99,
    lastChecked: '2026-12-25T03:29:58Z',
    monitoringEnabled: true,
    timeoutMs: 2000,
    expectedStatus: 200,
    intervalSeconds: 30,
    description: 'Authenticated profile lookup backed by Redis session cache.',
    environment: 'production',
    projectId: 'proj_core_api',
  },
  {
    id: 'ep_webhooks_stripe',
    url: 'https://api.loadmind.dev/api/v1/webhooks/billing',
    path: '/api/v1/webhooks/billing',
    service: 'Billing',
    method: 'POST',
    status: 'down',
    avgLatencyMs: 892,
    p95LatencyMs: 2150,
    p99LatencyMs: 3010,
    requestCount: 18440,
    errorRate: 7.92,
    uptimePercent: 94.15,
    lastChecked: '2026-12-25T03:29:28Z',
    monitoringEnabled: true,
    timeoutMs: 8000,
    expectedStatus: 200,
    intervalSeconds: 60,
    description: 'Inbound billing webhook processor with signature validation.',
    environment: 'production',
    projectId: 'proj_core_api',
  },
  {
    id: 'ep_orders_update',
    url: 'https://api.loadmind.dev/api/v1/orders/{id}',
    path: '/api/v1/orders/{id}',
    service: 'Orders',
    method: 'PATCH',
    status: 'healthy',
    avgLatencyMs: 96,
    p95LatencyMs: 188,
    p99LatencyMs: 274,
    requestCount: 34210,
    errorRate: 0.49,
    uptimePercent: 99.91,
    lastChecked: '2026-12-25T03:29:47Z',
    monitoringEnabled: true,
    timeoutMs: 3000,
    expectedStatus: 200,
    intervalSeconds: 60,
    description: 'Partial status updates for fulfillment pipeline transitions.',
    environment: 'production',
    projectId: 'proj_core_api',
  },
  {
    id: 'ep_inventory_sync',
    url: 'https://api.loadmind.dev/api/v1/inventory/sync',
    path: '/api/v1/inventory/sync',
    service: 'Inventory',
    method: 'PUT',
    status: 'paused',
    avgLatencyMs: 182,
    p95LatencyMs: 340,
    p99LatencyMs: 495,
    requestCount: 6420,
    errorRate: 0.88,
    uptimePercent: 99.4,
    lastChecked: '2026-12-25T02:14:00Z',
    monitoringEnabled: false,
    timeoutMs: 10000,
    expectedStatus: 200,
    intervalSeconds: 120,
    description: 'Scheduled warehouse inventory batch synchronization.',
    environment: 'production',
    projectId: 'proj_core_api',
  },
  {
    id: 'ep_sessions_revoke',
    url: 'https://api.loadmind.dev/api/v1/sessions/{id}',
    path: '/api/v1/sessions/{id}',
    service: 'Identity',
    method: 'DELETE',
    status: 'healthy',
    avgLatencyMs: 44,
    p95LatencyMs: 82,
    p99LatencyMs: 118,
    requestCount: 9150,
    errorRate: 0.22,
    uptimePercent: 99.97,
    lastChecked: '2026-12-25T03:29:36Z',
    monitoringEnabled: true,
    timeoutMs: 2500,
    expectedStatus: 204,
    intervalSeconds: 60,
    description: 'Revoke active device session keys from Redis.',
    environment: 'production',
    projectId: 'proj_core_api',
  },
  {
    id: 'ep_dev_checkout',
    url: 'https://staging.loadmind.dev/api/v1/orders/checkout',
    path: '/api/v1/orders/checkout',
    service: 'Orders',
    method: 'POST',
    status: 'healthy',
    avgLatencyMs: 162,
    p95LatencyMs: 294,
    p99LatencyMs: 412,
    requestCount: 11240,
    errorRate: 1.04,
    uptimePercent: 99.2,
    lastChecked: '2026-12-25T03:29:15Z',
    monitoringEnabled: true,
    timeoutMs: 5000,
    expectedStatus: 201,
    intervalSeconds: 30,
    description: 'Staging checkout endpoint used for pre-release validation.',
    environment: 'development',
    projectId: 'proj_core_api',
  },
  {
    id: 'ep_billing_invoices',
    url: 'https://billing.loadmind.dev/api/v1/invoices',
    path: '/api/v1/invoices',
    service: 'Billing',
    method: 'GET',
    status: 'healthy',
    avgLatencyMs: 118,
    p95LatencyMs: 230,
    p99LatencyMs: 365,
    requestCount: 62140,
    errorRate: 0.34,
    uptimePercent: 99.92,
    lastChecked: '2026-12-25T03:29:40Z',
    monitoringEnabled: true,
    timeoutMs: 4000,
    expectedStatus: 200,
    intervalSeconds: 30,
    description: 'Paginated invoice ledger query.',
    environment: 'production',
    projectId: 'proj_billing',
  },
  {
    id: 'ep_search_query',
    url: 'https://search.loadmind.dev/api/v1/query',
    path: '/api/v1/query',
    service: 'Search',
    method: 'GET',
    status: 'degraded',
    avgLatencyMs: 224,
    p95LatencyMs: 498,
    p99LatencyMs: 790,
    requestCount: 194500,
    errorRate: 1.48,
    uptimePercent: 99.1,
    lastChecked: '2026-12-25T03:29:45Z',
    monitoringEnabled: true,
    timeoutMs: 3000,
    expectedStatus: 200,
    intervalSeconds: 15,
    description: 'Hybrid keyword and trigram query service.',
    environment: 'production',
    projectId: 'proj_search',
  },
];

export function getDemoEndpointDetail(endpoint: Endpoint): EndpointDetail {
  const rand = createSeededRandom(seedFor(endpoint.id, endpoint.environment, '24h'));
  const latencyHistory: LatencyPoint[] = Array.from({ length: 24 }, (_, i) => {
    const spike = i === 17 ? 1.65 : i === 18 ? 1.3 : 1;
    const avg = Math.max(12, Math.round(endpoint.avgLatencyMs * spike * (0.85 + rand() * 0.3)));
    return {
      time: `${String(i).padStart(2, '0')}:00`,
      avg,
      p50: Math.round(avg * 0.78),
      p95: Math.round(avg * 1.85),
      p99: Math.round(avg * 2.55),
    };
  });

  const baseHourly = Math.max(100, Math.round(endpoint.requestCount / 24));
  const volumeHistory: TrafficPoint[] = Array.from({ length: 24 }, (_, i) => {
    const total = Math.round(baseHourly * (0.7 + Math.sin((i / 24) * Math.PI * 2) * 0.25 + rand() * 0.25));
    const failed = Math.round(total * (endpoint.errorRate / 100) * (i === 17 ? 2.4 : 0.9 + rand() * 0.3));
    return {
      time: `${String(i).padStart(2, '0')}:00`,
      total,
      success: Math.max(0, total - failed),
      failed,
      rps: Math.max(0.2, Math.round((total / 3600) * 10) / 10),
    };
  });

  const count2xx = Math.round(endpoint.requestCount * (1 - endpoint.errorRate / 100));
  const count5xx = Math.round(endpoint.requestCount * (endpoint.errorRate / 100) * 0.58);
  const count4xx = Math.max(0, endpoint.requestCount - count2xx - count5xx);

  return {
    ...endpoint,
    latencyHistory,
    volumeHistory,
    statusDistribution: [
      { code: '2xx', count: count2xx, label: 'Success' },
      { code: '4xx', count: count4xx, label: 'Client Error' },
      { code: '5xx', count: count5xx, label: 'Server Error' },
    ],
    recentFailures:
      endpoint.errorRate > 0.3
        ? [
            {
              id: `fail_${endpoint.id}_1`,
              timestamp: '2026-12-25T03:24:12Z',
              statusCode: 504,
              message: 'Upstream database transaction exceeded timeout budget',
              latencyMs: Math.round(endpoint.timeoutMs * 0.99),
              traceId: `tr_${endpoint.id.slice(3, 8)}_9f2a1c`,
            },
            {
              id: `fail_${endpoint.id}_2`,
              timestamp: '2026-12-25T03:18:45Z',
              statusCode: 503,
              message: 'PostgreSQL connection pool temporarily saturated',
              latencyMs: Math.round(endpoint.p99LatencyMs * 1.12),
              traceId: `tr_${endpoint.id.slice(3, 8)}_7c14e8`,
            },
            {
              id: `fail_${endpoint.id}_3`,
              timestamp: '2026-12-25T02:57:09Z',
              statusCode: 429,
              message: 'Rate limit exceeded for tenant API key',
              latencyMs: 14,
              traceId: `tr_${endpoint.id.slice(3, 8)}_3d99b0`,
            },
          ]
        : [],
    associatedIncidentIds:
      endpoint.id === 'ep_checkout'
        ? ['INC-2048']
        : endpoint.id === 'ep_webhooks_stripe'
          ? ['INC-2051']
          : [],
  };
}

export function getDemoAnalyticsData(
  projectId: string,
  environment: Environment,
  range: TimeRange,
  endpoints: Endpoint[]
): AnalyticsData {
  const trafficSeries = getDemoTrafficSeries(projectId, environment, range);
  const latencySeries = getDemoLatencySeries(projectId, environment, range);
  const errorSeries = getDemoErrorSeries(projectId, environment, range);
  const totalRequests = trafficSeries.reduce((s, p) => s + p.total, 0);
  const successfulRequests = trafficSeries.reduce((s, p) => s + p.success, 0);
  const failedRequests = trafficSeries.reduce((s, p) => s + p.failed, 0);
  const rps = Math.round((trafficSeries.reduce((s, p) => s + p.rps, 0) / trafficSeries.length) * 10) / 10;

  const methods: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
  const scoped = endpoints.filter((e) => e.projectId === projectId);
  const activeList = scoped.length > 0 ? scoped : endpoints;
  const methodCounts = methods.map((method) => {
    const sum = activeList.filter((e) => e.method === method).reduce((s, e) => s + e.requestCount, 0);
    return { method, sum };
  });
  const totalEpCount = Math.max(1, methodCounts.reduce((s, m) => s + m.sum, 0));

  return {
    rps,
    rpm: Math.round(rps * 60),
    totalRequests,
    successfulRequests,
    failedRequests,
    trafficSeries,
    latencySeries,
    errorSeries,
    methodDistribution: methodCounts
      .filter((m) => m.sum > 0)
      .map((m) => ({
        method: m.method,
        count: Math.round((m.sum / totalEpCount) * totalRequests),
        percent: Math.round((m.sum / totalEpCount) * 1000) / 10,
      })),
    statusDistribution: [
      { code: '200 OK', count: Math.round(successfulRequests * 0.84), label: 'Standard OK' },
      { code: '201 Created', count: Math.round(successfulRequests * 0.14), label: 'Created' },
      { code: '204 No Content', count: Math.round(successfulRequests * 0.02), label: 'No Content' },
      { code: '400 / 422', count: Math.round(failedRequests * 0.41), label: 'Validation' },
      { code: '429', count: Math.round(failedRequests * 0.21), label: 'Rate Limited' },
      { code: '5xx', count: Math.round(failedRequests * 0.38), label: 'Server Errors' },
    ],
    topEndpoints: [...activeList]
      .sort((a, b) => b.requestCount - a.requestCount)
      .slice(0, 6)
      .map((e) => ({
        path: e.path,
        method: e.method,
        requests: Math.round(e.requestCount * RANGE_POINTS[range].mult * 0.6),
        avgLatencyMs: e.avgLatencyMs,
        errorRate: e.errorRate,
      })),
  };
}

export function getDemoInfrastructureMetrics(
  projectId: string,
  environment: Environment,
  range: TimeRange
): InfrastructureMetric[] {
  const cfg = RANGE_POINTS[range];
  const rand = createSeededRandom(seedFor(projectId, environment, range) + 91);
  const envMult = environment === 'production' ? 1 : 0.54;

  const makeHistory = (base: number, max: number, jitter: number) =>
    Array.from({ length: cfg.count }, (_, i) => {
      const wave = Math.sin((i / cfg.count) * Math.PI * 2) * jitter * 0.5;
      const val = Math.max(0, Math.min(max, Math.round((base + wave + (rand() - 0.5) * jitter) * 10) / 10));
      return { time: cfg.labelFn(i, cfg.count), value: val };
    });

  return [
    {
      id: 'cpu',
      name: 'CPU Utilization',
      category: 'compute',
      current: Math.round(62 * envMult * 10) / 10,
      max: 100,
      unit: '%',
      warningThreshold: 75,
      criticalThreshold: 90,
      history: makeHistory(62 * envMult, 100, 14),
      description: 'Aggregate FastAPI worker cluster compute utilization.',
    },
    {
      id: 'memory',
      name: 'Memory Utilization',
      category: 'memory',
      current: Math.round(74 * envMult * 10) / 10,
      max: 100,
      unit: '%',
      warningThreshold: 78,
      criticalThreshold: 92,
      history: makeHistory(74 * envMult, 100, 8),
      description: 'Resident set size across containerized API workers.',
    },
    {
      id: 'disk',
      name: 'Disk Usage',
      category: 'storage',
      current: Math.round(48 * envMult * 10) / 10,
      max: 100,
      unit: '%',
      warningThreshold: 80,
      criticalThreshold: 92,
      history: makeHistory(48 * envMult, 100, 3),
      description: 'Primary NVMe volume allocation on PostgreSQL host.',
    },
    {
      id: 'network',
      name: 'Network Throughput',
      category: 'network',
      current: Math.round(412 * envMult),
      max: 1000,
      unit: 'Mbps',
      warningThreshold: 750,
      criticalThreshold: 900,
      history: makeHistory(412 * envMult, 1000, 120),
      description: 'Combined ingress and egress bandwidth across load balancers.',
    },
    {
      id: 'db-connections',
      name: 'Database Connections',
      category: 'database',
      current: Math.round(148 * envMult),
      max: environment === 'production' ? 200 : 100,
      unit: 'conn',
      warningThreshold: environment === 'production' ? 150 : 75,
      criticalThreshold: environment === 'production' ? 185 : 90,
      history: makeHistory(148 * envMult, environment === 'production' ? 200 : 100, 28),
      description: 'Active + idle-in-transaction PostgreSQL pool sessions.',
    },
    {
      id: 'redis-memory',
      name: 'Redis Memory Usage',
      category: 'cache',
      current: Math.round(1290 * envMult),
      max: 2048,
      unit: 'MB',
      warningThreshold: 1536,
      criticalThreshold: 1840,
      history: makeHistory(1290 * envMult, 2048, 110),
      description: 'Allocated keyspace and cache buffers on primary Redis node.',
    },
    {
      id: 'gpu-exporter',
      name: 'GPU Worker Telemetry',
      category: 'compute',
      current: null,
      max: 100,
      unit: '%',
      warningThreshold: 80,
      criticalThreshold: 95,
      unavailableReason: 'Prometheus DCGM exporter not configured on this environment.',
      history: Array.from({ length: cfg.count }, (_, i) => ({
        time: cfg.labelFn(i, cfg.count),
        value: null,
      })),
      description: 'Optional accelerator utilization shown to distinguish unavailable metrics from 0%.',
    },
  ];
}

export const INITIAL_DEMO_ANOMALIES: Anomaly[] = [
  {
    id: 'ANM-4092',
    endpointId: 'ep_checkout',
    endpointPath: '/api/v1/orders/checkout',
    service: 'Orders',
    metric: 'P95 Latency',
    expectedValue: 260,
    observedValue: 612,
    unit: 'ms',
    deviationPercent: 135.4,
    severity: 'critical',
    detectedAt: '2026-12-25T03:18:00Z',
    status: 'open',
    summary: 'Checkout P95 latency rose to more than 2.3x its rolling 7-day baseline.',
    aiExplanation:
      'Simulated demo analysis: latency expansion coincided with elevated PostgreSQL lock waits and connection pool saturation (148/200 active connections) during a batch webhook burst.',
    relatedIncidentId: 'INC-2048',
    relatedLogs: [
      {
        timestamp: '2026-12-25T03:18:11Z',
        level: 'error',
        message: 'psycopg.errors.QueryCanceled: canceling statement due to lock timeout on table "orders"',
      },
      {
        timestamp: '2026-12-25T03:18:24Z',
        level: 'warn',
        message: 'SQLAlchemy QueuePool approaching limit: checked_out=148 overflow=12 size=150',
      },
      {
        timestamp: '2026-12-25T03:19:02Z',
        level: 'info',
        message: 'Autoscaler evaluated worker pool; awaiting sustained CPU > 75% window',
      },
    ],
    investigationSteps: [
      'Inspect pg_stat_activity for long-running transactions touching orders and order_items.',
      'Check whether recent deployment introduced an unindexed foreign-key lookup inside the checkout transaction.',
      'Verify retry backoff configuration on upstream payment webhook clients.',
    ],
    baselineSeries: Array.from({ length: 16 }, (_, i) => ({
      time: `-${(15 - i) * 2}m`,
      baseline: 255 + (i % 3) * 8,
      observed: i >= 9 && i <= 13 ? 490 + (i - 9) * 38 : 262 + (i % 4) * 12,
    })),
    projectId: 'proj_core_api',
    environment: 'production',
  },
  {
    id: 'ANM-4089',
    endpointId: 'ep_webhooks_stripe',
    endpointPath: '/api/v1/webhooks/billing',
    service: 'Billing',
    metric: '5xx Error Rate',
    expectedValue: 0.6,
    observedValue: 7.92,
    unit: '%',
    deviationPercent: 1220,
    severity: 'critical',
    detectedAt: '2026-12-25T03:12:00Z',
    status: 'investigating',
    summary: 'Billing webhook 5xx failure rate surged following upstream timeout retries.',
    aiExplanation:
      'Simulated demo analysis: webhook handlers process invoice reconciliation synchronously inside the request lifecycle. Slow DB commits trigger upstream retries, amplifying queue depth.',
    relatedIncidentId: 'INC-2051',
    relatedLogs: [
      {
        timestamp: '2026-12-25T03:12:04Z',
        level: 'error',
        message: 'HTTP 504 returned on POST /api/v1/webhooks/billing after 7992ms',
      },
      {
        timestamp: '2026-12-25T03:12:19Z',
        level: 'warn',
        message: 'Duplicate webhook delivery detected for event evt_1Qa8xL92k',
      },
    ],
    investigationSteps: [
      'Move heavy invoice PDF generation and ledger reconciliation to an async worker queue.',
      'Confirm idempotency key constraint prevents duplicate processing during retries.',
      'Monitor dead-letter queue depth after replaying failed events.',
    ],
    baselineSeries: Array.from({ length: 16 }, (_, i) => ({
      time: `-${(15 - i) * 2}m`,
      baseline: 0.6,
      observed: i >= 8 ? 3.4 + (i - 8) * 0.65 : 0.7,
    })),
    projectId: 'proj_core_api',
    environment: 'production',
  },
  {
    id: 'ANM-4084',
    endpointId: 'ep_catalog_search',
    endpointPath: '/api/v1/catalog/search',
    service: 'Catalog',
    metric: 'Cache Miss Ratio',
    expectedValue: 18,
    observedValue: 41.5,
    unit: '%',
    deviationPercent: 130.6,
    severity: 'high',
    detectedAt: '2026-12-25T02:45:00Z',
    status: 'open',
    summary: 'Redis cache miss ratio climbed sharply on faceted catalog search queries.',
    aiExplanation:
      'Simulated demo analysis: cache keys include unnormalized query parameter order, splitting identical requests across distinct Redis entries.',
    relatedLogs: [
      {
        timestamp: '2026-12-25T02:45:10Z',
        level: 'warn',
        message: 'Redis eviction counter incremented by 1,240 keys in 60s window',
      },
    ],
    investigationSteps: [
      'Canonicalize query parameters before constructing Redis cache keys.',
      'Review TTL distribution across catalog category shards.',
    ],
    baselineSeries: Array.from({ length: 16 }, (_, i) => ({
      time: `-${(15 - i) * 2}m`,
      baseline: 18,
      observed: i >= 7 ? 36 + (i % 3) * 3 : 19,
    })),
    projectId: 'proj_core_api',
    environment: 'production',
  },
  {
    id: 'ANM-4076',
    endpointId: 'ep_auth_token',
    endpointPath: '/api/v1/auth/token',
    service: 'Identity',
    metric: 'Throughput Spike',
    expectedValue: 112,
    observedValue: 178,
    unit: 'req/s',
    deviationPercent: 58.9,
    severity: 'medium',
    detectedAt: '2026-12-25T01:22:00Z',
    status: 'resolved',
    summary: 'Brief token-refresh burst from mobile client release rollout.',
    aiExplanation:
      'Simulated demo analysis: short-lived spike settled automatically after token jitter rollout stabilized client refresh timing.',
    relatedLogs: [
      {
        timestamp: '2026-12-25T01:22:30Z',
        level: 'info',
        message: 'Rate limiter absorbed burst with 0.3% 429 responses',
      },
    ],
    investigationSteps: [
      'Verify mobile SDK adds randomized jitter prior to token expiry.',
    ],
    baselineSeries: Array.from({ length: 16 }, (_, i) => ({
      time: `-${(15 - i) * 2}m`,
      baseline: 112,
      observed: i >= 5 && i <= 8 ? 168 : 114,
    })),
    projectId: 'proj_core_api',
    environment: 'production',
  },
  {
    id: 'ANM-4071',
    endpointId: 'ep_orders_update',
    endpointPath: '/api/v1/orders/{id}',
    service: 'Orders',
    metric: 'Payload Size',
    expectedValue: 14,
    observedValue: 22.8,
    unit: 'KB',
    deviationPercent: 62.9,
    severity: 'low',
    detectedAt: '2026-12-24T22:10:00Z',
    status: 'resolved',
    summary: 'Average PATCH response payload grew after adding nested audit history.',
    aiExplanation:
      'Simulated demo analysis: returning full historical records on every PATCH inflates serialization cost without affecting status error rates.',
    relatedLogs: [
      {
        timestamp: '2026-12-24T22:10:15Z',
        level: 'info',
        message: 'Mean JSON response size shifted from 14.0KB to 22.8KB',
      },
    ],
    investigationSteps: [
      'Paginate audit entries or require explicit ?include=audit query flag.',
    ],
    baselineSeries: Array.from({ length: 16 }, (_, i) => ({
      time: `-${(15 - i) * 2}m`,
      baseline: 14,
      observed: i >= 6 ? 22.8 : 14.2,
    })),
    projectId: 'proj_core_api',
    environment: 'production',
  },
];

export const INITIAL_DEMO_RECOMMENDATIONS: Recommendation[] = [
  {
    id: 'REC-301',
    title: 'Introduce canonical Redis cache keys for catalog search',
    endpointId: 'ep_catalog_search',
    affectedEndpoint: 'GET /api/v1/catalog/search',
    service: 'Catalog',
    category: 'Caching',
    problemDescription:
      'Identical search requests with differently ordered query parameters miss the Redis cache and hit PostgreSQL read replicas directly.',
    evidence: [
      'Observed cache miss ratio climbed from 18% baseline to 41.5% (ANM-4084).',
      'Redis evictions rose by 1,240 keys within a single 60-second window.',
    ],
    suggestedOptimization:
      'Sort and normalize allowed query parameters before hashing the Redis cache key, and configure explicit TTLs per facet group.',
    expectedBenefit: null,
    benefitNote: 'Not yet benchmarked — measure cache hit ratio and replica CPU after staging rollout.',
    difficulty: 'low',
    priority: 'high',
    status: 'open',
    createdAt: '2026-12-25T02:55:00Z',
    updatedAt: '2026-12-25T02:55:00Z',
    projectId: 'proj_core_api',
  },
  {
    id: 'REC-302',
    title: 'Decouple billing webhook processing into async background queue',
    endpointId: 'ep_webhooks_stripe',
    affectedEndpoint: 'POST /api/v1/webhooks/billing',
    service: 'Billing',
    category: 'API Payload',
    problemDescription:
      'Synchronous invoice reconciliation inside the webhook handler pushes response times toward the 8s timeout, causing upstream retries.',
    evidence: [
      'P95 latency reached 2,150ms with a 7.92% 5xx error rate (INC-2051).',
      'Duplicate delivery logs appeared following 504 gateway timeouts.',
    ],
    suggestedOptimization:
      'Validate the webhook signature synchronously, enqueue the event ID onto a durable queue, and return HTTP 202 immediately.',
    expectedBenefit: null,
    benefitNote: 'Expected to reduce timeout retries; validate exact latency delta via load testing.',
    difficulty: 'medium',
    priority: 'critical',
    status: 'in_progress',
    createdAt: '2026-12-25T03:15:00Z',
    updatedAt: '2026-12-25T03:20:00Z',
    projectId: 'proj_core_api',
  },
  {
    id: 'REC-303',
    title: 'Review PostgreSQL connection pool sizing and idle timeouts',
    endpointId: 'ep_checkout',
    affectedEndpoint: 'POST /api/v1/orders/checkout',
    service: 'Orders',
    category: 'Connection Pool',
    problemDescription:
      'Peak traffic bursts push SQLAlchemy checked-out connections to 74% of max capacity while slow transactions hold locks.',
    evidence: [
      'Active sessions reached 148 / 200 during ANM-4092.',
      'QueuePool warnings logged overflow=12 immediately before timeout spikes.',
    ],
    suggestedOptimization:
      'Audit transaction boundaries to keep external HTTP calls outside DB transactions, and deploy PgBouncer transaction pooling.',
    expectedBenefit: null,
    benefitNote: 'Unmeasured — confirm pool saturation headroom under 2x synthetic traffic.',
    difficulty: 'medium',
    priority: 'critical',
    status: 'open',
    createdAt: '2026-12-25T03:20:00Z',
    updatedAt: '2026-12-25T03:20:00Z',
    projectId: 'proj_core_api',
  },
  {
    id: 'REC-304',
    title: 'Add composite index for checkout order-item reconciliation',
    endpointId: 'ep_checkout',
    affectedEndpoint: 'POST /api/v1/orders/checkout',
    service: 'Orders',
    category: 'Indexing',
    problemDescription:
      'Sequential scan patterns appear when checking pending order items by tenant_id and status during checkout.',
    evidence: [
      'Lock timeout error recorded on table "orders" (ANM-4092).',
      'P99 latency rose to 940ms during concurrent checkout spikes.',
    ],
    suggestedOptimization:
      'Run EXPLAIN (ANALYZE, BUFFERS) on staging and evaluate a partial composite index on (tenant_id, status) WHERE status = \'pending\'.',
    expectedBenefit: null,
    benefitNote: 'Requires EXPLAIN verification against production-shaped dataset before migration.',
    difficulty: 'low',
    priority: 'high',
    status: 'reviewed',
    createdAt: '2026-12-24T20:10:00Z',
    updatedAt: '2026-12-25T01:40:00Z',
    projectId: 'proj_core_api',
  },
  {
    id: 'REC-305',
    title: 'Trim nested audit history from default PATCH order responses',
    endpointId: 'ep_orders_update',
    affectedEndpoint: 'PATCH /api/v1/orders/{id}',
    service: 'Orders',
    category: 'API Payload',
    problemDescription:
      'Default PATCH responses serialize complete audit arrays even when callers only require the updated order status.',
    evidence: [
      'Average response payload rose from 14.0 KB to 22.8 KB (ANM-4071).',
    ],
    suggestedOptimization:
      'Return compact summary fields by default and gate full audit arrays behind ?include=audit.',
    expectedBenefit: null,
    benefitNote: 'Payload reduction depends on average audit record depth per order.',
    difficulty: 'low',
    priority: 'medium',
    status: 'open',
    createdAt: '2026-12-24T22:30:00Z',
    updatedAt: '2026-12-24T22:30:00Z',
    projectId: 'proj_core_api',
  },
];

export const INITIAL_DEMO_INCIDENTS: Incident[] = [
  {
    id: 'INC-2051',
    title: 'Billing webhook timeouts and elevated 5xx responses',
    severity: 'critical',
    affectedService: 'Billing',
    affectedEndpoint: 'POST /api/v1/webhooks/billing',
    startedAt: '2026-12-25T03:12:00Z',
    durationMinutes: 18,
    status: 'investigating',
    summary:
      'Inbound billing webhooks are exceeding the 8-second gateway timeout, resulting in retry amplification and 7.92% failed requests.',
    aiInvestigationSummary:
      'Simulated demo summary: webhook execution currently awaits synchronous ledger reconciliation commits. Isolating reconciliation into a background worker is the primary remediation candidate.',
    relatedAnomalyIds: ['ANM-4089'],
    metricsSnapshot: [
      { label: '5xx Error Rate', before: '0.60%', during: '7.92%' },
      { label: 'P95 Latency', before: '410 ms', during: '2,150 ms' },
      { label: 'Active DB Connections', before: '82 / 200', during: '148 / 200' },
    ],
    timeline: [
      {
        id: 'tl_1',
        timestamp: '2026-12-25T03:12:00Z',
        actor: 'LoadMind Monitor',
        type: 'detected',
        content: '5xx error threshold breached (> 2.5% sustained for 3m).',
      },
      {
        id: 'tl_2',
        timestamp: '2026-12-25T03:14:20Z',
        actor: 'LoadMind Monitor',
        type: 'alert',
        content: 'Pager alert routed to backend-oncall rotation.',
      },
      {
        id: 'tl_3',
        timestamp: '2026-12-25T03:16:05Z',
        actor: 'Alex Rivera',
        type: 'status',
        content: 'Status changed from Open to Investigating.',
      },
      {
        id: 'tl_4',
        timestamp: '2026-12-25T03:21:40Z',
        actor: 'Alex Rivera',
        type: 'note',
        content: 'Confirmed webhook retries stacking on invoice ledger table lock.',
      },
    ],
    projectId: 'proj_core_api',
    environment: 'production',
  },
  {
    id: 'INC-2048',
    title: 'Checkout P95 latency regression during burst traffic',
    severity: 'high',
    affectedService: 'Orders',
    affectedEndpoint: 'POST /api/v1/orders/checkout',
    startedAt: '2026-12-25T03:18:00Z',
    durationMinutes: 12,
    status: 'open',
    summary:
      'P95 latency rose from 260ms baseline to 612ms alongside SQLAlchemy QueuePool overflow warnings.',
    aiInvestigationSummary:
      'Simulated demo summary: contention on the orders table and synchronous DB pool usage correlate directly with the 03:18 UTC spike window.',
    relatedAnomalyIds: ['ANM-4092'],
    metricsSnapshot: [
      { label: 'Avg Latency', before: '112 ms', during: '284 ms' },
      { label: 'P95 Latency', before: '260 ms', during: '612 ms' },
      { label: 'Error Rate', before: '0.45%', during: '3.18%' },
    ],
    timeline: [
      {
        id: 'tl_5',
        timestamp: '2026-12-25T03:18:00Z',
        actor: 'LoadMind Monitor',
        type: 'detected',
        content: 'Anomaly ANM-4092 triggered P95 latency incident.',
      },
    ],
    projectId: 'proj_core_api',
    environment: 'production',
  },
  {
    id: 'INC-2044',
    title: 'Identity token refresh burst from mobile client rollout',
    severity: 'medium',
    affectedService: 'Identity',
    affectedEndpoint: 'POST /api/v1/auth/token',
    startedAt: '2026-12-25T01:22:00Z',
    resolvedAt: '2026-12-25T01:41:00Z',
    durationMinutes: 19,
    status: 'resolved',
    summary:
      'Elevated token refresh throughput briefly raised CPU usage across auth workers before stabilizing.',
    aiInvestigationSummary:
      'Simulated demo summary: synchronized client token expiry caused a transient burst; zero sustained errors after jitter rollout.',
    resolutionNotes: 'Enabled progressive rollout jitter flag on mobile API gateway config.',
    relatedAnomalyIds: ['ANM-4076'],
    metricsSnapshot: [
      { label: 'Throughput', before: '112 req/s', during: '178 req/s' },
      { label: '429 Responses', before: '0.02%', during: '0.30%' },
    ],
    timeline: [
      {
        id: 'tl_6',
        timestamp: '2026-12-25T01:22:00Z',
        actor: 'LoadMind Monitor',
        type: 'detected',
        content: 'Throughput anomaly ANM-4076 opened.',
      },
      {
        id: 'tl_7',
        timestamp: '2026-12-25T01:41:00Z',
        actor: 'Alex Rivera',
        type: 'resolved',
        content: 'Resolved after traffic normalized beneath 120 req/s.',
      },
    ],
    projectId: 'proj_core_api',
    environment: 'production',
  },
];

export const INITIAL_DEMO_LOAD_TESTS: LoadTestRun[] = [
  {
    id: 'LT-904',
    name: 'Checkout Baseline (Pre-Pool Tuning)',
    targetUrl: 'https://staging.loadmind.dev/api/v1/orders/checkout',
    method: 'POST',
    virtualUsers: 80,
    durationSeconds: 60,
    timeoutMs: 5000,
    status: 'completed',
    startedAt: '2026-12-24T19:10:00Z',
    completedAt: '2026-12-24T19:11:00Z',
    totalRequests: 14820,
    successfulRequests: 14412,
    failedRequests: 408,
    avgLatencyMs: 248,
    p50LatencyMs: 196,
    p95LatencyMs: 540,
    p99LatencyMs: 812,
    rps: 247,
    progressPercent: 100,
    environment: 'development',
    projectId: 'proj_core_api',
    series: Array.from({ length: 12 }, (_, i) => ({
      sec: (i + 1) * 5,
      rps: Math.round(180 + Math.sin(i / 3) * 75),
      avgMs: Math.round(190 + i * 9),
      p95Ms: Math.round(410 + i * 24),
      errors: i > 6 ? 48 : 12,
    })),
  },
  {
    id: 'LT-905',
    name: 'Checkout Post-Index Verification',
    targetUrl: 'https://staging.loadmind.dev/api/v1/orders/checkout',
    method: 'POST',
    virtualUsers: 80,
    durationSeconds: 60,
    timeoutMs: 5000,
    status: 'completed',
    startedAt: '2026-12-25T02:05:00Z',
    completedAt: '2026-12-25T02:06:00Z',
    totalRequests: 18640,
    successfulRequests: 18524,
    failedRequests: 116,
    avgLatencyMs: 162,
    p50LatencyMs: 128,
    p95LatencyMs: 318,
    p99LatencyMs: 486,
    rps: 310.7,
    progressPercent: 100,
    environment: 'development',
    projectId: 'proj_core_api',
    series: Array.from({ length: 12 }, (_, i) => ({
      sec: (i + 1) * 5,
      rps: Math.round(255 + Math.sin(i / 2.5) * 62),
      avgMs: Math.round(145 + i * 3),
      p95Ms: Math.round(278 + i * 7),
      errors: i > 8 ? 18 : 6,
    })),
  },
];

export const INITIAL_DEMO_API_KEYS: ApiKeyRecord[] = [
  {
    id: 'key_01',
    name: 'Production FastAPI Collector',
    prefix: 'lm_live_••••9a4c',
    scope: 'ingest:metrics, read:endpoints',
    createdAt: '2026-10-12',
    lastUsedAt: '2m ago',
    status: 'active',
  },
  {
    id: 'key_02',
    name: 'CI Load Test Trigger',
    prefix: 'lm_ci_••••2f18',
    scope: 'run:load-tests',
    createdAt: '2026-11-28',
    lastUsedAt: '6h ago',
    status: 'active',
  },
  {
    id: 'key_03',
    name: 'Legacy Staging Agent',
    prefix: 'lm_stg_••••7b02',
    scope: 'ingest:metrics',
    createdAt: '2026-08-04',
    lastUsedAt: '19d ago',
    status: 'revoked',
  },
];

export const INITIAL_ALERT_THRESHOLDS: AlertThreshold[] = [
  { id: 'thr_lat', metric: 'P95 API Latency', warning: 350, critical: 600, unit: 'ms', enabled: true },
  { id: 'thr_err', metric: '5xx Error Rate', warning: 1.5, critical: 3.0, unit: '%', enabled: true },
  { id: 'thr_cpu', metric: 'CPU Utilization', warning: 75, critical: 90, unit: '%', enabled: true },
  { id: 'thr_mem', metric: 'Memory Utilization', warning: 78, critical: 92, unit: '%', enabled: true },
  { id: 'thr_db', metric: 'DB Pool Saturation', warning: 75, critical: 90, unit: '%', enabled: true },
];

export const INITIAL_DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'ntf_1',
    title: 'Critical incident INC-2051 investigating',
    detail: 'POST /api/v1/webhooks/billing error rate at 7.92%',
    timestamp: '11m ago',
    severity: 'critical',
    read: false,
    href: '/incidents/INC-2051',
  },
  {
    id: 'ntf_2',
    title: 'New anomaly ANM-4092 detected',
    detail: 'Checkout P95 latency rose 135.4% above baseline',
    timestamp: '17m ago',
    severity: 'high',
    read: false,
    href: '/anomalies/ANM-4092',
  },
  {
    id: 'ntf_3',
    title: 'Load test LT-905 completed',
    detail: 'Checkout Post-Index Verification averaged 162 ms',
    timestamp: '1h ago',
    severity: 'info',
    read: true,
    href: '/load-testing',
  },
];

export function createEndpointFromInput(
  input: {
    url: string;
    service: string;
    method: HttpMethod;
    timeoutMs: number;
    expectedStatus: number;
    intervalSeconds: number;
    description?: string;
    monitoringEnabled: boolean;
  },
  projectId: string,
  environment: Environment
): Endpoint {
  return {
    id: `ep_${Date.now().toString(36)}`,
    url: input.url,
    path: extractPathFromUrl(input.url),
    service: input.service,
    method: input.method,
    status: input.monitoringEnabled ? 'healthy' : 'paused',
    avgLatencyMs: 0,
    p95LatencyMs: 0,
    p99LatencyMs: 0,
    requestCount: 0,
    errorRate: 0,
    uptimePercent: 100,
    lastChecked: new Date().toISOString(),
    monitoringEnabled: input.monitoringEnabled,
    timeoutMs: input.timeoutMs,
    expectedStatus: input.expectedStatus,
    intervalSeconds: input.intervalSeconds,
    description: input.description,
    environment,
    projectId,
  };
}
