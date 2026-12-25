'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { History, Play, ShieldAlert, Square } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { loadTestSchema, type LoadTestFormValues } from '@/lib/validators';
import { startLoadTest, stopLoadTest } from '@/services/api/loadtesting';
import { normalizeApiError } from '@/services/api/client';
import { ChartTooltip } from '@/components/ui/ChartTooltip';
import { MethodLabel, PageHeader } from '@/components/ui/Primitives';
import type { HttpMethod, LoadTestRun } from '@/types/loadmind';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export default function LoadTestingPage() {
  const {
    dataMode,
    environment,
    selectedProjectId,
    loadTests,
    upsertLoadTestLocal,
    pushToast,
  } = useLoadMind();

  const [activeRun, setActiveRun] = useState<LoadTestRun | null>(loadTests[1] || loadTests[0] || null);
  const [compareBaselineId, setCompareBaselineId] = useState<string>(loadTests[0]?.id || '');
  const [nextRunNumber, setNextRunNumber] = useState(906);
  const [runningStep, setRunningStep] = useState<number | null>(null);
  const historyRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoadTestFormValues>({
    resolver: zodResolver(loadTestSchema),
    defaultValues: {
      name: 'API Smoke Benchmark',
      targetUrl: 'https://staging.loadmind.dev/api/v1/orders/checkout',
      method: 'POST',
      virtualUsers: 40,
      durationSeconds: 30,
      timeoutMs: 5000,
      headersJson: '{"Content-Type":"application/json"}',
    },
  });

  const isRunning = activeRun?.status === 'running';

  useEffect(() => {
    if (!isRunning || runningStep === null) return;
    const totalSteps = 8;
    const timer = window.setTimeout(() => {
      const step = runningStep + 1;
      setActiveRun((prev) => {
        if (!prev || prev.status !== 'running') return prev;
        const pct = Math.min(100, Math.round((step / totalSteps) * 100));
        const rps = Math.round(prev.virtualUsers * (3.1 + (step % 3) * 0.35));
        const avgMs = Math.round(115 + prev.virtualUsers * 0.9 + step * 4);
        const p95Ms = Math.round(avgMs * 1.95);
        const errorsCount = step > 5 ? Math.round(prev.virtualUsers * 0.08) : 2;
        const batchTotal = rps * Math.max(1, Math.round(prev.durationSeconds / totalSteps));
        const totalReq = prev.totalRequests + batchTotal;
        const failedReq = prev.failedRequests + errorsCount;
        const updated: LoadTestRun = {
          ...prev,
          status: step >= totalSteps ? 'completed' : 'running',
          completedAt: step >= totalSteps ? new Date().toISOString() : undefined,
          progressPercent: pct,
          totalRequests: totalReq,
          failedRequests: failedReq,
          successfulRequests: Math.max(0, totalReq - failedReq),
          rps,
          avgLatencyMs: avgMs,
          p50LatencyMs: Math.round(avgMs * 0.78),
          p95LatencyMs: p95Ms,
          p99LatencyMs: Math.round(p95Ms * 1.38),
          series: [
            ...prev.series,
            {
              sec: Math.round((prev.durationSeconds / totalSteps) * step),
              rps,
              avgMs,
              p95Ms,
              errors: errorsCount,
            },
          ],
        };
        upsertLoadTestLocal(updated);
        if (step >= totalSteps) {
          pushToast({ title: `Load test ${updated.id} completed`, variant: 'success' });
        }
        return updated;
      });
      setRunningStep(step >= totalSteps ? null : step);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [isRunning, runningStep, upsertLoadTestLocal, pushToast]);

  const onStartTest = async (values: LoadTestFormValues) => {
    if (isRunning) return;

    if (dataMode === 'live') {
      try {
        const created = await startLoadTest({
          ...values,
          projectId: selectedProjectId,
          environment,
        });
        upsertLoadTestLocal(created);
        setActiveRun(created);
        pushToast({ title: 'Load test queued on FastAPI backend', variant: 'success' });
      } catch (err) {
        pushToast({
          title: 'Could not start load test',
          description: normalizeApiError(err).message,
          variant: 'error',
        });
      }
      return;
    }

    // Demo-mode simulated execution (explicitly sandboxed; never sends network traffic to arbitrary targets)
    const runId = `LT-${nextRunNumber}`;
    setNextRunNumber((n) => n + 1);
    const initial: LoadTestRun = {
      id: runId,
      name: values.name,
      targetUrl: values.targetUrl,
      method: values.method,
      virtualUsers: values.virtualUsers,
      durationSeconds: values.durationSeconds,
      timeoutMs: values.timeoutMs,
      status: 'running',
      startedAt: new Date().toISOString(),
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      avgLatencyMs: 0,
      p50LatencyMs: 0,
      p95LatencyMs: 0,
      p99LatencyMs: 0,
      rps: 0,
      progressPercent: 5,
      series: [],
      environment,
      projectId: selectedProjectId,
    };

    upsertLoadTestLocal(initial);
    setActiveRun(initial);
    setRunningStep(0);
    pushToast({
      title: `Demo load test ${runId} started`,
      description: 'Simulated locally — no external HTTP requests are dispatched.',
      variant: 'info',
    });
  };

  const onStopTest = async () => {
    if (!activeRun || activeRun.status !== 'running') return;
    setRunningStep(null);
    if (dataMode === 'live') {
      try {
        const stopped = await stopLoadTest(activeRun.id);
        setActiveRun(stopped);
        upsertLoadTestLocal(stopped);
        pushToast({ title: 'Stop signal sent to backend', variant: 'info' });
      } catch (err) {
        pushToast({ title: 'Stop failed', description: normalizeApiError(err).message, variant: 'error' });
      }
      return;
    }
    const stopped: LoadTestRun = {
      ...activeRun,
      status: 'stopped',
      completedAt: new Date().toISOString(),
    };
    setActiveRun(stopped);
    upsertLoadTestLocal(stopped);
    pushToast({ title: `Load test ${activeRun.id} stopped`, variant: 'warning' });
  };

  const baselineRun = useMemo(
    () => loadTests.find((t) => t.id === compareBaselineId) || loadTests[0],
    [loadTests, compareBaselineId]
  );

  const comparisonData = useMemo(() => {
    if (!baselineRun || !activeRun) return [];
    return [
      { metric: 'Avg Latency', before: baselineRun.avgLatencyMs, after: activeRun.avgLatencyMs },
      { metric: 'P50 Latency', before: baselineRun.p50LatencyMs, after: activeRun.p50LatencyMs },
      { metric: 'P95 Latency', before: baselineRun.p95LatencyMs, after: activeRun.p95LatencyMs },
      { metric: 'P99 Latency', before: baselineRun.p99LatencyMs, after: activeRun.p99LatencyMs },
    ];
  }, [baselineRun, activeRun]);

  const inputClass =
    'w-full rounded-md border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none';

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Load Testing"
          subtitle="Configure synthetic traffic profiles, track live test progress, and compare latency before and after optimizations."
          actions={
            <button
              type="button"
              onClick={() => historyRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-border-subtle bg-surface-elevated text-text-primary hover:bg-surface-hover whitespace-nowrap"
            >
              <History className="w-3.5 h-3.5" />
              View History
            </button>
          }
        />

        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 flex items-start gap-2.5 text-xs text-text-secondary">
          <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p>
            Authorization notice: Live load tests are dispatched exclusively by your external FastAPI backend after target allowlist authorization. Demo Mode simulates execution locally without sending HTTP traffic.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Configuration Form */}
          <form
            noValidate
            onSubmit={handleSubmit(onStartTest)}
            className="xl:col-span-4 rounded-lg border border-border-subtle bg-surface p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-text-primary">Test Configuration</h2>

            <div>
              <label htmlFor="lt-name" className="block text-xs font-medium text-text-secondary mb-1">
                Test Name
              </label>
              <input id="lt-name" type="text" className={inputClass} {...register('name')} />
              {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="lt-url" className="block text-xs font-medium text-text-secondary mb-1">
                Target API URL
              </label>
              <input id="lt-url" type="url" className={`${inputClass} font-mono`} {...register('targetUrl')} />
              {errors.targetUrl && <p className="text-[11px] text-red-500 mt-1">{errors.targetUrl.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="lt-method" className="block text-xs font-medium text-text-secondary mb-1">
                  HTTP Method
                </label>
                <select id="lt-method" className={`${inputClass} font-mono`} {...register('method')}>
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="lt-vus" className="block text-xs font-medium text-text-secondary mb-1">
                  Virtual Users
                </label>
                <input
                  id="lt-vus"
                  type="number"
                  className={`${inputClass} font-mono tabular-nums`}
                  {...register('virtualUsers', { valueAsNumber: true })}
                />
                {errors.virtualUsers && <p className="text-[11px] text-red-500 mt-1">{errors.virtualUsers.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="lt-duration" className="block text-xs font-medium text-text-secondary mb-1">
                  Duration (sec)
                </label>
                <input
                  id="lt-duration"
                  type="number"
                  className={`${inputClass} font-mono tabular-nums`}
                  {...register('durationSeconds', { valueAsNumber: true })}
                />
                {errors.durationSeconds && <p className="text-[11px] text-red-500 mt-1">{errors.durationSeconds.message}</p>}
              </div>
              <div>
                <label htmlFor="lt-timeout" className="block text-xs font-medium text-text-secondary mb-1">
                  Timeout (ms)
                </label>
                <input
                  id="lt-timeout"
                  type="number"
                  className={`${inputClass} font-mono tabular-nums`}
                  {...register('timeoutMs', { valueAsNumber: true })}
                />
                {errors.timeoutMs && <p className="text-[11px] text-red-500 mt-1">{errors.timeoutMs.message}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="lt-headers" className="block text-xs font-medium text-text-secondary mb-1">
                Optional Request Headers (JSON)
              </label>
              <textarea
                id="lt-headers"
                rows={2}
                className={`${inputClass} font-mono`}
                {...register('headersJson')}
              />
              {errors.headersJson && <p className="text-[11px] text-red-500 mt-1">{errors.headersJson.message}</p>}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={isRunning}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                Start Test
              </button>
              <button
                type="button"
                onClick={onStopTest}
                disabled={!isRunning}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md border border-border-strong bg-surface-elevated text-text-primary text-xs font-medium hover:bg-surface-hover transition-colors disabled:opacity-40 whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5" />
                Stop Test
              </button>
            </div>
          </form>

          {/* Active Results & Charts */}
          <div className="xl:col-span-8 space-y-4">
            {activeRun && (
              <>
                <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-text-muted">{activeRun.id}</span>
                        <h2 className="text-sm font-semibold text-text-primary">{activeRun.name}</h2>
                      </div>
                      <p className="text-xs font-mono text-text-secondary mt-0.5">
                        {activeRun.method} {activeRun.targetUrl} · {activeRun.virtualUsers} VUs · {activeRun.durationSeconds}s
                      </p>
                    </div>
                    <span className="text-xs font-mono uppercase text-accent">
                      {activeRun.status} ({activeRun.progressPercent}%)
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className="h-full bg-accent transition-all duration-300"
                      style={{ width: `${activeRun.progressPercent}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    {[
                      { label: 'Total Requests', value: activeRun.totalRequests.toLocaleString('en-US') },
                      { label: 'Successful', value: activeRun.successfulRequests.toLocaleString('en-US') },
                      { label: 'Failed', value: activeRun.failedRequests.toLocaleString('en-US') },
                      { label: 'RPS', value: activeRun.rps.toFixed(1) },
                      { label: 'Avg Latency', value: `${activeRun.avgLatencyMs} ms` },
                      { label: 'P50 Latency', value: `${activeRun.p50LatencyMs} ms` },
                      { label: 'P95 Latency', value: `${activeRun.p95LatencyMs} ms` },
                      { label: 'P99 Latency', value: `${activeRun.p99LatencyMs} ms` },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded border border-border-subtle bg-surface-elevated px-3 py-2">
                        <p className="text-[11px] text-text-muted">{stat.label}</p>
                        <p className="text-sm font-semibold font-mono tabular-nums text-text-primary mt-0.5">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Performance Chart + Comparison */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-border-subtle bg-surface p-5">
                    <h3 className="text-sm font-semibold text-text-primary mb-3">Latency Over Test Window</h3>
                    <div className="h-[220px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={activeRun.series} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                          <XAxis dataKey="sec" tickFormatter={(v) => `${v}s`} tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}ms`} />
                          <Tooltip content={<ChartTooltip unit=" ms" />} />
                          <Line type="monotone" dataKey="avgMs" name="Avg" stroke="#3B82F6" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                          <Line type="monotone" dataKey="p95Ms" name="P95" stroke="#7C3AED" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-subtle bg-surface p-5">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="text-sm font-semibold text-text-primary">Before vs After</h3>
                      <select
                        aria-label="Select baseline test run"
                        value={compareBaselineId}
                        onChange={(e) => setCompareBaselineId(e.target.value)}
                        className="rounded border border-border-subtle bg-surface-elevated px-2 py-1 text-[11px] text-text-primary focus:outline-none max-w-[160px]"
                      >
                        {loadTests.map((t) => (
                          <option key={t.id} value={t.id}>
                            vs {t.id}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="h-[220px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={comparisonData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                          <XAxis dataKey="metric" tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}ms`} />
                          <Tooltip content={<ChartTooltip unit=" ms" />} />
                          <Bar dataKey="before" name={`Baseline (${baselineRun?.id})`} fill="#64748B" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                          <Bar dataKey="after" name={`Selected (${activeRun.id})`} fill="#3B82F6" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* History table */}
        <div ref={historyRef} className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-border-subtle">
            <h2 className="text-sm font-semibold text-text-primary">Test History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-[11px] font-medium text-text-muted">
                  <th className="px-4 py-2.5">Run ID</th>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Method</th>
                  <th className="px-3 py-2.5 text-right">VUs</th>
                  <th className="px-3 py-2.5 text-right">Avg</th>
                  <th className="px-3 py-2.5 text-right">P95</th>
                  <th className="px-3 py-2.5 text-right">RPS</th>
                  <th className="px-4 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loadTests.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setActiveRun(t)}
                    className={`cursor-pointer hover:bg-surface-hover transition-colors ${
                      activeRun?.id === t.id ? 'bg-accent/5' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-accent">{t.id}</td>
                    <td className="px-4 py-3 text-text-primary font-medium">{t.name}</td>
                    <td className="px-3 py-3"><MethodLabel method={t.method} /></td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-text-secondary">{t.virtualUsers}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-text-primary">{t.avgLatencyMs} ms</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-text-secondary">{t.p95LatencyMs} ms</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-text-secondary">{t.rps.toFixed(1)}</td>
                    <td className="px-4 py-3 text-right font-mono uppercase text-[11px] text-text-secondary">{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
