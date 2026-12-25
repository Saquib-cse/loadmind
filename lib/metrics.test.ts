import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyUtilizationState,
  computeErrorRate,
  computePercentChange,
  computePercentile,
  filterAndSortEndpoints,
  formatDurationMinutes,
  formatMetricValue,
  summarizeAnomalies,
} from './metrics';
import type { Anomaly, Endpoint } from '@/types/loadmind';

test('computePercentile calculates P50, P95, and P99 accurately', () => {
  const sample = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  assert.equal(computePercentile(sample, 50), 55);
  assert.equal(computePercentile(sample, 95), 95.5);
  assert.equal(computePercentile(sample, 99), 99.1);
  assert.equal(computePercentile([], 95), 0);
  assert.equal(computePercentile([42], 99), 42);
});

test('computePercentChange handles positive, negative, and zero baselines', () => {
  assert.equal(computePercentChange(120, 100), 20);
  assert.equal(computePercentChange(75, 100), -25);
  assert.equal(computePercentChange(0, 0), 0);
  assert.equal(computePercentChange(50, 0), 100);
});

test('computeErrorRate clamps safely and formats to 2 decimals', () => {
  assert.equal(computeErrorRate(15, 1000), 1.5);
  assert.equal(computeErrorRate(0, 500), 0);
  assert.equal(computeErrorRate(10, 0), 0);
  assert.equal(computeErrorRate(600, 500), 100);
});

test('formatMetricValue clearly separates unavailable from zero usage', () => {
  assert.equal(formatMetricValue(null, '%'), 'Unavailable');
  assert.equal(formatMetricValue(undefined, 'ms'), 'Unavailable');
  assert.equal(formatMetricValue(0, '%'), '0%');
  assert.equal(formatMetricValue(42.5, 'ms', 1), '42.5ms');
});

test('formatDurationMinutes formats minutes and hours cleanly', () => {
  assert.equal(formatDurationMinutes(0.4), '< 1m');
  assert.equal(formatDurationMinutes(24), '24m');
  assert.equal(formatDurationMinutes(60), '1h');
  assert.equal(formatDurationMinutes(142), '2h 22m');
});

test('classifyUtilizationState respects unavailable, nominal, warning, and critical', () => {
  assert.equal(classifyUtilizationState(null, 75, 90), 'unavailable');
  assert.equal(classifyUtilizationState(0, 75, 90), 'nominal');
  assert.equal(classifyUtilizationState(78, 75, 90), 'warning');
  assert.equal(classifyUtilizationState(93, 75, 90), 'critical');
});

test('filterAndSortEndpoints filters by method/status/query and sorts numerically', () => {
  const endpoints: Endpoint[] = [
    {
      id: '1',
      url: 'https://api.example.com/v1/orders',
      path: '/v1/orders',
      service: 'Orders',
      method: 'POST',
      status: 'degraded',
      avgLatencyMs: 240,
      p95LatencyMs: 420,
      p99LatencyMs: 680,
      requestCount: 12000,
      errorRate: 2.1,
      uptimePercent: 99.1,
      lastChecked: '2026-12-25T03:29:00Z',
      monitoringEnabled: true,
      timeoutMs: 5000,
      expectedStatus: 201,
      intervalSeconds: 30,
      environment: 'production',
      projectId: 'p1',
    },
    {
      id: '2',
      url: 'https://api.example.com/v1/users',
      path: '/v1/users',
      service: 'Identity',
      method: 'GET',
      status: 'healthy',
      avgLatencyMs: 42,
      p95LatencyMs: 80,
      p99LatencyMs: 120,
      requestCount: 84000,
      errorRate: 0.1,
      uptimePercent: 99.99,
      lastChecked: '2026-12-25T03:29:00Z',
      monitoringEnabled: true,
      timeoutMs: 3000,
      expectedStatus: 200,
      intervalSeconds: 30,
      environment: 'production',
      projectId: 'p1',
    },
  ];

  assert.equal(filterAndSortEndpoints(endpoints, { method: 'POST' }).length, 1);
  assert.equal(filterAndSortEndpoints(endpoints, { status: 'healthy' })[0].id, '2');
  assert.equal(filterAndSortEndpoints(endpoints, { search: 'orders' })[0].id, '1');
  assert.equal(
    filterAndSortEndpoints(endpoints, { sortKey: 'avgLatencyMs', sortDir: 'desc' })[0].id,
    '1'
  );
});

test('summarizeAnomalies aggregates totals and severities', () => {
  const anomalies = [
    { severity: 'critical', status: 'open' },
    { severity: 'high', status: 'investigating' },
    { severity: 'medium', status: 'resolved' },
  ] as Anomaly[];
  assert.deepEqual(summarizeAnomalies(anomalies), {
    total: 3,
    critical: 1,
    high: 1,
    resolved: 1,
    open: 2,
  });
});
