'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { formatRelativeTime, summarizeAnomalies } from '@/lib/metrics';
import {
  EmptyState,
  PageHeader,
  SeverityLabel,
  StatusLabel,
} from '@/components/ui/Primitives';
import type { AnomalyStatus, SeverityLevel } from '@/types/loadmind';

export default function AnomaliesPage() {
  const { anomalies } = useLoadMind();
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<AnomalyStatus | 'ALL'>('ALL');

  const summary = useMemo(() => summarizeAnomalies(anomalies), [anomalies]);

  const filtered = useMemo(() => {
    return anomalies.filter((a) => {
      if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      return true;
    });
  }, [anomalies, severityFilter, statusFilter]);

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Anomaly Detection"
          subtitle="Automated baseline drift detection for latency, error rates, cache misses, and payload anomalies."
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Anomalies', value: summary.total, color: 'text-text-primary' },
            { label: 'Critical Anomalies', value: summary.critical, color: 'text-red-500' },
            { label: 'High Severity', value: summary.high, color: 'text-amber-500' },
            { label: 'Resolved Anomalies', value: summary.resolved, color: 'text-emerald-500' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-border-subtle bg-surface p-4">
              <p className="text-[11px] text-text-muted">{stat.label}</p>
              <p className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            aria-label="Filter anomalies by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as SeverityLevel | 'ALL')}
            className="h-9 rounded-md border border-border-subtle bg-surface px-3 text-xs text-text-primary focus:border-accent focus:outline-none"
          >
            <option value="ALL">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            aria-label="Filter anomalies by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as AnomalyStatus | 'ALL')}
            className="h-9 rounded-md border border-border-subtle bg-surface px-3 text-xs text-text-primary focus:border-accent focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No anomalies match your filters"
            description="Try clearing the severity or status filter to inspect all detected baseline deviations."
          />
        ) : (
          <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] font-medium text-text-muted">
                    <th className="px-4 py-3">Anomaly ID</th>
                    <th className="px-4 py-3">Affected Endpoint</th>
                    <th className="px-3 py-3">Metric</th>
                    <th className="px-3 py-3 text-right">Expected</th>
                    <th className="px-3 py-3 text-right">Observed</th>
                    <th className="px-3 py-3">Severity</th>
                    <th className="px-3 py-3 text-right">Detected</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-xs">
                  {filtered.map((a) => (
                    <tr key={a.id} className="hover:bg-surface-hover transition-colors">
                      <td className="px-4 py-3">
                        <Link
                          href={`/anomalies/${a.id}`}
                          className="font-mono font-medium text-accent hover:underline"
                        >
                          {a.id}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-text-primary">
                        {a.endpointPath}
                      </td>
                      <td className="px-3 py-3 text-text-secondary">{a.metric}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-text-muted">
                        {a.expectedValue} {a.unit}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-text-primary">
                        {a.observedValue} {a.unit}
                      </td>
                      <td className="px-3 py-3">
                        <SeverityLabel severity={a.severity} />
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-text-muted whitespace-nowrap">
                        {formatRelativeTime(a.detectedAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end">
                          <StatusLabel status={a.status} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
