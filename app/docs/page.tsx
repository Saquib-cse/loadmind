'use client';

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, MethodLabel } from '@/components/ui/Primitives';
import type { HttpMethod } from '@/types/loadmind';

const CONTRACTS: { group: string; routes: { method: HttpMethod; path: string; desc: string }[] }[] = [
  {
    group: 'Authentication',
    routes: [
      { method: 'POST', path: '/api/auth/register', desc: 'Create user account and issue HttpOnly session or bearer token.' },
      { method: 'POST', path: '/api/auth/login', desc: 'Authenticate credentials against PostgreSQL user table.' },
      { method: 'GET', path: '/api/auth/me', desc: 'Return current authenticated user profile.' },
    ],
  },
  {
    group: 'Dashboard',
    routes: [
      { method: 'GET', path: '/api/dashboard/summary', desc: 'KPI cards, infrastructure snapshot, and AI summary block.' },
      { method: 'GET', path: '/api/dashboard/traffic', desc: 'Time-series total, success, failed, and RPS points.' },
      { method: 'GET', path: '/api/dashboard/performance', desc: 'Time-series Avg, P50, P95, and P99 latency percentiles.' },
    ],
  },
  {
    group: 'Monitoring',
    routes: [
      { method: 'GET', path: '/api/endpoints', desc: 'List registered endpoints scoped by project and environment.' },
      { method: 'POST', path: '/api/endpoints', desc: 'Register a new API endpoint for synthetic health checks.' },
      { method: 'GET', path: '/api/endpoints/{id}', desc: 'Detailed endpoint latency, volume, status distribution, and failures.' },
      { method: 'PUT', path: '/api/endpoints/{id}', desc: 'Update endpoint configuration or toggle monitoringEnabled.' },
      { method: 'DELETE', path: '/api/endpoints/{id}', desc: 'Remove an endpoint from monitoring.' },
    ],
  },
  {
    group: 'Analytics & Infrastructure',
    routes: [
      { method: 'GET', path: '/api/analytics/traffic', desc: 'Traffic volume time series filtered by range.' },
      { method: 'GET', path: '/api/analytics/latency', desc: 'Latency percentiles filtered by range.' },
      { method: 'GET', path: '/api/analytics/errors', desc: '4xx and 5xx error trend percentages.' },
      { method: 'GET', path: '/api/infrastructure/metrics', desc: 'CPU, memory, disk, network, PostgreSQL, and Redis metrics.' },
    ],
  },
  {
    group: 'Intelligence, Load Testing & Incidents',
    routes: [
      { method: 'GET', path: '/api/anomalies', desc: 'List detected baseline deviations and severities.' },
      { method: 'GET', path: '/api/anomalies/{id}', desc: 'Baseline chart, logs, AI explanation, and investigation steps.' },
      { method: 'GET', path: '/api/recommendations', desc: 'List evidence-backed optimization recommendations.' },
      { method: 'PATCH', path: '/api/recommendations/{id}', desc: 'Update status (reviewed, in_progress, implemented, dismissed).' },
      { method: 'POST', path: '/api/assistant/chat', desc: 'Submit investigation prompt and return structured AI response.' },
      { method: 'POST', path: '/api/load-tests', desc: 'Queue an authorized backend load test run.' },
      { method: 'GET', path: '/api/load-tests', desc: 'Retrieve historical and active load test runs.' },
      { method: 'GET', path: '/api/load-tests/{id}', desc: 'Poll status, latency percentiles, and throughput series.' },
      { method: 'GET', path: '/api/incidents', desc: 'List open, investigating, and resolved incidents.' },
      { method: 'GET', path: '/api/incidents/{id}', desc: 'Incident timeline, metrics snapshot, and linked anomalies.' },
      { method: 'PATCH', path: '/api/incidents/{id}', desc: 'Update incident status, add timeline note, or save resolution notes.' },
    ],
  },
];

export default function DocumentationPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Documentation"
          subtitle="Frontend-to-FastAPI integration architecture, environment configuration, and proposed API contracts."
        />

        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-text-primary">Environment Setup</h2>
          <p className="text-text-secondary leading-relaxed">
            Configure the external Python FastAPI backend URL via environment variables or inside Settings → Monitoring & Alerts. Switch between Demo Mode and Live API mode at any time from the sidebar footer.
          </p>
          <pre className="rounded-md border border-border-subtle bg-surface-elevated p-3.5 font-mono text-text-primary overflow-x-auto">
{`NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
# Vite-compatible alias:
VITE_API_BASE_URL=http://localhost:8000`}
          </pre>
        </div>

        <div className="space-y-4">
          {CONTRACTS.map((section) => (
            <div key={section.group} className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border-subtle">
                <h2 className="text-sm font-semibold text-text-primary">{section.group}</h2>
              </div>
              <div className="divide-y divide-border-subtle text-xs">
                {section.routes.map((route) => (
                  <div key={`${route.method}-${route.path}`} className="px-5 py-3 grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                    <div className="md:col-span-2">
                      <MethodLabel method={route.method} />
                    </div>
                    <div className="md:col-span-4 font-mono text-text-primary break-all">
                      {route.path}
                    </div>
                    <div className="md:col-span-6 text-text-secondary">
                      {route.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
