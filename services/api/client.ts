import axios, { AxiosError, AxiosInstance } from 'axios';

export const DEFAULT_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_VITE_API_BASE_URL ||
  'http://localhost:8000';

/**
 * Proposed integration contracts for the external Python FastAPI backend.
 * Update paths here if the backend routes evolve.
 */
export const API_ENDPOINTS = {
  auth: {
    register: '/api/auth/register',
    login: '/api/auth/login',
    logout: '/api/auth/logout',
    me: '/api/auth/me',
    forgotPassword: '/api/auth/forgot-password',
  },
  dashboard: {
    summary: '/api/dashboard/summary',
    traffic: '/api/dashboard/traffic',
    performance: '/api/dashboard/performance',
  },
  monitoring: {
    list: '/api/endpoints',
    detail: (id: string) => `/api/endpoints/${encodeURIComponent(id)}`,
  },
  analytics: {
    traffic: '/api/analytics/traffic',
    latency: '/api/analytics/latency',
    errors: '/api/analytics/errors',
  },
  infrastructure: {
    metrics: '/api/infrastructure/metrics',
  },
  anomalies: {
    list: '/api/anomalies',
    detail: (id: string) => `/api/anomalies/${encodeURIComponent(id)}`,
  },
  recommendations: {
    list: '/api/recommendations',
    detail: (id: string) => `/api/recommendations/${encodeURIComponent(id)}`,
  },
  assistant: {
    chat: '/api/assistant/chat',
  },
  loadTesting: {
    list: '/api/load-tests',
    detail: (id: string) => `/api/load-tests/${encodeURIComponent(id)}`,
    stop: (id: string) => `/api/load-tests/${encodeURIComponent(id)}/stop`,
  },
  incidents: {
    list: '/api/incidents',
    detail: (id: string) => `/api/incidents/${encodeURIComponent(id)}`,
  },
} as const;

export interface NormalizedApiError {
  status: number;
  message: string;
  detail?: string;
  isNetworkError: boolean;
}

// Keep access token strictly in memory; prefer HttpOnly cookies in production FastAPI deployments.
let memoryAccessToken: string | null = null;
let configuredBaseUrl: string = DEFAULT_API_BASE_URL;

export function setMemoryAccessToken(token: string | null): void {
  memoryAccessToken = token;
}

export function getMemoryAccessToken(): string | null {
  return memoryAccessToken;
}

export function setApiBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  configuredBaseUrl = cleaned || DEFAULT_API_BASE_URL;
  apiClient.defaults.baseURL = configuredBaseUrl;
}

export function getApiBaseUrl(): string {
  return configuredBaseUrl;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: configuredBaseUrl,
  timeout: 12000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  config.baseURL = configuredBaseUrl;
  if (memoryAccessToken) {
    config.headers.Authorization = `Bearer ${memoryAccessToken}`;
  }
  return config;
});

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ detail?: string; message?: string }>;
    if (!axiosErr.response) {
      return {
        status: 0,
        isNetworkError: true,
        message: `Unable to reach the FastAPI backend at ${configuredBaseUrl}.`,
        detail:
          'Verify the Python server is running with CORS configured for this origin, or switch back to Demo Mode.',
      };
    }
    const status = axiosErr.response.status;
    const serverMsg = axiosErr.response.data?.detail || axiosErr.response.data?.message;
    return {
      status,
      isNetworkError: false,
      message: serverMsg || `Backend request failed (${status}).`,
      detail: axiosErr.message,
    };
  }
  return {
    status: 0,
    isNetworkError: false,
    message: error instanceof Error ? error.message : 'An unexpected error occurred.',
  };
}
