'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useLoadMind } from '@/context/LoadMindContext';
import {
  fetchDashboardPerformance,
  fetchDashboardSummary,
  fetchDashboardTraffic,
} from '@/services/api/dashboard';
import { normalizeApiError } from '@/services/api/client';
import {
  getDemoDashboardSummary,
  getDemoLatencySeries,
  getDemoTrafficSeries,
} from '@/services/demo/demoData';
import {
  classifyUtilizationState,
  formatCompactNumber,
  formatDurationMinutes,
  formatMetricValue,
  formatRelativeTime,
} from '@/lib/metrics';
import { MetricCard } from '@/components/ui/MetricCard';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import {
  LiveErrorState,
  MethodLabel,
  PageHeader,
  SeverityLabel,
  SkeletonCard,
  StatusLabel,
  TimeRangeControl,
} from '@/components/ui/Primitives';

export function DashboardView() {
  const {
    dataMode,
    setDataMode,
    environment,
    selectedProjectId,
    timeRange,
    setTimeRange,
    endpoints,
    incidents,
  } = useLoadMind();

  const [refreshTick, setRefreshTick] = useState(0);

  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', dataMode, selectedProjectId, environment, timeRange, refreshTick],
    enabled: dataMode === 'live',
    queryFn: () =>
      fetchDashboardSummary({ projectId: selectedProjectId, environment, range: timeRange }),
  });

  const trafficQuery = useQuery({
    queryKey: ['dashboard-traffic', dataMode, selectedProjectId, environment, timeRange, refreshTick],
    enabled: dataMode === 'live',
    queryFn: () =>
      fetchDashboardTraffic({ projectId: selectedProjectId, environment, range: timeRange }),
  });

  const perfQuery = useQuery({
    queryKey: ['dashboard-perf', dataMode, selectedProjectId, environment, timeRange, refreshTick],
    enabled: dataMode === 'live',
    queryFn: () =>
      fetchDashboardPerformance({ projectId: selectedProjectId, environment, range: timeRange }),
  });

  const demoSummary = useMemo(
    () => getDemoDashboardSummary(selectedProjectId, environment, timeRange),
    [selectedProjectId, environment, timeRange]
  );
  const demoTraffic = useMemo(
    () => getDemoTrafficSeries(selectedProjectId, environment, timeRange),
    [selectedProjectId, environment, timeRange]
  );
  const demoLatency = useMemo(
    () => getDemoLatencySeries(selectedProjectId, environment, timeRange),
    [selectedProjectId, environment, timeRange]
  );

  const summary = dataMode === 'demo' ? demoSummary : summaryQuery.data;
  const traffic = dataMode === 'demo' ? demoTraffic : trafficQuery.data || [];
  const latency = dataMode === 'demo' ? demoLatency : perfQuery.data || [];

  const isLoading =
    dataMode === 'live' &&
    (summaryQuery.isLoading || trafficQuery.isLoading || perfQuery.isLoading);

  const liveError =
    dataMode === 'live' && (summaryQuery.error || trafficQuery.error || perfQuery.error)
      ? normalizeApiError(summaryQuery.error || trafficQuery.error || perfQuery.error)
      : null;

  const projectEndpoints = useMemo(() => {
    const filtered = endpoints.filter(
      (e) => e.projectId === selectedProjectId && e.environment === environment
    );
    const list = filtered.length > 0 ? filtered : endpoints.filter((e) => e.projectId === selectedProjectId);
    return (list.length > 0 ? list : endpoints).slice(0, 6);
  }, [endpoints, selectedProjectId, environment]);

  const recentIncidents = useMemo(() => incidents.slice(0, 4), [incidents]);

  const infraRows = useMemo(() => {
    if (!summary) return [];
    const snap = summary.infrastructureSnapshot;
    const connPct =
      snap.activeConnections !== null
        ? Math.round((snap.activeConnections / Math.max(1, snap.maxConnections)) * 100)
        : null;
    const redisPct =
      snap.redisMemoryMb !== null
        ? Math.round((snap.redisMemoryMb / Math.max(1, snap.redisMaxMb)) * 100)
        : null;
    return [
      {
        label: 'CPU Utilization',
        valueText: formatMetricValue(snap.cpuPercent, '%'),
        percent: snap.cpuPercent,
        state: classifyUtilizationState(snap.cpuPercent, 75, 90),
      },
      {
        label: 'Memory Usage',
        valueText: formatMetricValue(snap.memoryPercent, '%'),
        percent: snap.memoryPercent,
        state: classifyUtilizationState(snap.memoryPercent, 78, 92),
      },
      {
        label: 'Active DB Connections',
        valueText:
          snap.activeConnections !== null
            ? `${snap.activeConnections} / ${snap.maxConnections}`
            : 'Unavailable',
        percent: connPct,
        state: classifyUtilizationState(connPct, 75, 90),
      },
      {
        label: 'Redis Memory',
        valueText:
          snap.redisMemoryMb !== null
            ? `${snap.redisMemoryMb} / ${snap.redisMaxMb} MB`
            : 'Unavailable',
        percent: redisPct,
        state: classifyUtilizationState(redisPct, 75, 90),
      },
    ];
  }, [summary]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Good morning, Developer"
        subtitle="Here's what's happening with your backend today."
        actions={
          <>
            <TimeRangeControl value={timeRange} onChange={setTimeRange} />
            <button
              type="button"
              onClick={() => setRefreshTick((v) => v + 1)}
              aria-label="Refresh dashboard metrics"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-border-subtle bg-surface-elevated text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </>
        }
      />

      {liveError ? (
        <LiveErrorState
          message={liveError.message}
          detail={liveError.detail}
          onRetry={() => {
            summaryQuery.refetch();
            trafficQuery.refetch();
            perfQuery.refetch();
          }}
          onSwitchDemo={() => setDataMode('demo')}
        />
      ) : (
        <>
          {/* 5 Top Metric Cards */}
          <section aria-label="Key metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {isLoading || !summary
              ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
              : summary.metrics.map((m) => <MetricCard key={m.id} data={m} />)}
          </section>

          {/* Main Charts Row */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* A. API Traffic Chart */}
            <div className="rounded-lg border border-border-subtle bg-surface p-5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">API Traffic</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Total, successful, and failed requests over {timeRange}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-text-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-[#3B82F6]" />
                    Successful
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-[#EF4444]" />
                    Failed
                  </span>
                </div>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={traffic} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dash-success-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.01} />
                      </linearGradient>
                      <linearGradient id="dash-fail-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#EF4444" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#EF4444" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={24}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatCompactNumber(Number(v))}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="success"
                      name="Successful"
                      stroke="#3B82F6"
                      strokeWidth={1.8}
                      fill="url(#dash-success-grad)"
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="failed"
                      name="Failed"
                      stroke="#EF4444"
                      strokeWidth={1.6}
                      fill="url(#dash-fail-grad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* B. Response Time Chart */}
            <div className="rounded-lg border border-border-subtle bg-surface p-5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">Response Time Percentiles</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Average, P50, P95, and P99 latency in milliseconds
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-text-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-[#10B981]" />
                    P50
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-[#3B82F6]" />
                    Avg
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-[#7C3AED]" />
                    P95
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-[#F59E0B]" />
                    P99
                  </span>
                </div>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={latency} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={24}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}ms`}
                    />
                    <Tooltip content={<ChartTooltip unit=" ms" />} />
                    <Line type="monotone" dataKey="p50" name="P50" stroke="#10B981" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="avg" name="Avg" stroke="#3B82F6" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="p95" name="P95" stroke="#7C3AED" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="p99" name="P99" stroke="#F59E0B" strokeWidth={1.5} strokeDasharray="4 3" dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Infrastructure Snapshot + AI Performance Summary */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* C. Infrastructure Overview */}
            <div className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">Infrastructure Overview</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Compute, memory, and connection capacity
                  </p>
                </div>
                <Link
                  href="/infrastructure"
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline whitespace-nowrap"
                >
                  Inspect
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="space-y-4">
                {infraRows.map((row) => {
                  const barColor =
                    row.state === 'critical'
                      ? 'bg-red-500'
                      : row.state === 'warning'
                        ? 'bg-amber-500'
                        : row.state === 'unavailable'
                          ? 'bg-border-strong'
                          : 'bg-accent';
                  return (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-text-secondary">{row.label}</span>
                        <span className="font-mono tabular-nums font-medium text-text-primary">
                          {row.valueText}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${row.percent !== null ? Math.min(100, row.percent) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* F. AI Performance Summary */}
            <div className="lg:col-span-7 rounded-lg border border-border-subtle bg-surface p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">AI Performance Summary</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    {summary?.aiSummary.isSimulated
                      ? 'Simulated demo briefing · connect FastAPI /api/assistant/chat for live analysis'
                      : 'Generated from active backend telemetry'}
                  </p>
                </div>
                <Link
                  href="/assistant"
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline whitespace-nowrap"
                >
                  Open Assistant
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {summary && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-text-primary">Observations</h3>
                    <ul className="space-y-1.5 text-xs text-text-secondary leading-relaxed">
                      {summary.aiSummary.observations.map((item, idx) => (
                        <li key={idx} className="pb-1.5 border-b border-border-subtle last:border-b-0">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-amber-500">Detected Issues</h3>
                    <ul className="space-y-1.5 text-xs text-text-secondary leading-relaxed">
                      {summary.aiSummary.issues.map((item, idx) => (
                        <li key={idx} className="pb-1.5 border-b border-border-subtle last:border-b-0">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-accent">Recommended Actions</h3>
                    <ul className="space-y-1.5 text-xs text-text-secondary leading-relaxed">
                      {summary.aiSummary.recommendedActions.map((item, idx) => (
                        <li key={idx} className="pb-1.5 border-b border-border-subtle last:border-b-0">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Endpoint Performance Table + Recent Incidents */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* D. Endpoint Performance Table */}
            <div className="xl:col-span-8 rounded-lg border border-border-subtle bg-surface overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border-subtle">
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">Endpoint Performance</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Highest-volume routes in {environment}
                  </p>
                </div>
                <Link
                  href="/monitoring"
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline whitespace-nowrap"
                >
                  View all
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border-subtle text-[11px] font-medium text-text-muted">
                      <th className="px-5 py-2.5">Endpoint</th>
                      <th className="px-4 py-2.5">Method</th>
                      <th className="px-4 py-2.5 text-right">Requests</th>
                      <th className="px-4 py-2.5 text-right">Avg Latency</th>
                      <th className="px-4 py-2.5 text-right">Error Rate</th>
                      <th className="px-5 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle text-xs">
                    {projectEndpoints.map((ep) => (
                      <tr key={ep.id} className="hover:bg-surface-hover transition-colors">
                        <td className="px-5 py-3">
                          <Link
                            href={`/monitoring/${ep.id}`}
                            className="font-mono text-text-primary hover:text-accent transition-colors block truncate max-w-[260px]"
                          >
                            {ep.path}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <MethodLabel method={ep.method} />
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-text-secondary">
                          {formatCompactNumber(ep.requestCount)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-text-primary">
                          {ep.avgLatencyMs} ms
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-text-secondary">
                          {ep.errorRate.toFixed(2)}%
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex justify-end">
                            <StatusLabel status={ep.status} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* E. Recent Incidents */}
            <div className="xl:col-span-4 rounded-lg border border-border-subtle bg-surface flex flex-col">
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border-subtle">
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">Recent Incidents</h2>
                  <p className="text-xs text-text-muted mt-0.5">Active and recently resolved</p>
                </div>
                <Link
                  href="/incidents"
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline whitespace-nowrap"
                >
                  Manage
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-border-subtle flex-1">
                {recentIncidents.map((inc) => (
                  <Link
                    key={inc.id}
                    href={`/incidents/${inc.id}`}
                    className="block px-5 py-3.5 hover:bg-surface-hover transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-[11px] text-text-muted">{inc.id}</span>
                      <SeverityLabel severity={inc.severity} />
                    </div>
                    <p className="text-xs font-medium text-text-primary leading-snug line-clamp-2">
                      {inc.title}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-2 text-[11px] text-text-muted">
                      <span className="font-mono truncate">{inc.affectedEndpoint}</span>
                      <span className="whitespace-nowrap shrink-0">
                        {formatRelativeTime(inc.startedAt)} · {formatDurationMinutes(inc.durationMinutes)}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <StatusLabel status={inc.status} />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
