'use client';

import React, { useState } from 'react';
import { KeyRound, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useLoadMind } from '@/context/LoadMindContext';
import { alertThresholdSchema } from '@/lib/validators';
import { PageHeader } from '@/components/ui/Primitives';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export default function SettingsPage() {
  const {
    session,
    updateUserProfile,
    projects,
    addProjectLocal,
    apiKeys,
    createApiKeyRecordLocal,
    revokeApiKeyLocal,
    alertThresholds,
    updateAlertThreshold,
    dataMode,
    setDataMode,
    apiBaseUrl,
    updateApiBaseUrl,
    theme,
    setTheme,
    pushToast,
  } = useLoadMind();

  const [activeTab, setActiveTab] = useState<'profile' | 'projects' | 'keys' | 'monitoring' | 'notifications'>('profile');

  // Profile form state
  const [name, setName] = useState(session?.user.name || '');
  const [role, setRole] = useState(session?.user.role || '');
  const [organization, setOrganization] = useState(session?.user.organization || '');
  const [email, setEmail] = useState(session?.user.email || '');

  // Project creation
  const [projName, setProjName] = useState('');
  const [projRegion, setProjRegion] = useState('us-east-1');
  const [projDesc, setProjDesc] = useState('');

  // API Key creation metadata
  const [keyName, setKeyName] = useState('');
  const [keyScope, setKeyScope] = useState('ingest:metrics, read:endpoints');
  const [revokeId, setRevokeId] = useState<string | null>(null);

  // Backend URL
  const [backendUrlInput, setBackendUrlInput] = useState(apiBaseUrl);

  // Notification prefs
  const [notifPrefs, setNotifPrefs] = useState({
    criticalEmail: true,
    anomalyDigest: true,
    weeklyReport: false,
    slackWebhook: true,
  });

  const inputClass =
    'w-full rounded-md border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none';

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          subtitle="Manage profile details, projects, FastAPI backend connection, alert thresholds, and preferences."
        />

        <div className="flex items-center gap-1 p-1 rounded-lg border border-border-subtle bg-surface-elevated w-fit flex-wrap">
          {(
            [
              { id: 'profile', label: 'Profile & Theme' },
              { id: 'projects', label: 'Projects' },
              { id: 'keys', label: 'API Keys' },
              { id: 'monitoring', label: 'Monitoring & Alerts' },
              { id: 'notifications', label: 'Notifications' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={activeTab === tab.id}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-surface text-text-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateUserProfile({ name, role, organization, email });
                pushToast({ title: 'Profile settings saved', variant: 'success' });
              }}
              className="lg:col-span-7 rounded-lg border border-border-subtle bg-surface p-5 space-y-4"
            >
              <h2 className="text-sm font-semibold text-text-primary">Profile Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-name" className="block text-xs text-text-secondary mb-1">Full Name</label>
                  <input id="prof-name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="prof-role" className="block text-xs text-text-secondary mb-1">Role</label>
                  <input id="prof-role" value={role} onChange={(e) => setRole(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="prof-email" className="block text-xs text-text-secondary mb-1">Email</label>
                  <input id="prof-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="prof-org" className="block text-xs text-text-secondary mb-1">Organization</label>
                  <input id="prof-org" value={organization} onChange={(e) => setOrganization(e.target.value)} className={inputClass} />
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-white hover:bg-accent-hover transition-colors"
              >
                Save Profile
              </button>
            </form>

            <div className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-text-primary mb-2">Theme Preference</h2>
                <div className="flex items-center gap-2">
                  {(['dark', 'light'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setTheme(mode)}
                      aria-pressed={theme === mode}
                      className={`flex-1 py-2 text-xs font-medium rounded-md border capitalize transition-colors ${
                        theme === mode
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-border-subtle bg-surface-elevated text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {mode} Mode
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-border-subtle">
                <h2 className="text-sm font-semibold text-text-primary mb-2">Data Source Mode</h2>
                <p className="text-xs text-text-secondary mb-3">
                  Switch between isolated synthetic demo data and your external Python FastAPI backend.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDataMode('demo')}
                    className={`flex-1 py-2 text-xs font-medium rounded-md border transition-colors ${
                      dataMode === 'demo'
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-border-subtle bg-surface-elevated text-text-secondary'
                    }`}
                  >
                    Demo Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setDataMode('live')}
                    className={`flex-1 py-2 text-xs font-medium rounded-md border transition-colors ${
                      dataMode === 'live'
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-border-subtle bg-surface-elevated text-text-secondary'
                    }`}
                  >
                    Live FastAPI
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-lg border border-border-subtle bg-surface overflow-hidden">
              <div className="px-5 py-4 border-b border-border-subtle">
                <h2 className="text-sm font-semibold text-text-primary">Monitored Projects</h2>
              </div>
              <div className="divide-y divide-border-subtle">
                {projects.map((p) => (
                  <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-semibold text-text-primary">{p.name}</p>
                      <p className="text-text-secondary mt-0.5">{p.description}</p>
                    </div>
                    <span className="font-mono text-text-muted shrink-0">{p.region}</span>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!projName.trim()) return;
                addProjectLocal(projName.trim(), projRegion, projDesc.trim() || 'Backend service workspace');
                setProjName('');
                setProjDesc('');
                pushToast({ title: 'Project created (Demo Mode)', variant: 'success' });
              }}
              className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-text-primary">Add Project</h2>
              <div>
                <label htmlFor="proj-name" className="block text-xs text-text-secondary mb-1">Project Name</label>
                <input id="proj-name" value={projName} onChange={(e) => setProjName(e.target.value)} placeholder="Notifications API" className={inputClass} />
              </div>
              <div>
                <label htmlFor="proj-region" className="block text-xs text-text-secondary mb-1">Primary Region</label>
                <select id="proj-region" value={projRegion} onChange={(e) => setProjRegion(e.target.value)} className={inputClass}>
                  <option value="us-east-1">us-east-1</option>
                  <option value="us-west-2">us-west-2</option>
                  <option value="eu-central-1">eu-central-1</option>
                  <option value="ap-southeast-1">ap-southeast-1</option>
                </select>
              </div>
              <div>
                <label htmlFor="proj-desc" className="block text-xs text-text-secondary mb-1">Description</label>
                <input id="proj-desc" value={projDesc} onChange={(e) => setProjDesc(e.target.value)} placeholder="Transactional email & push workers" className={inputClass} />
              </div>
              <button
                type="submit"
                disabled={!projName.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-accent text-white hover:bg-accent-hover disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Project
              </button>
            </form>
          </div>
        )}

        {activeTab === 'keys' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-border-subtle bg-surface-elevated px-4 py-3 text-xs text-text-secondary flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <p>
                Security note: LoadMind never stores secret API credentials in browser localStorage or exposes raw keys after issuance. Only masked metadata prefixes are shown here.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!keyName.trim()) return;
                createApiKeyRecordLocal(keyName.trim(), keyScope);
                setKeyName('');
                pushToast({
                  title: 'Key metadata created (Demo Mode)',
                  description: 'In Live Mode, FastAPI returns the secret once over HTTPS.',
                  variant: 'success',
                });
              }}
              className="rounded-lg border border-border-subtle bg-surface p-5 flex flex-col sm:flex-row sm:items-end gap-3"
            >
              <div className="flex-1">
                <label htmlFor="key-name" className="block text-xs text-text-secondary mb-1">Key Label</label>
                <input id="key-name" value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="FastAPI Collector Agent" className={inputClass} />
              </div>
              <div className="flex-1">
                <label htmlFor="key-scope" className="block text-xs text-text-secondary mb-1">Scopes</label>
                <input id="key-scope" value={keyScope} onChange={(e) => setKeyScope(e.target.value)} className={`${inputClass} font-mono`} />
              </div>
              <button
                type="submit"
                disabled={!keyName.trim()}
                className="h-9 px-4 text-xs font-medium rounded-md bg-accent text-white hover:bg-accent-hover disabled:opacity-50 whitespace-nowrap"
              >
                Register Key
              </button>
            </form>

            <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] font-medium text-text-muted">
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-3 py-2.5">Prefix</th>
                    <th className="px-3 py-2.5">Scopes</th>
                    <th className="px-3 py-2.5">Last Used</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {apiKeys.map((k) => (
                    <tr key={k.id}>
                      <td className="px-4 py-3 font-medium text-text-primary">{k.name}</td>
                      <td className="px-3 py-3 font-mono text-text-secondary">{k.prefix}</td>
                      <td className="px-3 py-3 font-mono text-[11px] text-text-muted">{k.scope}</td>
                      <td className="px-3 py-3 text-text-secondary">{k.lastUsedAt}</td>
                      <td className="px-3 py-3 capitalize text-text-secondary">{k.status}</td>
                      <td className="px-4 py-3 text-right">
                        {k.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => setRevokeId(k.id)}
                            className="inline-flex items-center gap-1 text-red-500 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'monitoring' && (
          <div className="space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateApiBaseUrl(backendUrlInput);
                pushToast({
                  title: 'FastAPI base URL updated',
                  description: backendUrlInput,
                  variant: 'success',
                });
              }}
              className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-text-primary">FastAPI Backend Endpoint</h2>
              <p className="text-xs text-text-secondary">
                Configure the base URL used in Live API mode (matches NEXT_PUBLIC_API_BASE_URL / VITE_API_BASE_URL).
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
                <input
                  type="url"
                  aria-label="FastAPI Base URL"
                  value={backendUrlInput}
                  onChange={(e) => setBackendUrlInput(e.target.value)}
                  placeholder="http://localhost:8000"
                  className={`${inputClass} font-mono flex-1`}
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-white hover:bg-accent-hover whitespace-nowrap"
                >
                  Save URL
                </button>
              </div>
            </form>

            <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
              <div className="px-5 py-4 border-b border-border-subtle">
                <h2 className="text-sm font-semibold text-text-primary">Alert Thresholds</h2>
              </div>
              <div className="divide-y divide-border-subtle">
                {alertThresholds.map((thr) => (
                  <div key={thr.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <label className="flex items-center gap-2.5 font-medium text-text-primary">
                      <input
                        type="checkbox"
                        checked={thr.enabled}
                        onChange={(e) => updateAlertThreshold(thr.id, { enabled: e.target.checked })}
                        className="accent-accent w-4 h-4"
                      />
                      {thr.metric}
                    </label>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className="text-text-muted">Warn</span>
                      <input
                        type="number"
                        aria-label={`${thr.metric} warning threshold`}
                        value={thr.warning}
                        onChange={(e) => {
                          const w = Number(e.target.value);
                          const check = alertThresholdSchema.safeParse({ warning: w, critical: thr.critical });
                          if (check.success) updateAlertThreshold(thr.id, { warning: w });
                          else pushToast({ title: 'Invalid threshold', description: check.error.issues[0].message, variant: 'warning' });
                        }}
                        className="w-20 rounded border border-border-subtle bg-surface-elevated px-2 py-1 text-xs text-text-primary"
                      />
                      <span className="text-text-muted">Crit</span>
                      <input
                        type="number"
                        aria-label={`${thr.metric} critical threshold`}
                        value={thr.critical}
                        onChange={(e) => {
                          const c = Number(e.target.value);
                          const check = alertThresholdSchema.safeParse({ warning: thr.warning, critical: c });
                          if (check.success) updateAlertThreshold(thr.id, { critical: c });
                          else pushToast({ title: 'Invalid threshold', description: check.error.issues[0].message, variant: 'warning' });
                        }}
                        className="w-20 rounded border border-border-subtle bg-surface-elevated px-2 py-1 text-xs text-text-primary"
                      />
                      <span className="text-text-muted w-8">{thr.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="rounded-lg border border-border-subtle bg-surface p-5 max-w-2xl space-y-4">
            <h2 className="text-sm font-semibold text-text-primary">Notification Preferences</h2>
            {[
              { key: 'criticalEmail', title: 'Critical Incident Emails', desc: 'Send immediate email alerts for P1 outages and 5xx breaches.' },
              { key: 'anomalyDigest', title: 'Anomaly Drift Alerts', desc: 'Notify when endpoint latency deviates more than 2x from baseline.' },
              { key: 'slackWebhook', title: 'Slack Channel Forwarding', desc: 'Forward incident status changes via backend webhook integration.' },
              { key: 'weeklyReport', title: 'Weekly Performance Digest', desc: 'Summary of p95 trends and open optimization recommendations.' },
            ].map((item) => {
              const checked = notifPrefs[item.key as keyof typeof notifPrefs];
              return (
                <label key={item.key} className="flex items-start justify-between gap-4 py-2 border-b border-border-subtle last:border-b-0 cursor-pointer">
                  <div>
                    <p className="text-xs font-medium text-text-primary">{item.title}</p>
                    <p className="text-[11px] text-text-secondary mt-0.5">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      setNotifPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }));
                      pushToast({ title: 'Notification preference updated', variant: 'info' });
                    }}
                    className="accent-accent w-4 h-4 mt-0.5 shrink-0"
                  />
                </label>
              );
            })}
          </div>
        )}

        <ConfirmDialog
          open={Boolean(revokeId)}
          onClose={() => setRevokeId(null)}
          onConfirm={() => {
            if (revokeId) {
              revokeApiKeyLocal(revokeId);
              pushToast({ title: 'API key revoked', variant: 'success' });
            }
          }}
          title="Revoke API key?"
          description="Collectors using this key will immediately stop authenticating with the ingestion API."
          confirmLabel="Revoke Key"
          destructive
        />
      </div>
    </AppShell>
  );
}
