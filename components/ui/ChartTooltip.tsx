'use client';

import React from 'react';

interface TooltipPayloadItem {
  name?: string;
  value?: number | string | null;
  color?: string;
  dataKey?: string;
}

export function ChartTooltip({
  active,
  payload,
  label,
  unit = '',
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  unit?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-md border border-border-strong bg-surface px-3 py-2 shadow-xl text-xs">
      {label && <p className="font-mono text-[11px] text-text-muted mb-1.5">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.dataKey || entry.name}-${idx}`} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-text-secondary">
              <span
                className="w-2 h-2 rounded-[2px] shrink-0"
                style={{ backgroundColor: entry.color || '#3B82F6' }}
              />
              {entry.name}
            </span>
            <span className="font-mono tabular-nums font-medium text-text-primary">
              {entry.value === null || entry.value === undefined
                ? 'Unavailable'
                : typeof entry.value === 'number'
                  ? `${entry.value.toLocaleString('en-US')}${unit}`
                  : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
