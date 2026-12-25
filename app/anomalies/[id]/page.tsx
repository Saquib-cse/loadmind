'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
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
import { formatRelativeTime } from '@/lib/metrics';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import {
  EmptyState,
  SeverityLabel,
  StatusLabel,
} from '@/components/ui/Primitives';
import type { AnomalyStatus } from '@/types/loadmind';

export default function AnomalyDetailPage() {
  const params = useParams<{ id: string }>();
  const { anomalies, updateAnomalyStatus, pushToast } = useLoadMind();

  const anomaly = useMemo(
    () => anomalies.find((a) => a.id === params.id),
    [anomalies, params.id]
  );

  const handleStatusChange = (status: AnomalyStatus) => {
    if (!anomaly) return;
    updateAnomalyStatus(anomaly.id, status);
    pushToast({
      title: `Anomaly ${anomaly.id} marked ${status}`,
      variant: 'success',
    });
  };

  return (
    <AppShell>
      {!anomaly ? (
        <EmptyState
          title="Anomaly not found"
          description="The requested anomaly identifier was not found in the current workspace."
          action={
            <Link href="/anomalies" className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-white">
              Back to Anomalies
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="pb-5 border-b border-border-subtle">
            <Link
              href="/anomalies"
              className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Anomaly Detection
            </Link>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl font-semibold font-mono text-text-primary">{anomaly.id}</h1>
                  <SeverityLabel severity={anomaly.severity} />
                  <StatusLabel status={anomaly.status} />
                </div>
                <p className="text-sm text-text-secondary mt-1">{anomaly.summary}</p>
              </div>
              <select
                aria-label="Update anomaly status"
                value={anomaly.status}
                onChange={(e) => handleStatusChange(e.target.value as AnomalyStatus)}
                className="h-9 rounded-md border border-border-strong bg-surface-elevated px-3 text-xs font-medium text-text-primary focus:border-accent focus:outline-none shrink-0"
              >
                <option value="open">Open</option>
                <option value="investigating">Investigating</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Metric', value: anomaly.metric },
              { label: 'Baseline Expected', value: `${anomaly.expectedValue} ${anomaly.unit}` },
              { label: 'Observed Peak', value: `${anomaly.observedValue} ${anomaly.unit}`, color: 'text-red-500' },
              { label: 'Deviation', value: `+${anomaly.deviationPercent}%`, color: 'text-amber-500' },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-border-subtle bg-surface p-4">
                <p className="text-[11px] text-text-muted">{item.label}</p>
                <p className={`text-xl font-semibold font-mono tabular-nums mt-1 ${item.color || 'text-text-primary'}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 rounded-lg border border-border-subtle bg-surface p-5">
              <h2 className="text-sm font-semibold text-text-primary mb-1">Baseline vs Observed</h2>
              <p className="text-xs text-text-muted mb-4">
                {anomaly.endpointPath} · Detected {formatRelativeTime(anomaly.detectedAt)}
              </p>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={anomaly.baselineSeries} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip unit={` ${anomaly.unit}`} />} />
                    <Line type="monotone" dataKey="baseline" name="Baseline" stroke="#64748B" strokeDasharray="4 3" strokeWidth={1.6} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="observed" name="Observed" stroke="#EF4444" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="xl:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-text-primary">AI Explanation</h2>
                <p className="text-xs text-text-secondary leading-relaxed mt-1.5">
                  {anomaly.aiExplanation}
                </p>
              </div>
              <div className="pt-3 border-t border-border-subtle">
                <h3 className="text-xs font-semibold text-text-primary mb-2">Suggested Investigation Steps</h3>
                <ol className="space-y-1.5 text-xs text-text-secondary list-decimal pl-4 leading-relaxed">
                  {anomaly.investigationSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
              {anomaly.relatedIncidentId && (
                <div className="pt-3 border-t border-border-subtle flex items-center justify-between text-xs">
                  <span className="text-text-muted">Related Incident</span>
                  <Link href={`/incidents/${anomaly.relatedIncidentId}`} className="font-mono text-accent hover:underline">
                    {anomaly.relatedIncidentId}
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
            <div className="px-5 py-4 border-b border-border-subtle">
              <h2 className="text-sm font-semibold text-text-primary">Related Logs</h2>
            </div>
            <div className="divide-y divide-border-subtle font-mono text-xs">
              {anomaly.relatedLogs.map((log, i) => (
                <div key={i} className="px-5 py-3 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
                  <span className="text-text-muted shrink-0">{log.timestamp}</span>
                  <span
                    className={`uppercase font-semibold w-12 shrink-0 ${
                      log.level === 'error'
                        ? 'text-red-500'
                        : log.level === 'warn'
                          ? 'text-amber-500'
                          : 'text-blue-400'
                    }`}
                  >
                    {log.level}
                  </span>
                  <span className="text-text-primary break-words">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
