'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { formatDurationMinutes, formatRelativeTime } from '@/lib/metrics';
import {
  EmptyState,
  PageHeader,
  SeverityLabel,
  StatusLabel,
} from '@/components/ui/Primitives';
import type { IncidentStatus } from '@/types/loadmind';

export default function IncidentsPage() {
  const { incidents } = useLoadMind();
  const [filter, setFilter] = useState<IncidentStatus | 'ALL'>('ALL');

  const counts = useMemo(
    () => ({
      open: incidents.filter((i) => i.status === 'open').length,
      investigating: incidents.filter((i) => i.status === 'investigating').length,
      resolved: incidents.filter((i) => i.status === 'resolved').length,
    }),
    [incidents]
  );

  const visible = useMemo(
    () => incidents.filter((i) => (filter === 'ALL' ? true : i.status === filter)),
    [incidents, filter]
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Incidents"
          subtitle="Track service outages, latency regressions, investigation timelines, and resolution notes."
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { label: 'Open Incidents', value: counts.open, color: 'text-red-500' },
            { label: 'Investigating', value: counts.investigating, color: 'text-amber-500' },
            { label: 'Resolved Incidents', value: counts.resolved, color: 'text-emerald-500' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-border-subtle bg-surface p-4">
              <p className="text-[11px] text-text-muted">{stat.label}</p>
              <p className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg border border-border-subtle bg-surface-elevated w-fit">
          {(['ALL', 'open', 'investigating', 'resolved'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              aria-pressed={filter === status}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                filter === status
                  ? 'bg-surface text-text-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {status === 'ALL' ? 'All Incidents' : status}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="No incidents in this view"
            description="No incidents currently match the selected lifecycle status."
          />
        ) : (
          <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] font-medium text-text-muted">
                    <th className="px-4 py-3">Incident ID</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-3 py-3">Severity</th>
                    <th className="px-3 py-3">Affected Service</th>
                    <th className="px-3 py-3 text-right">Started</th>
                    <th className="px-3 py-3 text-right">Duration</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {visible.map((inc) => (
                    <tr key={inc.id} className="hover:bg-surface-hover transition-colors">
                      <td className="px-4 py-3">
                        <Link
                          href={`/incidents/${inc.id}`}
                          className="font-mono font-medium text-accent hover:underline"
                        >
                          {inc.id}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium text-text-primary min-w-[220px]">
                        <Link href={`/incidents/${inc.id}`} className="hover:text-accent transition-colors">
                          {inc.title}
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        <SeverityLabel severity={inc.severity} />
                      </td>
                      <td className="px-3 py-3 text-text-secondary">
                        {inc.affectedService}
                        <span className="block font-mono text-[11px] text-text-muted">
                          {inc.affectedEndpoint}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-text-muted whitespace-nowrap">
                        {formatRelativeTime(inc.startedAt)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-text-secondary whitespace-nowrap">
                        {formatDurationMinutes(inc.durationMinutes)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end">
                          <StatusLabel status={inc.status} />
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
