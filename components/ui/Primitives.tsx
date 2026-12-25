'use client';

import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PauseCircle,
  RefreshCw,
  ServerOff,
  Search,
} from 'lucide-react';
import type {
  AnomalyStatus,
  DifficultyLevel,
  HealthStatus,
  HttpMethod,
  IncidentStatus,
  RecommendationStatus,
  SeverityLevel,
  TimeRange,
} from '@/types/loadmind';

/**
 * Unboxed typographic status / severity indicators.
 * Avoids static pill capsules while maintaining color-blind-safe icon + text pairing.
 */

export function StatusLabel({ status }: { status: HealthStatus | IncidentStatus | AnomalyStatus }) {
  switch (status) {
    case 'healthy':
    case 'resolved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-500 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="capitalize">{status}</span>
        </span>
      );
    case 'degraded':
    case 'investigating':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-500 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span className="capitalize">{status}</span>
        </span>
      );
    case 'down':
    case 'open':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-500 whitespace-nowrap">
          <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
          <span className="capitalize">{status}</span>
        </span>
      );
    case 'paused':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted whitespace-nowrap">
          <PauseCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Paused</span>
        </span>
      );
  }
}

export function SeverityLabel({ severity }: { severity: SeverityLevel }) {
  const styles: Record<SeverityLevel, string> = {
    critical: 'text-red-500',
    high: 'text-amber-500',
    medium: 'text-blue-400',
    low: 'text-text-secondary',
  };
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold capitalize whitespace-nowrap ${styles[severity]}`}>
      <span aria-hidden="true">{severity === 'critical' ? '▲' : severity === 'high' ? '◆' : '●'}</span>
      {severity}
    </span>
  );
}

export function MethodLabel({ method }: { method: HttpMethod }) {
  const styles: Record<HttpMethod, string> = {
    GET: 'text-emerald-500',
    POST: 'text-blue-400',
    PUT: 'text-amber-500',
    PATCH: 'text-violet-400',
    DELETE: 'text-red-500',
  };
  return (
    <span className={`font-mono text-xs font-semibold tracking-wide whitespace-nowrap ${styles[method]}`}>
      {method}
    </span>
  );
}

export function RecommendationStatusLabel({ status }: { status: RecommendationStatus }) {
  const labels: Record<RecommendationStatus, { text: string; color: string }> = {
    open: { text: 'Open', color: 'text-blue-400' },
    reviewed: { text: 'Reviewed', color: 'text-violet-400' },
    in_progress: { text: 'In Progress', color: 'text-amber-500' },
    implemented: { text: 'Implemented', color: 'text-emerald-500' },
    dismissed: { text: 'Dismissed', color: 'text-text-muted' },
  };
  const cfg = labels[status];
  return <span className={`text-xs font-medium whitespace-nowrap ${cfg.color}`}>{cfg.text}</span>;
}

export function DifficultyLabel({ level }: { level: DifficultyLevel }) {
  const map: Record<DifficultyLevel, string> = {
    low: 'Low effort',
    medium: 'Medium effort',
    high: 'High effort',
  };
  return <span className="text-xs text-text-secondary whitespace-nowrap">{map[level]}</span>;
}

export function TimeRangeControl({
  value,
  onChange,
}: {
  value: TimeRange;
  onChange: (next: TimeRange) => void;
}) {
  const ranges: { value: TimeRange; label: string }[] = [
    { value: '15m', label: '15m' },
    { value: '1h', label: '1h' },
    { value: '24h', label: '24h' },
    { value: '7d', label: '7d' },
  ];

  return (
    <div
      className="inline-flex items-center p-0.5 rounded-lg border border-border-subtle bg-surface-elevated"
      role="group"
      aria-label="Select time range"
    >
      {ranges.map((r) => {
        const active = value === r.value;
        return (
          <button
            key={r.value}
            type="button"
            onClick={() => onChange(r.value)}
            aria-pressed={active}
            className={`px-2.5 py-1 text-xs font-medium font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'bg-accent text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {r.label}
          </button>
        );
      })}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border-subtle">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">{title}</h1>
        {subtitle && (
          <p className="text-sm text-text-secondary mt-1 max-w-2xl">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>
      )}
    </div>
  );
}

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`rounded-lg border border-border-subtle bg-surface p-5 animate-pulse ${className}`}
      aria-hidden="true"
    >
      <div className="h-3 w-24 bg-surface-elevated rounded mb-3" />
      <div className="h-7 w-28 bg-surface-elevated rounded mb-2" />
      <div className="h-3 w-20 bg-surface-elevated rounded" />
    </div>
  );
}

export function SkeletonTableRows({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <tbody aria-hidden="true">
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-border-subtle">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="px-4 py-3">
              <div className="h-4 bg-surface-elevated rounded animate-pulse w-full max-w-[140px]" />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Search,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ElementType;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-lg border border-border-subtle bg-surface">
      <div className="w-10 h-10 rounded-lg bg-surface-elevated border border-border-subtle flex items-center justify-center text-text-muted mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
      <p className="text-xs text-text-secondary mt-1 max-w-sm leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LiveErrorState({
  message,
  detail,
  onRetry,
  onSwitchDemo,
}: {
  message: string;
  detail?: string;
  onRetry?: () => void;
  onSwitchDemo?: () => void;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-lg border border-red-500/30 bg-surface"
      role="alert"
    >
      <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500 mb-3">
        <ServerOff className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-text-primary">{message}</h3>
      {detail && <p className="text-xs text-text-secondary mt-1.5 max-w-md leading-relaxed">{detail}</p>}
      <div className="flex items-center gap-2.5 mt-5">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-border-strong bg-surface-elevated text-text-primary hover:bg-surface-hover transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry request
          </button>
        )}
        {onSwitchDemo && (
          <button
            type="button"
            onClick={onSwitchDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-accent text-white hover:bg-accent-hover transition-colors whitespace-nowrap"
          >
            Switch to Demo Mode
          </button>
        )}
      </div>
    </div>
  );
}

export function DataTimestamp({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-text-muted whitespace-nowrap">
      <Clock className="w-3 h-3 shrink-0" />
      {value}
    </span>
  );
}
