'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_API_BASE_URL,
  getApiBaseUrl,
  setApiBaseUrl,
  setMemoryAccessToken,
} from '@/services/api/client';
import {
  createEndpointFromInput,
  DEMO_PROJECTS,
  DEMO_USER,
  INITIAL_ALERT_THRESHOLDS,
  INITIAL_DEMO_ANOMALIES,
  INITIAL_DEMO_API_KEYS,
  INITIAL_DEMO_ENDPOINTS,
  INITIAL_DEMO_INCIDENTS,
  INITIAL_DEMO_LOAD_TESTS,
  INITIAL_DEMO_NOTIFICATIONS,
  INITIAL_DEMO_RECOMMENDATIONS,
} from '@/services/demo/demoData';
import type {
  AlertThreshold,
  Anomaly,
  ApiKeyRecord,
  AuthSession,
  DataMode,
  Endpoint,
  Environment,
  HttpMethod,
  Incident,
  IncidentStatus,
  LoadTestRun,
  NotificationItem,
  Project,
  Recommendation,
  RecommendationStatus,
  ThemeMode,
  TimeRange,
  User,
} from '@/types/loadmind';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

interface LoadMindContextValue {
  // Preferences & mode
  dataMode: DataMode;
  setDataMode: (mode: DataMode) => void;
  apiBaseUrl: string;
  updateApiBaseUrl: (url: string) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  environment: Environment;
  setEnvironment: (env: Environment) => void;
  timeRange: TimeRange;
  setTimeRange: (range: TimeRange) => void;
  projects: Project[];
  selectedProjectId: string;
  selectedProject: Project;
  setSelectedProjectId: (id: string) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;

  // Auth session (no secret API keys persisted in localStorage)
  session: AuthSession | null;
  isAuthenticated: boolean;
  loginDemo: (overrides?: Partial<User>) => void;
  setLiveSession: (session: AuthSession) => void;
  logout: () => void;
  updateUserProfile: (patch: Partial<Pick<User, 'name' | 'role' | 'organization' | 'email'>>) => void;

  // Demo workspace state (isolated from live API calls)
  endpoints: Endpoint[];
  addEndpoint: (input: {
    url: string;
    service: string;
    method: HttpMethod;
    timeoutMs: number;
    expectedStatus: number;
    intervalSeconds: number;
    description?: string;
    monitoringEnabled: boolean;
  }) => Endpoint;
  updateEndpointLocal: (id: string, patch: Partial<Endpoint>) => void;
  deleteEndpointLocal: (id: string) => void;

  anomalies: Anomaly[];
  updateAnomalyStatus: (id: string, status: Anomaly['status']) => void;

  recommendations: Recommendation[];
  updateRecommendationStatusLocal: (id: string, status: RecommendationStatus) => void;

  incidents: Incident[];
  updateIncidentLocal: (
    id: string,
    patch: { status?: IncidentStatus; note?: string; resolutionNotes?: string }
  ) => void;

  loadTests: LoadTestRun[];
  upsertLoadTestLocal: (run: LoadTestRun) => void;

  apiKeys: ApiKeyRecord[];
  revokeApiKeyLocal: (id: string) => void;
  createApiKeyRecordLocal: (name: string, scope: string) => ApiKeyRecord;

  alertThresholds: AlertThreshold[];
  updateAlertThreshold: (id: string, patch: Partial<AlertThreshold>) => void;

  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;

