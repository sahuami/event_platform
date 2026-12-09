const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server');
const { pool, query } = require('../src/config/db');

let server;
let baseUrl;

async function apiRequest(path, { method = 'GET', token = null, body = null } = {}) {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: response.status, json, text };
}

describe('EventDesk API Integration Tests', () => {
  let org1Token = '';
  let org2EventId = null;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
  });

  it('returns health status', async () => {
    const res = await apiRequest('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
  });

  it('logs in seeded organization and enforces tenant isolation', async () => {
    const loginRes = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'org@techsphere.dev', password: 'Org@1234' },
    });
    assert.equal(loginRes.status, 200);
    org1Token = loginRes.json.data.token;
    assert.ok(org1Token);

    const rows = await query(
      "SELECT id FROM events WHERE slug = 'design-systems-roundtable' LIMIT 1"
    );
    org2EventId = rows[0].id;

    // Org 1 must be blocked from accessing Org 2's event on the server
    const forbiddenRes = await apiRequest(`/api/events/${org2EventId}`, {
      token: org1Token,
    });
    assert.equal(forbiddenRes.status, 403);
    assert.equal(forbiddenRes.json.success, false);
  });

  it('returns public event landing page and validates registration fields server-side', async () => {
    const publicRes = await apiRequest('/api/public/events/devsummit-2026');
    assert.equal(publicRes.status, 200);
    assert.equal(publicRes.json.data.event.slug, 'devsummit-2026');
    assert.ok(publicRes.json.data.tickets.length >= 1);

    const firstTicket = publicRes.json.data.tickets[0];

    // Missing required email and invalid payload should fail with 400
    const badReg = await apiRequest('/api/public/events/devsummit-2026/register', {
      method: 'POST',
      body: {
        ticket_category_id: firstTicket.id,
        responses: {
          full_name: 'Test User',
          email: 'not-an-email',
        },
      },
    });
    assert.equal(badReg.status, 400);
    assert.equal(badReg.json.success, false);
  });

  it('requires admin token for admin overview', async () => {
    const unauth = await apiRequest('/api/admin/overview');
    assert.equal(unauth.status, 401);

    // Org token must not work on admin routes
    const wrongRole = await apiRequest('/api/admin/overview', { token: org1Token });
    assert.equal(wrongRole.status, 401);
  });
});
