'use client';

import React, { useMemo } from 'react';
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
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { getDemoAnalyticsData } from '@/services/demo/demoData';
import { formatCompactNumber } from '@/lib/metrics';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { MethodLabel, PageHeader, TimeRangeControl } from '@/components/ui/Primitives';

export default function TrafficAnalyticsPage() {
  const { selectedProjectId, environment, timeRange, setTimeRange, endpoints } = useLoadMind();

  const analytics = useMemo(
    () => getDemoAnalyticsData(selectedProjectId, environment, timeRange, endpoints),
    [selectedProjectId, environment, timeRange, endpoints]
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Traffic Analytics"
          subtitle="Request throughput, response code distributions, error trends, and endpoint traffic share."
          actions={<TimeRangeControl value={timeRange} onChange={setTimeRange} />}
        />

        {/* Top metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { label: 'Requests / Second', value: analytics.rps.toFixed(1) },
            { label: 'Requests / Minute', value: formatCompactNumber(analytics.rpm) },
            { label: 'Total Requests', value: formatCompactNumber(analytics.totalRequests) },
            { label: 'Successful', value: formatCompactNumber(analytics.successfulRequests), color: 'text-emerald-500' },
            { label: 'Failed', value: formatCompactNumber(analytics.failedRequests), color: 'text-red-500' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-border-subtle bg-surface p-4">
              <p className="text-[11px] text-text-muted">{stat.label}</p>
              <p className={`text-xl font-semibold font-mono tabular-nums mt-1 ${stat.color || 'text-text-primary'}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border-subtle bg-surface p-5">
            <h2 className="text-sm font-semibold text-text-primary">Traffic Over Time</h2>
            <p className="text-xs text-text-muted mt-0.5 mb-4">Request volume across {timeRange}</p>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.trafficSeries} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCompactNumber(Number(v))} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="total" name="Total" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.2} isAnimationActive={false} />
                  <Area type="monotone" dataKey="failed" name="Failed" stroke="#EF4444" fill="#EF4444" fillOpacity={0.25} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface p-5">
            <h2 className="text-sm font-semibold text-text-primary">Response Time Distribution</h2>
            <p className="text-xs text-text-muted mt-0.5 mb-4">P50, average, P95, and P99 latency (ms)</p>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.latencySeries} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}ms`} />
                  <Tooltip content={<ChartTooltip unit=" ms" />} />
                  <Line type="monotone" dataKey="p50" name="P50" stroke="#10B981" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="avg" name="Avg" stroke="#3B82F6" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="p95" name="P95" stroke="#7C3AED" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="p99" name="P99" stroke="#F59E0B" strokeWidth={1.5} strokeDasharray="4 3" dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface p-5">
            <h2 className="text-sm font-semibold text-text-primary">Error Rate Trends</h2>
            <p className="text-xs text-text-muted mt-0.5 mb-4">4xx client and 5xx server error percentages</p>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.errorSeries} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<ChartTooltip unit="%" />} />
                  <Line type="monotone" dataKey="rate4xx" name="4xx" stroke="#F59E0B" strokeWidth={1.6} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="rate5xx" name="5xx" stroke="#EF4444" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface p-5">
            <h2 className="text-sm font-semibold text-text-primary">Requests by Endpoint</h2>
            <p className="text-xs text-text-muted mt-0.5 mb-4">Distribution across highest-volume routes</p>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.topEndpoints} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCompactNumber(Number(v))} />
                  <YAxis type="category" dataKey="path" width={145} tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="requests" name="Requests" fill="#7C3AED" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Distributions row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border-subtle bg-surface p-5">
            <h2 className="text-sm font-semibold text-text-primary mb-4">HTTP Methods Distribution</h2>
            <div className="space-y-3">
              {analytics.methodDistribution.map((m) => (
                <div key={m.method} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <MethodLabel method={m.method} />
                    <span className="font-mono tabular-nums text-text-secondary">
                      {formatCompactNumber(m.count)} · {m.percent.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                    <div className="h-full bg-accent rounded-full" style={{ width: `${m.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface p-5">
            <h2 className="text-sm font-semibold text-text-primary mb-4">Status Code Distribution</h2>
            <div className="divide-y divide-border-subtle text-xs">
              {analytics.statusDistribution.map((s) => (
                <div key={s.code} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-mono font-medium text-text-primary">{s.code}</span>
                    <span className="text-text-muted ml-2">· {s.label}</span>
                  </div>
                  <span className="font-mono tabular-nums text-text-secondary">
                    {formatCompactNumber(s.count)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
