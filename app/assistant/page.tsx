'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Plus,
  Send,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { sendAssistantMessage } from '@/services/api/assistant';
import { normalizeApiError } from '@/services/api/client';
import { getDemoAssistantPreview } from '@/services/demo/assistantDemo';
import { PageHeader } from '@/components/ui/Primitives';
import type { AssistantMessage } from '@/types/loadmind';

const SUGGESTED_QUESTIONS = [
  'Why is my API response time increasing?',
  'Which endpoint has the highest latency?',
  'Explain the latest performance anomaly.',
  'How can I optimize database queries?',
  'Identify unusual traffic patterns.',
  'What should I optimize first?',
];

export default function AssistantPage() {
  const { dataMode, selectedProjectId, environment, timeRange, apiBaseUrl, pushToast } =
    useLoadMind();

  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'msg_init',
      role: 'assistant',
      content: 'Initial workspace snapshot',
      timestamp: '2026-12-25T03:29:00Z',
      structured: {
        summary:
          dataMode === 'demo'
            ? 'Demo preview ready. Ask about latency regressions, database contention, anomalies, or endpoint priorities. Switch to Live API mode to route prompts to your FastAPI /api/assistant/chat endpoint.'
            : `Connected to live endpoint ${apiBaseUrl}/api/assistant/chat.`,
        observedMetrics: [
          { label: 'Active Environment', value: environment },
          { label: 'Time Window', value: timeRange },
          { label: 'Mode', value: dataMode === 'demo' ? 'Demo Preview' : 'Live FastAPI' },
        ],
        possibleCauses: [],
        evidence: [],
        recommendedActions: [],
        isSimulated: dataMode === 'demo',
        sourceLabel:
          dataMode === 'demo'
            ? 'Demo Preview Workspace (no external LLM call made)'
            : `Live Backend: ${apiBaseUrl}/api/assistant/chat`,
      },
    },
  ]);

  const [historyPrompts, setHistoryPrompts] = useState<string[]>([
    'Checkout P95 latency investigation',
    'Billing webhook timeout analysis',
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(1);

  const nextMsgId = (prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}_${msgCounterRef.current}`;
  };

  const handleCopy = async (msg: AssistantMessage) => {
    const s = msg.structured;
    const text = s
      ? [
          `Summary: ${s.summary}`,
          s.observedMetrics.length
            ? `\nObserved Metrics:\n${s.observedMetrics.map((m) => `- ${m.label}: ${m.value}${m.delta ? ` (${m.delta})` : ''}`).join('\n')}`
            : '',
          s.possibleCauses.length
            ? `\nPossible Causes:\n${s.possibleCauses.map((c) => `- ${c}`).join('\n')}`
            : '',
          s.recommendedActions.length
            ? `\nRecommended Actions:\n${s.recommendedActions.map((a) => `- ${a}`).join('\n')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      : msg.content;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msg.id);
      pushToast({ title: 'Response copied to clipboard', variant: 'success' });
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      pushToast({ title: 'Clipboard permission denied', variant: 'warning' });
    }
  };

  const submitPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const nowIso = new Date().toISOString();
    const userMsg: AssistantMessage = {
      id: nextMsgId('u'),
      role: 'user',
      content: trimmed,
      timestamp: nowIso,
    };
    setMessages((prev) => [...prev, userMsg]);
    setHistoryPrompts((prev) => (prev.includes(trimmed) ? prev : [trimmed, ...prev.slice(0, 9)]));
    setInput('');
    setLoading(true);

    try {
      if (dataMode === 'live') {
        const response = await sendAssistantMessage({
          message: trimmed,
          projectId: selectedProjectId,
          environment,
          range: timeRange,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId('a'),
            role: 'assistant',
            content: response.summary,
            timestamp: new Date().toISOString(),
            structured: { ...response, isSimulated: false },
          },
        ]);
      } else {
        // Explicit deterministic preview strictly inside Demo Mode
        await new Promise((r) => setTimeout(r, 450));
        const preview = getDemoAssistantPreview(trimmed);
        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId('a'),
            role: 'assistant',
            content: preview.summary,
            timestamp: new Date().toISOString(),
            structured: preview,
          },
        ]);
      }
    } catch (err) {
      const norm = normalizeApiError(err);
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId('err'),
          role: 'assistant',
          content: '',
          timestamp: new Date().toISOString(),
          error: `${norm.message} ${norm.detail || ''}`.trim(),
        },
      ]);
    } finally {
      setLoading(false);
      window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  };

  const resetThread = () => {
    setMessages([
      {
        id: `init_${Date.now()}`,
        role: 'assistant',
        content: 'New investigation started',
        timestamp: new Date().toISOString(),
        structured: {
          summary: 'New investigation thread started. Select a suggested prompt or describe a backend issue.',
          observedMetrics: [
            { label: 'Environment', value: environment },
            { label: 'Window', value: timeRange },
            { label: 'Mode', value: dataMode === 'demo' ? 'Demo Preview' : 'Live FastAPI' },
          ],
          possibleCauses: [],
          evidence: [],
          recommendedActions: [],
          isSimulated: dataMode === 'demo',
          sourceLabel:
            dataMode === 'demo'
              ? 'Demo Preview Workspace'
              : `Live Backend: ${apiBaseUrl}/api/assistant/chat`,
        },
      },
    ]);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="LoadMind Intelligence"
          subtitle="Understand your backend performance with AI-powered investigation."
          actions={
            <button
              type="button"
              onClick={resetThread}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-border-subtle bg-surface-elevated text-text-primary hover:bg-surface-hover transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Investigation
            </button>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* History & Suggestions column */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-lg border border-border-subtle bg-surface p-4">
              <h2 className="text-xs font-semibold text-text-primary mb-3">Suggested Questions</h2>
              <div className="space-y-1.5">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => submitPrompt(q)}
                    disabled={loading}
                    className="w-full text-left px-3 py-2 rounded-md border border-border-subtle bg-surface-elevated hover:border-border-strong hover:bg-surface-hover text-xs text-text-secondary hover:text-text-primary transition-colors disabled:opacity-60"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-border-subtle bg-surface p-4">
              <h2 className="text-xs font-semibold text-text-primary mb-2.5">Recent Investigations</h2>
              <ul className="space-y-1">
                {historyPrompts.map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => submitPrompt(item)}
                      className="w-full text-left px-2 py-1.5 rounded text-xs text-text-secondary hover:text-text-primary hover:bg-surface-hover truncate transition-colors"
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Investigation Thread */}
          <div className="lg:col-span-8 flex flex-col rounded-lg border border-border-subtle bg-surface min-h-[560px]">
            <div className="flex-1 p-5 space-y-5 overflow-y-auto max-h-[620px]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[85%] rounded-lg bg-accent text-white px-4 py-2.5 text-sm">
                      {msg.content}
                    </div>
                  ) : msg.error ? (
                    <div
                      className="w-full rounded-lg border border-red-500/40 bg-red-500/5 p-4 text-xs text-text-primary flex items-start gap-3"
                      role="alert"
                    >
                      <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-red-400">Live assistant request failed</p>
                        <p className="text-text-secondary mt-1 leading-relaxed">{msg.error}</p>
                      </div>
                    </div>
                  ) : (
                    msg.structured && (
                      <div className="w-full rounded-lg border border-border-subtle bg-surface-elevated p-4 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[11px] font-mono text-text-muted">
                            {msg.structured.sourceLabel}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg)}
                            aria-label="Copy response"
                            className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-text-primary transition-colors shrink-0"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>

                        <div>
                          <h3 className="text-xs font-semibold text-text-muted mb-1">Summary</h3>
                          <p className="text-sm text-text-primary leading-relaxed">
                            {msg.structured.summary}
                          </p>
                        </div>

                        {msg.structured.observedMetrics.length > 0 && (
                          <div>
                            <h3 className="text-xs font-semibold text-text-muted mb-2">Observed Metrics</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 border-y border-border-subtle divide-y sm:divide-y-0 sm:divide-x divide-border-subtle py-2.5">
                              {msg.structured.observedMetrics.map((m) => (
                                <div key={m.label} className="py-1.5 sm:py-0 sm:px-3 first:sm:pl-0 last:sm:pr-0">
                                  <p className="text-[11px] text-text-muted">{m.label}</p>
                                  <p className="text-sm font-semibold font-mono tabular-nums text-text-primary mt-0.5">
                                    {m.value}
                                  </p>
                                  {m.delta && (
                                    <p className="text-[11px] font-mono text-text-secondary mt-0.5">
                                      {m.delta}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.structured.possibleCauses.length > 0 && (
                          <div>
                            <h3 className="text-xs font-semibold text-text-muted mb-1.5">Possible Causes</h3>
                            <ul className="space-y-1 text-xs text-text-secondary leading-relaxed list-disc pl-4">
                              {msg.structured.possibleCauses.map((c, idx) => (
                                <li key={idx}>{c}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {msg.structured.evidence.length > 0 && (
                          <div>
                            <h3 className="text-xs font-semibold text-text-muted mb-1.5">Supporting Evidence</h3>
                            <div className="divide-y divide-border-subtle border-y border-border-subtle">
                              {msg.structured.evidence.map((ev) => (
                                <div key={ev.id} className="flex items-center justify-between py-2 text-xs">
                                  <span className="text-text-primary font-medium">{ev.label}</span>
                                  <div className="flex items-center gap-3">
                                    <span className="font-mono text-text-secondary">
                                      {ev.metric}: {ev.value}
                                    </span>
                                    {ev.href && (
                                      <Link
                                        href={ev.href}
                                        className="inline-flex items-center gap-0.5 text-accent hover:underline"
                                      >
                                        Open
                                        <ArrowUpRight className="w-3 h-3" />
                                      </Link>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.structured.recommendedActions.length > 0 && (
                          <div>
                            <h3 className="text-xs font-semibold text-text-muted mb-1.5">Recommended Actions</h3>
                            <ul className="space-y-1 text-xs text-text-primary leading-relaxed list-disc pl-4">
                              {msg.structured.recommendedActions.map((a, idx) => (
                                <li key={idx}>{a}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-text-secondary px-2">
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  {dataMode === 'live'
                    ? 'Querying FastAPI /api/assistant/chat...'
                    : 'Generating demo preview analysis...'}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitPrompt(input);
              }}
              className="border-t border-border-subtle p-3.5 flex items-center gap-2.5"
            >
              <label htmlFor="assistant-input" className="sr-only">
                Ask LoadMind Intelligence
              </label>
              <input
                id="assistant-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about latency spikes, slow queries, or active anomalies..."
                className="flex-1 h-10 px-3.5 rounded-md border border-border-subtle bg-surface-elevated text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                Investigate
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
