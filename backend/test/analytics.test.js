// backend/test/analytics.test.js

const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const app = require('../src/app');

let server;
let port;
let token;

// Helper to make HTTP requests programmatically
const makeRequest = (method, path, authToken = null, payload = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: port,
      path: `/api/v1/analytics${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };
    if (authToken) {
      options.headers['Authorization'] = `Bearer ${authToken}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            data: JSON.parse(body)
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            data: body
          });
        }
      });
    });

    req.on('error', (err) => reject(err));
    if (payload) {
      req.write(JSON.stringify(payload));
    }
    req.end();
  });
};

// Start the server and login before running tests
test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  port = server.address().port;
  console.log(`Test server running on port ${port}`);

  // Authenticate admin user
  const testPassword = process.env.TEST_USER_PASSWORD || 'Pulse123!';
  const payload = JSON.stringify({
    email: 'admin@factorypulse.com',
    password: testPassword
  });
  const options = {
    hostname: 'localhost',
    port: port,
    path: '/api/v1/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload)
    }
  };

  await new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        const parsed = JSON.parse(body);
        token = parsed.data.token;
        resolve();
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
});

test.after(() => {
  server.close();
});

// ==========================================
// 1. AUTHENTICATION TESTS
// ==========================================
test('Authentication: unauthenticated request -> 401', async () => {
  const res = await makeRequest('GET', '/kpis/fleet', null);
  assert.strictEqual(res.statusCode, 401);
  assert.strictEqual(res.data.success, false);
});

test('Authentication: authenticated request -> allowed', async () => {
  const res = await makeRequest('GET', '/kpis/fleet', token);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.data.success, true);
});

// ==========================================
// 2. VALIDATION TESTS
// ==========================================
test('Validation: invalid machineId -> 400', async () => {
  const res = await makeRequest('GET', '/kpis/machines/invalid$id', token);
  assert.strictEqual(res.statusCode, 400);
  assert.strictEqual(res.data.success, false);
});

test('Validation: invalid page parameter -> 400', async () => {
  const res = await makeRequest('GET', '/kpis/machines?page=abc', token);
  assert.strictEqual(res.statusCode, 400);
});

test('Validation: invalid limit parameter -> 400', async () => {
  const res = await makeRequest('GET', '/kpis/machines?limit=-5', token);
  assert.strictEqual(res.statusCode, 400);
});

test('Validation: limit greater than 100 -> 400', async () => {
  const res = await makeRequest('GET', '/kpis/machines?limit=150', token);
  assert.strictEqual(res.statusCode, 400);
});

test('Validation: invalid ISO date format -> 400', async () => {
  const res = await makeRequest('GET', '/anomalies?startDate=2026/08/01', token);
  assert.strictEqual(res.statusCode, 400);
});

test('Validation: startDate later than endDate -> 400', async () => {
  const res = await makeRequest('GET', '/anomalies?startDate=2026-08-05&endDate=2026-08-01', token);
  assert.strictEqual(res.statusCode, 400);
});

test('Validation: invalid severity -> 400', async () => {
  const res = await makeRequest('GET', '/anomalies?severity=Severe', token);
  assert.strictEqual(res.statusCode, 400);
});

test('Validation: invalid sensor -> 400', async () => {
  const res = await makeRequest('GET', '/anomalies?sensor=humidity', token);
  assert.strictEqual(res.statusCode, 400);
});

// ==========================================
// 3. KPI TESTS
// ==========================================
test('KPI: Fleet KPIs returns correct structure', async () => {
  const res = await makeRequest('GET', '/kpis/fleet', token);
  assert.strictEqual(res.statusCode, 200);
  assert.ok(res.data.data.averages);
  assert.ok(Array.isArray(res.data.data.priorityDistribution));
});

test('KPI: Paginated machine KPI list works', async () => {
  const res = await makeRequest('GET', '/kpis/machines?page=1&limit=5', token);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.data.page, 1);
  assert.strictEqual(res.data.limit, 5);
  assert.ok(Array.isArray(res.data.data));
  assert.ok(res.data.total >= 100);
});

test('KPI: Machine KPI history returns correct structure', async () => {
  const res = await makeRequest('GET', '/kpis/machines/1', token);
  assert.strictEqual(res.statusCode, 200);
  assert.ok(Array.isArray(res.data.data));
});

// ==========================================
// 4. RISK TESTS
// ==========================================
test('Risk: Fleet risk summary returns levels', async () => {
  const res = await makeRequest('GET', '/risk/summary', token);
  assert.strictEqual(res.statusCode, 200);
  assert.ok(Array.isArray(res.data.data.riskLevelDistribution));
});

test('Risk: Top high-risk machines returns ordered results', async () => {
  const res = await makeRequest('GET', '/risk/top', token);
  assert.strictEqual(res.statusCode, 200);
  assert.ok(Array.isArray(res.data.data));
  if (res.data.data.length > 1) {
    assert.ok(res.data.data[0].riskScore >= res.data.data[1].riskScore);
  }
});

// ==========================================
// 5. ANOMALY TESTS
// ==========================================
test('Anomaly: Summary returns counts', async () => {
  const res = await makeRequest('GET', '/anomalies/summary', token);
  assert.strictEqual(res.statusCode, 200);
  assert.ok(res.data.data.total >= 0);
  assert.ok(Array.isArray(res.data.data.severityDistribution));
  assert.ok(Array.isArray(res.data.data.sensorDistribution));
});

test('Anomaly: paginated list works with filters', async () => {
  const res = await makeRequest('GET', '/anomalies?page=1&limit=5&severity=Warning', token);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.data.page, 1);
  assert.ok(Array.isArray(res.data.data));
});

test('Anomaly: machine anomaly timeline returns daily timelines', async () => {
  const res = await makeRequest('GET', '/anomalies/timeline', token);
  assert.strictEqual(res.statusCode, 200);
  assert.ok(Array.isArray(res.data.data));
});

// ==========================================
// 6. TIME-SERIES TESTS
// ==========================================
test('Time-series: paginated machine metrics work', async () => {
  const res = await makeRequest('GET', '/timeseries/1?page=1&limit=5', token);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.data.limit, 5);
  assert.ok(Array.isArray(res.data.data));
});

test('Time-series: machine health index timeline works', async () => {
  const res = await makeRequest('GET', '/timeseries/1/health?limit=10', token);
  assert.strictEqual(res.statusCode, 200);
  assert.ok(Array.isArray(res.data.data));
});

// ==========================================
// 7. FAILURES & ERRORS TESTS
// ==========================================
test('Failures/Errors: summaries return distributions', async () => {
  const failRes = await makeRequest('GET', '/failures/summary', token);
  assert.strictEqual(failRes.statusCode, 200);
  assert.ok(failRes.data.data.total >= 0);

  const errRes = await makeRequest('GET', '/errors/summary', token);
  assert.strictEqual(errRes.statusCode, 200);
  assert.ok(errRes.data.data.total >= 0);
});

// ==========================================
// 8. CORRELATION TESTS
// ==========================================
test('Correlation: fleet and machine endpoints return drift classifications', async () => {
  const fleetRes = await makeRequest('GET', '/correlation', token);
  assert.strictEqual(fleetRes.statusCode, 200);
  assert.ok(fleetRes.data.data.length >= 0);

  const machRes = await makeRequest('GET', '/correlation/1', token);
  assert.strictEqual(machRes.statusCode, 200);
  assert.ok(Array.isArray(machRes.data.data));
});
