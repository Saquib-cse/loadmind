'use client';

import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { getDemoInfrastructureMetrics } from '@/services/demo/demoData';
import { classifyUtilizationState, formatMetricValue } from '@/lib/metrics';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { PageHeader, TimeRangeControl } from '@/components/ui/Primitives';

export default function InfrastructurePage() {
  const { selectedProjectId, environment, timeRange, setTimeRange } = useLoadMind();

  const metrics = useMemo(
    () => getDemoInfrastructureMetrics(selectedProjectId, environment, timeRange),
    [selectedProjectId, environment, timeRange]
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Infrastructure"
          subtitle="System telemetry for compute, memory, disk, network throughput, PostgreSQL connections, and Redis memory."
          actions={<TimeRangeControl value={timeRange} onChange={setTimeRange} />}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {metrics.map((metric) => {
            const state = classifyUtilizationState(
              metric.current,
              metric.warningThreshold,
              metric.criticalThreshold
            );
            const pct =
              metric.current !== null ? Math.min(100, Math.round((metric.current / metric.max) * 100)) : null;

            const stroke =
              state === 'critical'
                ? '#EF4444'
                : state === 'warning'
                  ? '#F59E0B'
                  : state === 'unavailable'
                    ? '#64748B'
                    : '#3B82F6';

            const stateBadge =
              state === 'unavailable' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-text-muted">
                  <HelpCircle className="w-3.5 h-3.5" />
                  Unavailable
                </span>
              ) : state === 'critical' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-red-500">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Critical
                </span>
              ) : state === 'warning' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-500">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Warning
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Nominal
                </span>
              );

            return (
              <div
                key={metric.id}
                className="rounded-lg border border-border-subtle bg-surface p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-text-primary">{metric.name}</h2>
                    <p className="text-xs text-text-muted mt-0.5">{metric.description}</p>
                  </div>
                  {stateBadge}
                </div>

                {/* Numeric summary */}
                <div className="flex items-baseline justify-between gap-4">
                  <div className="text-2xl font-semibold font-mono tabular-nums text-text-primary">
                    {formatMetricValue(metric.current, ` ${metric.unit}`)}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-text-muted">
                    Max {metric.max.toLocaleString('en-US')} {metric.unit} · Warn {metric.warningThreshold} {metric.unit}
                  </div>
                </div>

                {/* Progress bar */}
                {metric.current === null ? (
                  <div className="rounded-md border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-secondary">
                    Metric unavailable (distinct from 0 {metric.unit} usage): {metric.unavailableReason}
                  </div>
                ) : (
                  <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: stroke }}
                    />
                  </div>
                )}

                {/* Chart */}
                <div className="h-[175px] w-full">
                  {metric.current === null ? (
                    <div className="h-full rounded-md border border-dashed border-border-strong flex items-center justify-center text-xs text-text-muted">
                      No telemetry samples received from collector
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={metric.history} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                        <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} minTickGap={24} />
                        <YAxis domain={[0, metric.max]} tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} />
                        <Tooltip content={<ChartTooltip unit={` ${metric.unit}`} />} />
                        <ReferenceLine y={metric.warningThreshold} stroke="#F59E0B" strokeDasharray="3 3" />
                        <Area
                          type="monotone"
                          dataKey="value"
                          name={metric.name}
                          stroke={stroke}
                          strokeWidth={1.7}
                          fill={stroke}
                          fillOpacity={0.14}
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
