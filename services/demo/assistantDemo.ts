import type { AssistantStructuredResponse } from '@/types/loadmind';

/**
 * Demo-mode preview responses for the LoadMind Intelligence workspace.
 * Explicitly labeled as simulated preview output — never presented as a live LLM response.
 */
export function getDemoAssistantPreview(question: string): AssistantStructuredResponse {
  const q = question.toLowerCase();

  if (q.includes('database') || q.includes('sql') || q.includes('query')) {
    return {
      summary:
        'Demo preview: PostgreSQL contention centers on checkout order-item queries and pool saturation (148/200 active connections) during peak bursts.',
      observedMetrics: [
        { label: 'DB Pool Usage', value: '148 / 200', delta: '74% utilized' },
        { label: 'Checkout P95', value: '612 ms', delta: '+135% vs baseline' },
        { label: 'Lock Wait Events', value: '14', delta: 'last 15m window' },
      ],
      possibleCauses: [
        'Missing composite index on pending order rows causing wider row locks.',
        'External HTTP calls executed inside an open SQLAlchemy transaction boundary.',
        'Pool overflow spikes triggered by synchronous billing webhook retries.',
      ],
      evidence: [
        { id: 'ev_db1', label: 'Anomaly ANM-4092', metric: 'P95 Latency', value: '612 ms', href: '/anomalies/ANM-4092' },
        { id: 'ev_db2', label: 'Recommendation REC-303', metric: 'Pool Sizing', value: 'Open', href: '/recommendations' },
      ],
      recommendedActions: [
        'Run EXPLAIN (ANALYZE, BUFFERS) on the checkout transaction query in staging.',
        'Move outbound payment calls outside the DB transaction block.',
        'Evaluate PgBouncer in transaction pooling mode to reduce idle sessions.',
      ],
      isSimulated: true,
      sourceLabel: 'Demo Preview Response (connect FastAPI /api/assistant/chat for live AI)',
    };
  }

  if (q.includes('highest latency') || q.includes('slowest') || q.includes('endpoint')) {
    return {
      summary:
        'Demo preview: POST /api/v1/webhooks/billing has the highest average latency (892 ms, P95 2,150 ms), followed by POST /api/v1/orders/checkout (284 ms, P95 612 ms).',
      observedMetrics: [
        { label: 'POST /webhooks/billing', value: '892 ms avg', delta: '7.92% error rate' },
        { label: 'POST /orders/checkout', value: '284 ms avg', delta: '3.18% error rate' },
        { label: 'GET /catalog/search', value: '146 ms avg', delta: '0.65% error rate' },
      ],
      possibleCauses: [
        'Billing webhooks execute ledger reconciliation synchronously before acknowledging delivery.',
        'Checkout endpoint experiences intermittent lock contention during burst intervals.',
        'Catalog search shows elevated Redis cache misses from unnormalized query parameters.',
      ],
      evidence: [
        { id: 'ev_ep1', label: 'Webhook Endpoint', metric: 'P95', value: '2,150 ms', href: '/monitoring/ep_webhooks_stripe' },
        { id: 'ev_ep2', label: 'Checkout Endpoint', metric: 'P95', value: '612 ms', href: '/monitoring/ep_checkout' },
      ],
      recommendedActions: [
        'Prioritize async queue offloading for POST /api/v1/webhooks/billing.',
        'Review REC-304 composite indexing on checkout order items.',
      ],
      isSimulated: true,
      sourceLabel: 'Demo Preview Response (connect FastAPI /api/assistant/chat for live AI)',
    };
  }

  if (q.includes('anomal') || q.includes('unusual') || q.includes('traffic')) {
    return {
      summary:
        'Demo preview: Two critical anomalies are currently open in production — a 1,220% 5xx spike on billing webhooks (ANM-4089) and a 135.4% latency regression on checkout (ANM-4092).',
      observedMetrics: [
        { label: 'ANM-4089 Deviation', value: '+1,220%', delta: '7.92% vs 0.6% exp.' },
        { label: 'ANM-4092 Deviation', value: '+135.4%', delta: '612 ms vs 260 ms exp.' },
        { label: 'ANM-4084 Cache Miss', value: '41.5%', delta: '18% baseline' },
      ],
      possibleCauses: [
        'Retry amplification from upstream billing webhook timeouts.',
        'Unnormalized query string ordering fragmenting Redis search cache keys.',
      ],
      evidence: [
        { id: 'ev_an1', label: 'ANM-4089', metric: '5xx Rate', value: '7.92%', href: '/anomalies/ANM-4089' },
        { id: 'ev_an2', label: 'INC-2051', metric: 'Status', value: 'Investigating', href: '/incidents/INC-2051' },
      ],
      recommendedActions: [
        'Inspect active incident INC-2051 timeline and verify dead-letter queue retry backoff.',
        'Normalize cache keys on GET /api/v1/catalog/search.',
      ],
      isSimulated: true,
      sourceLabel: 'Demo Preview Response (connect FastAPI /api/assistant/chat for live AI)',
    };
  }

  return {
    summary:
      'Demo preview: Focus first on stabilizing POST /api/v1/webhooks/billing (INC-2051) and resolving PostgreSQL pool contention on POST /api/v1/orders/checkout (ANM-4092).',
    observedMetrics: [
      { label: 'Open Critical Incidents', value: '1', delta: 'INC-2051' },
      { label: 'Degraded Endpoints', value: '2', delta: 'billing & checkout' },
      { label: 'DB Pool Saturation', value: '74%', delta: '148 / 200 sessions' },
    ],
    possibleCauses: [
      'Synchronous webhook reconciliation exhausting worker concurrency.',
      'Lock waits on the orders table compounded by peak traffic bursts.',
      'Higher Redis cache miss rate pushing extra reads onto PostgreSQL replicas.',
    ],
    evidence: [
      { id: 'ev_g1', label: 'INC-2051', metric: 'Severity', value: 'Critical', href: '/incidents/INC-2051' },
      { id: 'ev_g2', label: 'ANM-4092', metric: 'Deviation', value: '+135.4%', href: '/anomalies/ANM-4092' },
      { id: 'ev_g3', label: 'Recommendations', metric: 'Pending', value: '3 high/critical', href: '/recommendations' },
    ],
    recommendedActions: [
      '1. Return HTTP 202 and enqueue billing webhooks asynchronously.',
      '2. Inspect slow transactions and lock waits on table "orders".',
      '3. Canonicalize Redis cache keys for catalog search.',
    ],
    isSimulated: true,
    sourceLabel: 'Demo Preview Response (connect FastAPI /api/assistant/chat for live AI)',
  };
}
