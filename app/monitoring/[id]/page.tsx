'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { getDemoEndpointDetail } from '@/services/demo/demoData';
import { formatCompactNumber, formatRelativeTime } from '@/lib/metrics';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import {
  EmptyState,
  MethodLabel,
  SeverityLabel,
  StatusLabel,
} from '@/components/ui/Primitives';

export default function EndpointDetailPage() {
  const params = useParams<{ id: string }>();
  const { endpoints, incidents } = useLoadMind();

  const endpoint = useMemo(
    () => endpoints.find((e) => e.id === params.id),
    [endpoints, params.id]
  );

  const detail = useMemo(
    () => (endpoint ? getDemoEndpointDetail(endpoint) : null),
    [endpoint]
  );

  const linkedIncidents = useMemo(
    () =>
      detail
        ? incidents.filter((inc) => detail.associatedIncidentIds.includes(inc.id))
        : [],
    [detail, incidents]
  );

  return (
    <AppShell>
      {!detail ? (
        <EmptyState
          title="Endpoint not found"
          description="The requested API endpoint could not be located in the current workspace."
          action={
            <Link
              href="/monitoring"
              className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-white hover:bg-accent-hover"
            >
              Back to API Monitoring
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="pb-5 border-b border-border-subtle">
            <Link
              href="/monitoring"
              className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to API Monitoring
            </Link>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <MethodLabel method={detail.method} />
                  <h1 className="text-xl font-semibold font-mono text-text-primary break-all">
                    {detail.path}
                  </h1>
                  <StatusLabel status={detail.status} />
                </div>
                <p className="text-xs text-text-secondary mt-1">
                  {detail.url} · {detail.service} · {detail.environment} · Timeout {detail.timeoutMs}ms · Expected {detail.expectedStatus}
                </p>
              </div>
              <span className="text-xs font-mono text-text-muted">
                Last checked {formatRelativeTime(detail.lastChecked)}
              </span>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'Requests (24h)', value: formatCompactNumber(detail.requestCount) },
              { label: 'Avg Latency', value: `${detail.avgLatencyMs} ms` },
              { label: 'P95 Latency', value: `${detail.p95LatencyMs} ms` },
              { label: 'P99 Latency', value: `${detail.p99LatencyMs} ms` },
              { label: 'Error Rate', value: `${detail.errorRate.toFixed(2)}%` },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-border-subtle bg-surface p-4">
                <p className="text-[11px] text-text-muted">{item.label}</p>
                <p className="text-xl font-semibold font-mono tabular-nums text-text-primary mt-1">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="rounded-lg border border-border-subtle bg-surface p-5">
              <h2 className="text-sm font-semibold text-text-primary mb-1">Response-Time History</h2>
              <p className="text-xs text-text-muted mb-4">Avg, P50, P95, and P99 latency trends</p>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={detail.latencyHistory} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}ms`} />
                    <Tooltip content={<ChartTooltip unit=" ms" />} />
                    <Line type="monotone" dataKey="p50" name="P50" stroke="#10B981" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="avg" name="Avg" stroke="#3B82F6" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="p95" name="P95" stroke="#7C3AED" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="p99" name="P99" stroke="#F59E0B" strokeWidth={1.4} strokeDasharray="4 3" dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-border-subtle bg-surface p-5">
              <h2 className="text-sm font-semibold text-text-primary mb-1">Request Volume History</h2>
              <p className="text-xs text-text-muted mb-4">Hourly request throughput and failures</p>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={detail.volumeHistory} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCompactNumber(Number(v))} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="success" name="Success" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.18} isAnimationActive={false} />
                    <Area type="monotone" dataKey="failed" name="Failed" stroke="#EF4444" fill="#EF4444" fillOpacity={0.22} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Status Distribution */}
            <div className="xl:col-span-5 rounded-lg border border-border-subtle bg-surface p-5">
              <h2 className="text-sm font-semibold text-text-primary mb-1">HTTP Status Distribution</h2>
              <p className="text-xs text-text-muted mb-4">Response class breakdown</p>
              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={detail.statusDistribution} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="code" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCompactNumber(Number(v))} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="count" name="Responses" fill="#3B82F6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Failures */}
            <div className="xl:col-span-7 rounded-lg border border-border-subtle bg-surface overflow-hidden">
              <div className="px-5 py-4 border-b border-border-subtle">
                <h2 className="text-sm font-semibold text-text-primary">Recent Failures</h2>
                <p className="text-xs text-text-muted mt-0.5">Latest recorded error responses</p>
              </div>
              {detail.recentFailures.length === 0 ? (
                <p className="px-5 py-8 text-xs text-text-secondary">
                  No recent failure events recorded for this endpoint.
                </p>
              ) : (
                <div className="divide-y divide-border-subtle">
                  {detail.recentFailures.map((f) => (
                    <div key={f.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-red-500">HTTP {f.statusCode}</span>
                          <span className="text-text-primary">{f.message}</span>
                        </div>
                        <p className="text-[11px] font-mono text-text-muted mt-0.5">
                          Trace {f.traceId} · {formatRelativeTime(f.timestamp)}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-text-secondary shrink-0">
                        {f.latencyMs} ms
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Associated Incidents */}
          <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
            <div className="px-5 py-4 border-b border-border-subtle">
              <h2 className="text-sm font-semibold text-text-primary">Associated Incidents</h2>
            </div>
            {linkedIncidents.length === 0 ? (
              <p className="px-5 py-6 text-xs text-text-secondary">
                No incidents are currently linked to this endpoint.
              </p>
            ) : (
              <div className="divide-y divide-border-subtle">
                {linkedIncidents.map((inc) => (
                  <Link
                    key={inc.id}
                    href={`/incidents/${inc.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-surface-hover transition-colors text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary">
                        <span className="font-mono text-text-muted mr-2">{inc.id}</span>
                        {inc.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <SeverityLabel severity={inc.severity} />
                      <StatusLabel status={inc.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
