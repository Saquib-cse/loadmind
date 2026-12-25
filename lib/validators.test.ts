import test from 'node:test';
import assert from 'node:assert/strict';
import {
  alertThresholdSchema,
  endpointSchema,
  loadTestSchema,
  loginSchema,
  registerSchema,
} from './validators';

test('endpointSchema accepts valid HTTPS endpoint and rejects invalid URLs', () => {
  const ok = endpointSchema.safeParse({
    url: 'https://api.loadmind.dev/v1/checkout',
    service: 'Checkout',
    method: 'POST',
    timeoutMs: 3000,
    expectedStatus: 201,
    intervalSeconds: 30,
    description: 'Primary checkout creation endpoint',
    monitoringEnabled: true,
  });
  assert.equal(ok.success, true);

  const badUrl = endpointSchema.safeParse({
    url: 'ftp://invalid-endpoint',
    service: 'Checkout',
    method: 'POST',
    timeoutMs: 3000,
    expectedStatus: 201,
    intervalSeconds: 30,
    monitoringEnabled: true,
  });
  assert.equal(badUrl.success, false);
});

test('loadTestSchema validates headers JSON and virtual user bounds', () => {
  const ok = loadTestSchema.safeParse({
    name: 'Checkout peak smoke',
    targetUrl: 'https://staging.loadmind.dev/api/orders',
    method: 'POST',
    virtualUsers: 50,
    durationSeconds: 60,
    timeoutMs: 5000,
    headersJson: '{"Content-Type":"application/json"}',
  });
  assert.equal(ok.success, true);

  const badHeaders = loadTestSchema.safeParse({
    name: 'Bad header test',
    targetUrl: 'https://staging.loadmind.dev/api/orders',
    method: 'GET',
    virtualUsers: 20,
    durationSeconds: 30,
    timeoutMs: 5000,
    headersJson: 'not-json',
  });
  assert.equal(badHeaders.success, false);
});

test('auth schemas enforce email format and password confirmation', () => {
  assert.equal(loginSchema.safeParse({ email: 'dev@loadmind.io', password: 'secret' }).success, true);
  assert.equal(loginSchema.safeParse({ email: 'bad', password: '123' }).success, false);

  const mismatch = registerSchema.safeParse({
    name: 'Alex Chen',
    organization: 'Acme',
    email: 'alex@acme.io',
    password: 'password123',
    confirmPassword: 'password456',
  });
  assert.equal(mismatch.success, false);
});

test('alertThresholdSchema requires critical > warning', () => {
  assert.equal(alertThresholdSchema.safeParse({ warning: 70, critical: 90 }).success, true);
  assert.equal(alertThresholdSchema.safeParse({ warning: 90, critical: 70 }).success, false);
});
