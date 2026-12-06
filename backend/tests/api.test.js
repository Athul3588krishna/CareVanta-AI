const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.AI_SERVICE_API_KEY = 'test_ai_key';

const app = require('../src/app');

describe('CareVanta AI Backend API', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /api/health returns 200 and service metadata', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.service, 'carevanta-ai-backend');
  });

  it('GET /api/non-existent returns 404 with consistent error format', async () => {
    const res = await fetch(`${baseUrl}/api/non-existent`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /Route not found/);
  });

  it('POST /api/auth/register rejects invalid payload with 400 validation errors', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'invalid-email', password: '123' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Validation failed');
    assert.ok(Array.isArray(body.errors) && body.errors.length >= 2);
  });

  it('Protected routes reject unauthenticated requests with 401', async () => {
    const protectedEndpoints = [
      '/api/auth/me',
      '/api/users',
      '/api/caretakers',
      '/api/assignments',
      '/api/medical-records/123',
      '/api/monitoring/events',
      '/api/monitoring/summary',
      '/api/alerts',
      '/api/notifications',
    ];

    for (const endpoint of protectedEndpoints) {
      const res = await fetch(`${baseUrl}${endpoint}`);
      assert.equal(res.status, 401, `Expected 401 for ${endpoint}`);
      const body = await res.json();
      assert.equal(body.success, false);
    }
  });

  it('POST /api/monitoring/events rejects invalid payload even with valid AI API key', async () => {
    const res = await fetch(`${baseUrl}/api/monitoring/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': 'test_ai_key',
      },
      body: JSON.stringify({ activityCategory: 'Unknown Category' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.message, 'Validation failed');
  });
});