  // Project creation
  addProjectLocal: (name: string, region: string, description: string) => Project;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const LoadMindContext = createContext<LoadMindContextValue | null>(null);

export function LoadMindProvider({ children }: { children: React.ReactNode }) {
  const [dataMode, setDataModeState] = useState<DataMode>('demo');
  const [apiBaseUrl, setApiBaseUrlState] = useState<string>(DEFAULT_API_BASE_URL);
  const [theme, setThemeState] = useState<ThemeMode>('dark');
  const [environment, setEnvironment] = useState<Environment>('production');
  const [timeRange, setTimeRange] = useState<TimeRange>('24h');
  const [projects, setProjects] = useState<Project[]>(DEMO_PROJECTS);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(DEMO_PROJECTS[0].id);
  const [globalSearch, setGlobalSearch] = useState('');

  // Initialize authenticated in Demo Mode so the dashboard loads immediately.
  const [session, setSession] = useState<AuthSession | null>({
    user: DEMO_USER,
    tokenType: 'demo-session',
  });

  const [endpoints, setEndpoints] = useState<Endpoint[]>(INITIAL_DEMO_ENDPOINTS);
  const [anomalies, setAnomalies] = useState<Anomaly[]>(INITIAL_DEMO_ANOMALIES);
  const [recommendations, setRecommendations] = useState<Recommendation[]>(INITIAL_DEMO_RECOMMENDATIONS);
  const [incidents, setIncidents] = useState<Incident[]>(INITIAL_DEMO_INCIDENTS);
  const [loadTests, setLoadTests] = useState<LoadTestRun[]>(INITIAL_DEMO_LOAD_TESTS);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>(INITIAL_DEMO_API_KEYS);
  const [alertThresholds, setAlertThresholds] = useState<AlertThreshold[]>(INITIAL_ALERT_THRESHOLDS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_DEMO_NOTIFICATIONS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Restore non-sensitive UI preferences (theme, backend URL) only.
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedTheme = window.localStorage.getItem('loadmind_theme');
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setThemeState(savedTheme);
        }
        const savedUrl = window.localStorage.getItem('loadmind_api_url');
        if (savedUrl && savedUrl.startsWith('http')) {
          setApiBaseUrl(savedUrl);
          setApiBaseUrlState(getApiBaseUrl());
        }
      } catch {
        // Ignore storage access errors in restricted frames.
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('loadmind_theme', theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const updateApiBaseUrl = useCallback((url: string) => {
    setApiBaseUrl(url);
    const cleaned = getApiBaseUrl();
    setApiBaseUrlState(cleaned);
    try {
      window.localStorage.setItem('loadmind_api_url', cleaned);
    } catch {
      // Ignore
    }
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const setDataMode = useCallback(
    (mode: DataMode) => {
      setDataModeState(mode);
      pushToast({
        title: mode === 'demo' ? 'Switched to Demo Mode' : 'Switched to Live API Mode',
        description:
          mode === 'demo'
            ? 'Displaying isolated synthetic monitoring data.'
            : `Calling FastAPI backend at ${getApiBaseUrl()}.`,
        variant: 'info',
      });
    },
    [pushToast]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0],
    [projects, selectedProjectId]
  );

  const loginDemo = useCallback((overrides?: Partial<User>) => {
    setMemoryAccessToken(null);
    setSession({
      user: { ...DEMO_USER, ...overrides },
      tokenType: 'demo-session',
    });
  }, []);

  const setLiveSession = useCallback((next: AuthSession) => {
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    setMemoryAccessToken(null);
    setSession(null);
  }, []);

  const updateUserProfile = useCallback(
    (patch: Partial<Pick<User, 'name' | 'role' | 'organization' | 'email'>>) => {
      setSession((prev) => (prev ? { ...prev, user: { ...prev.user, ...patch } } : prev));
    },
    []
  );

  const addEndpoint = useCallback(
    (input: {
      url: string;
      service: string;
      method: HttpMethod;
      timeoutMs: number;
      expectedStatus: number;
      intervalSeconds: number;
      description?: string;
      monitoringEnabled: boolean;
    }) => {
      const created = createEndpointFromInput(input, selectedProjectId, environment);
      setEndpoints((prev) => [created, ...prev]);
      return created;
    },
    [environment, selectedProjectId]
  );

  const updateEndpointLocal = useCallback((id: string, patch: Partial<Endpoint>) => {
    setEndpoints((prev) =>
      prev.map((ep) => {
        if (ep.id !== id) return ep;
        const merged = { ...ep, ...patch };
        if (patch.monitoringEnabled === false) merged.status = 'paused';
        else if (patch.monitoringEnabled === true && ep.status === 'paused') merged.status = 'healthy';
        return merged;
      })
    );
  }, []);

  const deleteEndpointLocal = useCallback((id: string) => {
    setEndpoints((prev) => prev.filter((ep) => ep.id !== id));
  }, []);

  const updateAnomalyStatus = useCallback((id: string, status: Anomaly['status']) => {
    setAnomalies((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  }, []);

  const updateRecommendationStatusLocal = useCallback((id: string, status: RecommendationStatus) => {
    const now = new Date().toISOString();
    setRecommendations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status, updatedAt: now } : r))
    );
  }, []);

  const updateIncidentLocal = useCallback(
    (id: string, patch: { status?: IncidentStatus; note?: string; resolutionNotes?: string }) => {
      const actor = session?.user.name || 'Developer';
      const now = new Date().toISOString();
      setIncidents((prev) =>
        prev.map((inc) => {
          if (inc.id !== id) return inc;
          const nextTimeline = [...inc.timeline];
          if (patch.status && patch.status !== inc.status) {
            nextTimeline.push({
              id: `tl_${Date.now()}_s`,
              timestamp: now,
              actor,
              type: patch.status === 'resolved' ? 'resolved' : 'status',
              content: `Status updated from ${inc.status} to ${patch.status}.`,
            });
          }
          if (patch.note && patch.note.trim()) {
            nextTimeline.push({
              id: `tl_${Date.now()}_n`,
              timestamp: now,
              actor,
              type: 'note',
              content: patch.note.trim(),
            });
          }
          return {
            ...inc,
            status: patch.status ?? inc.status,
            resolutionNotes: patch.resolutionNotes ?? inc.resolutionNotes,
            resolvedAt: patch.status === 'resolved' ? now : inc.resolvedAt,
            timeline: nextTimeline,
          };
        })
      );
    },
    [session]
  );

  const upsertLoadTestLocal = useCallback((run: LoadTestRun) => {
    setLoadTests((prev) => {
      const exists = prev.some((item) => item.id === run.id);
      if (!exists) return [run, ...prev];
      return prev.map((item) => (item.id === run.id ? run : item));
    });
  }, []);

  const revokeApiKeyLocal = useCallback((id: string) => {
    setApiKeys((prev) => prev.map((k) => (k.id === id ? { ...k, status: 'revoked' } : k)));
  }, []);

  const createApiKeyRecordLocal = useCallback((name: string, scope: string): ApiKeyRecord => {
    const suffix = Math.random().toString(16).slice(2, 6);
    const created: ApiKeyRecord = {
      id: `key_${Date.now().toString(36)}`,
      name,
      prefix: `lm_demo_••••${suffix}`,
      scope,
      createdAt: new Date().toISOString().slice(0, 10),
      lastUsedAt: 'Never',
      status: 'active',
    };
    setApiKeys((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateAlertThreshold = useCallback((id: string, patch: Partial<AlertThreshold>) => {
    setAlertThresholds((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const addProjectLocal = useCallback((name: string, region: string, description: string): Project => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const created: Project = {
      id: `proj_${Date.now().toString(36)}`,
      name,
      slug: slug || 'service',
      region,
      description,
      activeEndpoints: 0,
    };
    setProjects((prev) => [...prev, created]);
    return created;
  }, []);

  const value = useMemo<LoadMindContextValue>(
    () => ({
      dataMode,
      setDataMode,
      apiBaseUrl,
      updateApiBaseUrl,
      theme,
      setTheme,
      environment,
      setEnvironment,
      timeRange,
      setTimeRange,
      projects,
      selectedProjectId,
      selectedProject,
      setSelectedProjectId,
      globalSearch,
      setGlobalSearch,
      session,
      isAuthenticated: Boolean(session),
      loginDemo,
      setLiveSession,
      logout,
      updateUserProfile,
      endpoints,
      addEndpoint,
      updateEndpointLocal,
      deleteEndpointLocal,
      anomalies,
      updateAnomalyStatus,
      recommendations,
      updateRecommendationStatusLocal,
      incidents,
      updateIncidentLocal,
      loadTests,
      upsertLoadTestLocal,
      apiKeys,
      revokeApiKeyLocal,
      createApiKeyRecordLocal,
      alertThresholds,
      updateAlertThreshold,
      notifications,
      markAllNotificationsRead,
      markNotificationRead,
      addProjectLocal,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      dataMode,
      setDataMode,
      apiBaseUrl,
      updateApiBaseUrl,
      theme,
      setTheme,
      environment,
      timeRange,
      projects,
      selectedProjectId,
      selectedProject,
      globalSearch,
      session,
      loginDemo,
      setLiveSession,
      logout,
      updateUserProfile,
      endpoints,
      addEndpoint,
      updateEndpointLocal,
      deleteEndpointLocal,
      anomalies,
      updateAnomalyStatus,
      recommendations,
      updateRecommendationStatusLocal,
      incidents,
      updateIncidentLocal,
      loadTests,
      upsertLoadTestLocal,
      apiKeys,
      revokeApiKeyLocal,
      createApiKeyRecordLocal,
      alertThresholds,
      updateAlertThreshold,
      notifications,
      markAllNotificationsRead,
      markNotificationRead,
      addProjectLocal,
      toasts,
      pushToast,
      dismissToast,
    ]
  );

  return <LoadMindContext.Provider value={value}>{children}</LoadMindContext.Provider>;
}

export function useLoadMind() {
  const ctx = useContext(LoadMindContext);
  if (!ctx) throw new Error('useLoadMind must be used inside LoadMindProvider');
  return ctx;
}
