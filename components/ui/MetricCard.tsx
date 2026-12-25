'use client';

import React from 'react';
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { MetricCardData } from '@/types/loadmind';

export function MetricCard({ data }: { data: MetricCardData }) {
  const isUp = data.changePercent > 0;
  const isFlat = data.changePercent === 0;
  const isGood =
    isFlat || (data.positiveDirection === 'up' ? isUp : !isUp);

  const deltaColor = isFlat
    ? 'text-text-muted'
    : isGood
      ? 'text-emerald-500'
      : 'text-red-500';

  const strokeColor = isFlat
    ? '#64748B'
    : isGood
      ? '#3B82F6'
      : '#EF4444';

  const gradientId = `spark-${data.id}`;

  return (
    <div className="rounded-lg border border-border-subtle bg-surface p-4 flex flex-col justify-between gap-2.5 hover:border-border-strong transition-colors min-w-0">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-text-secondary truncate">{data.label}</span>
        <span className={`inline-flex items-center gap-0.5 text-xs font-mono tabular-nums font-medium shrink-0 ${deltaColor}`}>
          {isFlat ? (
            <Minus className="w-3 h-3" />
          ) : isUp ? (
            <ArrowUpRight className="w-3.5 h-3.5" />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5" />
          )}
          {Math.abs(data.changePercent).toFixed(1)}%
        </span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-text-primary leading-none whitespace-nowrap">
          {data.formattedValue}
        </div>

        <div className="w-20 h-9 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.sparkline} margin={{ top: 2, right: 0, bottom: 2, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <YAxis hide domain={['dataMin', 'dataMax']} />
              <Area
                type="monotone"
                dataKey="v"
                stroke={strokeColor}
                strokeWidth={1.6}
                fill={`url(#${gradientId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <p className="text-[11px] text-text-muted font-mono tabular-nums truncate">
        {data.previousValue} · {data.caption}
      </p>
    </div>
  );
}
