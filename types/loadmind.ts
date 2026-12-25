export type Environment = 'production' | 'development';
export type TimeRange = '15m' | '1h' | '24h' | '7d';
export type DataMode = 'demo' | 'live';
export type ThemeMode = 'dark' | 'light';
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type HealthStatus = 'healthy' | 'degraded' | 'down' | 'paused';
export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low';
export type AnomalyStatus = 'open' | 'investigating' | 'resolved';
export type IncidentStatus = 'open' | 'investigating' | 'resolved';
export type RecommendationStatus = 'open' | 'reviewed' | 'in_progress' | 'implemented' | 'dismissed';
export type DifficultyLevel = 'low' | 'medium' | 'high';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl: string;
  organization: string;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  region: string;
  description: string;
  activeEndpoints: number;
}

export interface MetricCardData {
  id: string;
  label: string;
  value: number | null;
  formattedValue: string;
  unit?: string;
  previousValue: string;
  changePercent: number;
  positiveDirection: 'up' | 'down';
  sparkline: { t: string; v: number }[];
  caption: string;
}

export interface TrafficPoint {
  time: string;
  total: number;
  success: number;
  failed: number;
  rps: number;
}

export interface LatencyPoint {
  time: string;
  avg: number;
  p50: number;
  p95: number;
  p99: number;
}

export interface ErrorRatePoint {
  time: string;
  errorRate: number;
  rate4xx: number;
  rate5xx: number;
}

export interface InfrastructureMetric {
  id: string;
  name: string;
  category: 'compute' | 'memory' | 'storage' | 'network' | 'database' | 'cache';
  current: number | null;
  max: number;
  unit: string;
  warningThreshold: number;
  criticalThreshold: number;
  unavailableReason?: string;
  history: { time: string; value: number | null }[];
  description: string;
}

export interface DashboardSummary {
  metrics: MetricCardData[];
  systemHealthNote: string;
  aiSummary: {
    observations: string[];
    issues: string[];
    recommendedActions: string[];
    generatedAt: string;
    isSimulated: boolean;
  };
  infrastructureSnapshot: {
    cpuPercent: number | null;
    memoryPercent: number | null;
    activeConnections: number | null;
    maxConnections: number;
    redisMemoryMb: number | null;
    redisMaxMb: number;
  };
}

export interface Endpoint {
  id: string;
  url: string;
  path: string;
  service: string;
  method: HttpMethod;
  status: HealthStatus;
  avgLatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  requestCount: number;
  errorRate: number;
  uptimePercent: number;
  lastChecked: string;
  monitoringEnabled: boolean;
  timeoutMs: number;
  expectedStatus: number;
  intervalSeconds: number;
  description?: string;
  environment: Environment;
  projectId: string;
}

export interface EndpointFailure {
  id: string;
  timestamp: string;
  statusCode: number;
  message: string;
  latencyMs: number;
  traceId: string;
}

export interface EndpointDetail extends Endpoint {
  latencyHistory: LatencyPoint[];
  volumeHistory: TrafficPoint[];
  statusDistribution: { code: string; count: number; label: string }[];
  recentFailures: EndpointFailure[];
  associatedIncidentIds: string[];
}

export interface AnalyticsData {
  rps: number;
  rpm: number;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  trafficSeries: TrafficPoint[];
  latencySeries: LatencyPoint[];
  errorSeries: ErrorRatePoint[];
  methodDistribution: { method: HttpMethod; count: number; percent: number }[];
  statusDistribution: { code: string; count: number; label: string }[];
  topEndpoints: { path: string; method: HttpMethod; requests: number; avgLatencyMs: number; errorRate: number }[];
}

export interface Anomaly {
  id: string;
  endpointId: string;
  endpointPath: string;
  service: string;
  metric: string;
  expectedValue: number;
  observedValue: number;
  unit: string;
  deviationPercent: number;
  severity: SeverityLevel;
  detectedAt: string;
  status: AnomalyStatus;
  summary: string;
  aiExplanation: string;
  relatedLogs: { timestamp: string; level: 'info' | 'warn' | 'error'; message: string }[];
  relatedIncidentId?: string;
  investigationSteps: string[];
  baselineSeries: { time: string; baseline: number; observed: number }[];
  projectId: string;
  environment: Environment;
}

export interface Recommendation {
  id: string;
  title: string;
  endpointId?: string;
  affectedEndpoint: string;
  service: string;
  category: 'Caching' | 'SQL Query' | 'Connection Pool' | 'API Payload' | 'Indexing' | 'Rate Limiting';
  problemDescription: string;
  evidence: string[];
  suggestedOptimization: string;
  expectedBenefit: string | null;
  benefitNote: string;
  difficulty: DifficultyLevel;
  priority: SeverityLevel;
  status: RecommendationStatus;
  createdAt: string;
  updatedAt: string;
  projectId: string;
}

export interface AssistantEvidence {
  id: string;
  label: string;
  metric: string;
  value: string;
  href?: string;
}

export interface AssistantStructuredResponse {
  summary: string;
  observedMetrics: { label: string; value: string; delta?: string }[];
  possibleCauses: string[];
  evidence: AssistantEvidence[];
  recommendedActions: string[];
  isSimulated: boolean;
  sourceLabel: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  structured?: AssistantStructuredResponse;
  error?: string;
}

export interface LoadTestConfig {
  name: string;
  targetUrl: string;
  method: HttpMethod;
  virtualUsers: number;
  durationSeconds: number;
  timeoutMs: number;
  headersJson?: string;
}

export interface LoadTestRun {
  id: string;
  name: string;
  targetUrl: string;
  method: HttpMethod;
  virtualUsers: number;
  durationSeconds: number;
  timeoutMs: number;
  status: 'running' | 'completed' | 'stopped' | 'failed';
  startedAt: string;
  completedAt?: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  avgLatencyMs: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  rps: number;
  progressPercent: number;
  series: { sec: number; rps: number; avgMs: number; p95Ms: number; errors: number }[];
  environment: Environment;
  projectId: string;
}

export interface IncidentTimelineEntry {
  id: string;
  timestamp: string;
  actor: string;
  type: 'detected' | 'status' | 'note' | 'resolved' | 'alert';
  content: string;
}

export interface Incident {
  id: string;
  title: string;
  severity: SeverityLevel;
  affectedService: string;
  affectedEndpoint: string;
  startedAt: string;
  resolvedAt?: string;
  durationMinutes: number;
  status: IncidentStatus;
  summary: string;
  aiInvestigationSummary: string;
  resolutionNotes?: string;
  relatedAnomalyIds: string[];
  metricsSnapshot: { label: string; before: string; during: string }[];
  timeline: IncidentTimelineEntry[];
  projectId: string;
  environment: Environment;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  prefix: string;
  scope: string;
  createdAt: string;
  lastUsedAt: string;
  status: 'active' | 'revoked';
}

export interface AlertThreshold {
  id: string;
  metric: string;
  warning: number;
  critical: number;
  unit: string;
  enabled: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: SeverityLevel | 'info';
  read: boolean;
  href: string;
}

export interface AuthSession {
  user: User;
  tokenType: 'demo-session' | 'bearer-memory';
  accessToken?: string;
}
