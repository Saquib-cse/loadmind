import type {
  Anomaly,
  Endpoint,
  HealthStatus,
  HttpMethod,
  SeverityLevel,
} from '@/types/loadmind';

/**
 * Compute percentile value from a numeric sample using linear interpolation.
 */
export function computePercentile(samples: number[], percentile: number): number {
  if (samples.length === 0) return 0;
  const clamped = Math.max(0, Math.min(100, percentile));
  const sorted = [...samples].sort((a, b) => a - b);
  if (sorted.length === 1) return Math.round(sorted[0] * 100) / 100;
  const idx = (clamped / 100) * (sorted.length - 1);
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  const weight = idx - lower;
  const value = sorted[lower] * (1 - weight) + sorted[upper] * weight;
  return Math.round(value * 100) / 100;
}

/**
 * Compute relative percentage change between current and previous values.
 */
export function computePercentChange(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}

/**
 * Compute percentage error rate (0 - 100) rounded to 2 decimals.
 */
export function computeErrorRate(failed: number, total: number): number {
  if (total <= 0) return 0;
  const safeFailed = Math.max(0, Math.min(failed, total));
  return Math.round((safeFailed / total) * 10000) / 100;
}

/**
 * Format a metric value distinguishing unavailable (null/undefined) from zero.
 */
export function formatMetricValue(
  value: number | null | undefined,
  unit = '',
  decimals = 0
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Unavailable';
  }
  const formatted = value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return unit ? `${formatted}${unit}` : formatted;
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString('en-US');
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes < 1) return '< 1m';
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

export function formatRelativeTime(isoString: string, nowMs = Date.parse('2026-12-25T03:30:00Z')): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return isoString;
  const diffSec = Math.max(0, Math.round((nowMs - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

export function extractPathFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.pathname || '/';
  } catch {
    return url.startsWith('/') ? url : `/${url}`;
  }
}

export type SortDirection = 'asc' | 'desc';
export type EndpointSortKey = 'url' | 'method' | 'status' | 'avgLatencyMs' | 'requestCount' | 'errorRate';

export function filterAndSortEndpoints(
  endpoints: Endpoint[],
  options: {
    search?: string;
    method?: HttpMethod | 'ALL';
    status?: HealthStatus | 'ALL';
    sortKey?: EndpointSortKey;
    sortDir?: SortDirection;
  }
): Endpoint[] {
  const query = (options.search || '').trim().toLowerCase();
  const methodFilter = options.method || 'ALL';
  const statusFilter = options.status || 'ALL';
  const sortKey = options.sortKey || 'requestCount';
  const sortDir = options.sortDir || 'desc';

  const filtered = endpoints.filter((ep) => {
    if (methodFilter !== 'ALL' && ep.method !== methodFilter) return false;
    if (statusFilter !== 'ALL' && ep.status !== statusFilter) return false;
    if (query) {
      const hay = `${ep.url} ${ep.path} ${ep.service} ${ep.method}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const multiplier = sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    const av = a[sortKey];
    const bv = b[sortKey];
    if (typeof av === 'number' && typeof bv === 'number') {
      return (av - bv) * multiplier;
    }
    return String(av).localeCompare(String(bv)) * multiplier;
  });
}

export function summarizeAnomalies(anomalies: Anomaly[]): {
  total: number;
  critical: number;
  high: number;
  resolved: number;
  open: number;
} {
  return anomalies.reduce(
    (acc, item) => {
      acc.total += 1;
      if (item.severity === 'critical') acc.critical += 1;
      if (item.severity === 'high') acc.high += 1;
      if (item.status === 'resolved') acc.resolved += 1;
      else acc.open += 1;
      return acc;
    },
    { total: 0, critical: 0, high: 0, resolved: 0, open: 0 }
  );
}

export function classifyUtilizationState(
  current: number | null,
  warningThreshold: number,
  criticalThreshold: number
): 'unavailable' | 'nominal' | 'warning' | 'critical' {
  if (current === null || Number.isNaN(current)) return 'unavailable';
  if (current >= criticalThreshold) return 'critical';
  if (current >= warningThreshold) return 'warning';
  return 'nominal';
}

export const SEVERITY_ORDER: Record<SeverityLevel, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/**
 * Deterministic pseudo-random generator for reproducible synthetic time-series.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}
