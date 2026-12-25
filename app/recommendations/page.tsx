'use client';

import React, { useMemo, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { Modal } from '@/components/ui/ConfirmDialog';
import {
  DifficultyLabel,
  EmptyState,
  PageHeader,
  RecommendationStatusLabel,
  SeverityLabel,
} from '@/components/ui/Primitives';
import type { Recommendation, RecommendationStatus } from '@/types/loadmind';

export default function RecommendationsPage() {
  const { recommendations, updateRecommendationStatusLocal, pushToast } = useLoadMind();
  const [statusFilter, setStatusFilter] = useState<RecommendationStatus | 'ALL'>('ALL');
  const [selected, setSelected] = useState<Recommendation | null>(null);

  const visible = useMemo(() => {
    return recommendations.filter((r) =>
      statusFilter === 'ALL' ? true : r.status === statusFilter
    );
  }, [recommendations, statusFilter]);

  const setStatus = (rec: Recommendation, status: RecommendationStatus) => {
    updateRecommendationStatusLocal(rec.id, status);
    if (selected?.id === rec.id) {
      setSelected({ ...rec, status });
    }
    pushToast({
      title: `Recommendation marked ${status.replace('_', ' ')}`,
      description: rec.title,
      variant: 'success',
    });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Optimization Recommendations"
          subtitle="Evidence-backed backend tuning suggestions. Expected benefits are shown as unmeasured until benchmarked."
        />

        {/* Interactive filter bar */}
        <div className="flex items-center gap-1 p-1 rounded-lg border border-border-subtle bg-surface-elevated w-fit flex-wrap">
          {(
            [
              { value: 'ALL', label: 'All' },
              { value: 'open', label: 'Open' },
              { value: 'reviewed', label: 'Reviewed' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'implemented', label: 'Implemented' },
              { value: 'dismissed', label: 'Dismissed' },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active ? 'bg-surface text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="No recommendations in this status"
            description="Switch to another filter tab to inspect open or completed optimization items."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visible.map((rec) => (
              <div
                key={rec.id}
                className="rounded-lg border border-border-subtle bg-surface p-5 flex flex-col justify-between gap-4 hover:border-border-strong transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                    <span className="font-mono">{rec.id} · {rec.category}</span>
                    <div className="flex items-center gap-3">
                      <SeverityLabel severity={rec.priority} />
                      <RecommendationStatusLabel status={rec.status} />
                    </div>
                  </div>
                  <h2 className="text-base font-semibold text-text-primary leading-snug">
                    {rec.title}
                  </h2>
                  <p className="text-xs font-mono text-text-secondary">{rec.affectedEndpoint}</p>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {rec.problemDescription}
                  </p>
                  <p className="text-[11px] text-text-muted pt-1">
                    Benefit status: {rec.expectedBenefit || rec.benefitNote}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle">
                  <DifficultyLabel level={rec.difficulty} />
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setSelected(rec)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-border-subtle bg-surface-elevated text-text-primary hover:bg-surface-hover"
                    >
                      View Details
                    </button>
                    {rec.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => setStatus(rec, 'reviewed')}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-accent/15 text-accent hover:bg-accent/25"
                      >
                        Mark Reviewed
                      </button>
                    )}
                    {rec.status !== 'dismissed' && rec.status !== 'implemented' && (
                      <button
                        type="button"
                        onClick={() => setStatus(rec, 'dismissed')}
                        className="px-2.5 py-1.5 text-xs font-medium text-text-muted hover:text-text-primary"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Modal
          open={Boolean(selected)}
          onClose={() => setSelected(null)}
          title={selected?.title || ''}
          description={selected ? `${selected.id} · ${selected.affectedEndpoint}` : undefined}
          maxWidthClass="max-w-xl"
        >
          {selected && (
            <div className="space-y-4 text-xs">
              <div>
                <h3 className="font-semibold text-text-primary mb-1">Problem Description</h3>
                <p className="text-text-secondary leading-relaxed">{selected.problemDescription}</p>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary mb-1">Supporting Evidence</h3>
                <ul className="list-disc pl-4 space-y-1 text-text-secondary leading-relaxed">
                  {selected.evidence.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary mb-1">Suggested Optimization</h3>
                <p className="text-text-primary leading-relaxed">{selected.suggestedOptimization}</p>
              </div>
              <div className="rounded-md border border-border-subtle bg-surface-elevated p-3">
                <p className="font-medium text-text-primary">Expected Benefit</p>
                <p className="text-text-secondary mt-0.5">{selected.expectedBenefit || selected.benefitNote}</p>
              </div>
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-border-subtle">
                <label htmlFor="rec-status-select" className="text-text-secondary font-medium">
                  Implementation Status
                </label>
                <select
                  id="rec-status-select"
                  value={selected.status}
                  onChange={(e) => setStatus(selected, e.target.value as RecommendationStatus)}
                  className="rounded-md border border-border-strong bg-surface-elevated px-3 py-1.5 text-xs text-text-primary focus:border-accent focus:outline-none"
                >
                  <option value="open">Open</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="in_progress">In Progress</option>
                  <option value="implemented">Implemented</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </AppShell>
  );
}
