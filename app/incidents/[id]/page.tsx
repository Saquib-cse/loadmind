'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Send } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { formatDurationMinutes, formatRelativeTime } from '@/lib/metrics';
import { updateIncident } from '@/services/api/incidents';
import { normalizeApiError } from '@/services/api/client';
import {
  EmptyState,
  SeverityLabel,
  StatusLabel,
} from '@/components/ui/Primitives';
import type { IncidentStatus } from '@/types/loadmind';

export default function IncidentDetailPage() {
  const params = useParams<{ id: string }>();
  const { dataMode, incidents, anomalies, updateIncidentLocal, pushToast } = useLoadMind();

  const incident = useMemo(
    () => incidents.find((i) => i.id === params.id),
    [incidents, params.id]
  );

  const [noteInput, setNoteInput] = useState('');
  const [resolutionInput, setResolutionInput] = useState(incident?.resolutionNotes || '');

  const linkedAnomalies = useMemo(
    () =>
      incident
        ? anomalies.filter((a) => incident.relatedAnomalyIds.includes(a.id))
        : [],
    [incident, anomalies]
  );

  const handleStatusUpdate = async (status: IncidentStatus) => {
    if (!incident) return;
    if (dataMode === 'live') {
      try {
        await updateIncident(incident.id, { status });
        pushToast({ title: `Incident ${incident.id} updated`, variant: 'success' });
      } catch (err) {
        pushToast({ title: 'Update failed', description: normalizeApiError(err).message, variant: 'error' });
      }
      return;
    }
    updateIncidentLocal(incident.id, { status });
    pushToast({ title: `Incident ${incident.id} marked ${status}`, variant: 'success' });
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incident || !noteInput.trim()) return;
    if (dataMode === 'live') {
      try {
        await updateIncident(incident.id, { note: noteInput.trim() });
        setNoteInput('');
        pushToast({ title: 'Investigation note saved', variant: 'success' });
      } catch (err) {
        pushToast({ title: 'Note failed', description: normalizeApiError(err).message, variant: 'error' });
      }
      return;
    }
    updateIncidentLocal(incident.id, { note: noteInput.trim() });
    setNoteInput('');
    pushToast({ title: 'Note added to timeline', variant: 'success' });
  };

  const handleSaveResolution = async () => {
    if (!incident) return;
    updateIncidentLocal(incident.id, { resolutionNotes: resolutionInput.trim() });
    pushToast({ title: 'Resolution notes updated', variant: 'success' });
  };

  return (
    <AppShell>
      {!incident ? (
        <EmptyState
          title="Incident not found"
          description="The requested incident ID does not exist in the current workspace."
          action={
            <Link href="/incidents" className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-white">
              Back to Incidents
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="pb-5 border-b border-border-subtle">
            <Link
              href="/incidents"
              className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Incidents
            </Link>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 flex-wrap mb-1">
                  <span className="font-mono text-xs text-text-muted">{incident.id}</span>
                  <SeverityLabel severity={incident.severity} />
                  <StatusLabel status={incident.status} />
                </div>
                <h1 className="text-xl font-semibold text-text-primary">{incident.title}</h1>
                <p className="text-xs text-text-secondary mt-1">
                  {incident.affectedService} · <span className="font-mono">{incident.affectedEndpoint}</span> · Started {formatRelativeTime(incident.startedAt)} · Duration {formatDurationMinutes(incident.durationMinutes)}
                </p>
              </div>
              <select
                aria-label="Update incident status"
                value={incident.status}
                onChange={(e) => handleStatusUpdate(e.target.value as IncidentStatus)}
                className="h-9 rounded-md border border-border-strong bg-surface-elevated px-3 text-xs font-medium text-text-primary focus:border-accent focus:outline-none shrink-0"
              >
                <option value="open">Open</option>
                <option value="investigating">Investigating</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left column: Summary, Timeline & Notes */}
            <div className="xl:col-span-8 space-y-5">
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="text-sm font-semibold text-text-primary">Incident Summary</h2>
                <p className="text-xs text-text-secondary leading-relaxed">{incident.summary}</p>
                <div className="pt-3 border-t border-border-subtle">
                  <h3 className="text-xs font-semibold text-text-primary mb-1">AI Investigation Summary</h3>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {incident.aiInvestigationSummary}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
                <div className="px-5 py-4 border-b border-border-subtle">
                  <h2 className="text-sm font-semibold text-text-primary">Incident Timeline</h2>
                </div>
                <div className="divide-y divide-border-subtle">
                  {incident.timeline.map((entry) => (
                    <div key={entry.id} className="px-5 py-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-medium text-text-primary">{entry.actor}</span>
                        <span className="font-mono text-[11px] text-text-muted">
                          {formatRelativeTime(entry.timestamp)}
                        </span>
                      </div>
                      <p className="text-text-secondary leading-relaxed">{entry.content}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddNote} className="p-4 border-t border-border-subtle flex items-center gap-2.5 bg-surface-elevated">
                  <label htmlFor="incident-note" className="sr-only">
                    Add investigation note
                  </label>
                  <input
                    id="incident-note"
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add an investigation note to the timeline..."
                    className="flex-1 h-9 px-3 rounded-md border border-border-subtle bg-surface text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!noteInput.trim()}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover disabled:opacity-50 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Add Note
                  </button>
                </form>
              </div>
            </div>

            {/* Right column: Metrics, Anomalies & Resolution */}
            <div className="xl:col-span-4 space-y-4">
              <div className="rounded-lg border border-border-subtle bg-surface p-5">
                <h2 className="text-sm font-semibold text-text-primary mb-3">Related API Metrics</h2>
                <div className="divide-y divide-border-subtle text-xs">
                  {incident.metricsSnapshot.map((m) => (
                    <div key={m.label} className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-text-secondary">{m.label}</span>
                      <span className="font-mono tabular-nums text-text-primary">
                        {m.before} → <span className="text-amber-500">{m.during}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-5">
                <h2 className="text-sm font-semibold text-text-primary mb-3">Related Anomalies</h2>
                {linkedAnomalies.length === 0 ? (
                  <p className="text-xs text-text-muted">No anomalies attached.</p>
                ) : (
                  <div className="space-y-2.5">
                    {linkedAnomalies.map((a) => (
                      <Link
                        key={a.id}
                        href={`/anomalies/${a.id}`}
                        className="block rounded-md border border-border-subtle bg-surface-elevated p-3 hover:border-border-strong transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-accent">{a.id}</span>
                          <SeverityLabel severity={a.severity} />
                        </div>
                        <p className="text-xs text-text-primary mt-1">{a.metric} · +{a.deviationPercent}%</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="text-sm font-semibold text-text-primary">Resolution Notes</h2>
                <textarea
                  rows={3}
                  value={resolutionInput}
                  onChange={(e) => setResolutionInput(e.target.value)}
                  placeholder="Document root cause and mitigation steps..."
                  aria-label="Resolution notes"
                  className="w-full rounded-md border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveResolution}
                  className="w-full py-2 rounded-md border border-border-strong bg-surface-elevated text-xs font-medium text-text-primary hover:bg-surface-hover transition-colors"
                >
                  Save Resolution Notes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
