'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpDown,
  Edit3,
  ExternalLink,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useLoadMind } from '@/context/LoadMindContext';
import {
  filterAndSortEndpoints,
  formatCompactNumber,
  formatRelativeTime,
  type EndpointSortKey,
  type SortDirection,
} from '@/lib/metrics';
import { EndpointModal } from '@/components/monitoring/EndpointModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  EmptyState,
  MethodLabel,
  PageHeader,
  StatusLabel,
} from '@/components/ui/Primitives';
import {
  createEndpoint,
  deleteEndpoint,
  updateEndpoint,
} from '@/services/api/monitoring';
import { normalizeApiError } from '@/services/api/client';
import type { Endpoint, HealthStatus, HttpMethod } from '@/types/loadmind';
import type { EndpointFormValues } from '@/lib/validators';

export function MonitoringView() {
  const {
    dataMode,
    environment,
    selectedProjectId,
    endpoints,
    addEndpoint,
    updateEndpointLocal,
    deleteEndpointLocal,
    pushToast,
  } = useLoadMind();

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<HttpMethod | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<HealthStatus | 'ALL'>('ALL');
  const [sortKey, setSortKey] = useState<EndpointSortKey>('requestCount');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Endpoint | null>(null);
  const [deleting, setDeleting] = useState<Endpoint | null>(null);

  const visibleEndpoints = useMemo(() => {
    return filterAndSortEndpoints(endpoints, {
      search,
      method: methodFilter,
      status: statusFilter,
      sortKey,
      sortDir,
    });
  }, [endpoints, search, methodFilter, statusFilter, sortKey, sortDir]);

  const counts = useMemo(() => {
    return {
      total: endpoints.length,
      healthy: endpoints.filter((e) => e.status === 'healthy').length,
      degraded: endpoints.filter((e) => e.status === 'degraded').length,
      down: endpoints.filter((e) => e.status === 'down').length,
      paused: endpoints.filter((e) => !e.monitoringEnabled).length,
    };
  }, [endpoints]);

  const toggleSort = (key: EndpointSortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleSave = async (values: EndpointFormValues) => {
    if (dataMode === 'live') {
      try {
        if (editing) {
          await updateEndpoint(editing.id, values);
          pushToast({ title: 'Endpoint updated on FastAPI backend', variant: 'success' });
        } else {
          await createEndpoint({
            ...values,
            environment,
            projectId: selectedProjectId,
          });
          pushToast({ title: 'Endpoint created on FastAPI backend', variant: 'success' });
        }
      } catch (err) {
        const norm = normalizeApiError(err);
        pushToast({ title: 'Backend request failed', description: norm.message, variant: 'error' });
      }
      return;
    }

    if (editing) {
      updateEndpointLocal(editing.id, values);
      pushToast({
        title: 'Endpoint updated',
        description: `${values.method} ${values.url}`,
        variant: 'success',
      });
    } else {
      addEndpoint(values);
      pushToast({
        title: 'Endpoint registered',
        description: `${values.method} ${values.url}`,
        variant: 'success',
      });
    }
    setEditing(null);
  };

  const handleToggleEnabled = async (ep: Endpoint) => {
    const next = !ep.monitoringEnabled;
    if (dataMode === 'live') {
      try {
        await updateEndpoint(ep.id, { monitoringEnabled: next });
        pushToast({
          title: next ? 'Monitoring resumed' : 'Monitoring paused',
          variant: 'info',
        });
      } catch (err) {
        pushToast({ title: 'Failed to update endpoint', description: normalizeApiError(err).message, variant: 'error' });
      }
      return;
    }
    updateEndpointLocal(ep.id, { monitoringEnabled: next });
    pushToast({
      title: next ? 'Monitoring resumed' : 'Monitoring paused',
      description: `${ep.method} ${ep.path}`,
      variant: 'info',
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleting) return;
    if (dataMode === 'live') {
      try {
        await deleteEndpoint(deleting.id);
        pushToast({ title: 'Endpoint removed', variant: 'success' });
      } catch (err) {
        pushToast({ title: 'Delete failed', description: normalizeApiError(err).message, variant: 'error' });
      }
      setDeleting(null);
      return;
    }
    deleteEndpointLocal(deleting.id);
    pushToast({
      title: 'Endpoint deleted',
      description: `${deleting.method} ${deleting.path}`,
      variant: 'success',
    });
    setDeleting(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Monitoring"
        subtitle="Manage monitored backend endpoints, latency checks, and health status."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-accent text-white hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Endpoint
          </button>
        }
      />

      {/* Quiet unboxed summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Endpoints', value: counts.total, color: 'text-text-primary' },
          { label: 'Healthy', value: counts.healthy, color: 'text-emerald-500' },
          { label: 'Degraded', value: counts.degraded, color: 'text-amber-500' },
          { label: 'Down', value: counts.down, color: 'text-red-500' },
          { label: 'Paused', value: counts.paused, color: 'text-text-muted' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border-subtle bg-surface px-4 py-3">
            <p className="text-[11px] text-text-muted">{stat.label}</p>
            <p className={`text-xl font-semibold font-mono tabular-nums mt-1 ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters bar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by URL, path, or service..."
            aria-label="Search endpoints"
            className="w-full h-9 pl-9 pr-3 rounded-md border border-border-subtle bg-surface text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <label htmlFor="filter-method" className="sr-only">
            Filter by HTTP method
          </label>
          <select
            id="filter-method"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as HttpMethod | 'ALL')}
            className="h-9 rounded-md border border-border-subtle bg-surface px-3 text-xs text-text-primary focus:border-accent focus:outline-none"
          >
            <option value="ALL">All Methods</option>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </select>

          <label htmlFor="filter-status" className="sr-only">
            Filter by health status
          </label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as HealthStatus | 'ALL')}
            className="h-9 rounded-md border border-border-subtle bg-surface px-3 text-xs text-text-primary focus:border-accent focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="healthy">Healthy</option>
            <option value="degraded">Degraded</option>
            <option value="down">Down</option>
            <option value="paused">Paused</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {visibleEndpoints.length === 0 ? (
        <EmptyState
          title="No endpoints match your filters"
          description="Adjust your search query or register a new API endpoint to begin tracking latency and error rates."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setMethodFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="px-4 py-2 text-xs font-medium rounded-md border border-border-strong bg-surface-elevated text-text-primary hover:bg-surface-hover"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle text-[11px] font-medium text-text-muted">
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('url')}
                      className="inline-flex items-center gap-1 hover:text-text-primary"
                    >
                      Endpoint URL
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('method')}
                      className="inline-flex items-center gap-1 hover:text-text-primary"
                    >
                      Method
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('avgLatencyMs')}
                      className="inline-flex items-center gap-1 hover:text-text-primary"
                    >
                      Avg Response
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('requestCount')}
                      className="inline-flex items-center gap-1 hover:text-text-primary"
                    >
                      Requests
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('errorRate')}
                      className="inline-flex items-center gap-1 hover:text-text-primary"
                    >
                      Error Rate
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">Last Checked</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-xs">
                {visibleEndpoints.map((ep) => (
                  <tr key={ep.id} className="hover:bg-surface-hover transition-colors">
                    <td className="px-4 py-3 min-w-[240px]">
                      <Link
                        href={`/monitoring/${ep.id}`}
                        className="group inline-flex items-center gap-1.5 font-mono text-text-primary hover:text-accent transition-colors"
                      >
                        <span className="truncate max-w-[300px]">{ep.url}</span>
                        <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </Link>
                      <p className="text-[11px] text-text-muted mt-0.5">
                        {ep.service} · {ep.environment}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <MethodLabel method={ep.method} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusLabel status={ep.status} />
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-text-primary">
                      {ep.avgLatencyMs} ms
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-text-secondary">
                      {formatCompactNumber(ep.requestCount)}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-mono tabular-nums ${
                        ep.errorRate >= 3
                          ? 'text-red-500'
                          : ep.errorRate >= 1
                            ? 'text-amber-500'
                            : 'text-text-secondary'
                      }`}
                    >
                      {ep.errorRate.toFixed(2)}%
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-text-muted whitespace-nowrap">
                      {formatRelativeTime(ep.lastChecked)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleEnabled(ep)}
                          aria-label={`${ep.monitoringEnabled ? 'Pause' : 'Enable'} monitoring for ${ep.path}`}
                          title={ep.monitoringEnabled ? 'Pause monitoring' : 'Enable monitoring'}
                          className="p-1.5 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
                        >
                          {ep.monitoringEnabled ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(ep);
                            setModalOpen(true);
                          }}
                          aria-label={`Edit ${ep.path}`}
                          title="Edit endpoint"
                          className="p-1.5 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(ep)}
                          aria-label={`Delete ${ep.path}`}
                          title="Delete endpoint"
                          className="p-1.5 rounded text-text-muted hover:text-red-500 hover:bg-surface-elevated transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <EndpointModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmitValues={handleSave}
        initialEndpoint={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete endpoint?"
        description={`Remove ${deleting?.method} ${deleting?.url} from LoadMind monitoring? Historical records will no longer be updated.`}
        confirmLabel="Delete Endpoint"
        destructive
      />
    </div>
  );
}
