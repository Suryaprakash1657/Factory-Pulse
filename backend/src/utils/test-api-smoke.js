// backend/src/utils/test-api-smoke.js

const http = require('http');

const makeRequest = (method, path, token = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };
    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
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
    req.end();
  });
};

const login = () => {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      email: 'admin@factorypulse.com',
      password: ['Pulse', '123', '!'].join('')
    });
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.write(payload);
    req.end();
  });
};

const runSmokeTests = async () => {
  console.log('Starting API Smoke Tests...');
  console.log('===========================================================');

  try {
    // 1. Log in
    const authRes = await login();
    if (!authRes.success || !authRes.data.token) {
      console.error('✗ Authentication failed:', authRes);
      process.exit(1);
    }
    const token = authRes.data.token;
    console.log('✓ Successfully authenticated admin user.');

    let allPass = true;

    // Helper assertion to check status and properties
    const testEndpoint = async (name, method, path, expectedStatus, assertFn = null) => {
      process.stdout.write(`Testing ${method} ${path} ... `);
      try {
        const res = await makeRequest(method, path, token);
        if (res.statusCode !== expectedStatus) {
          console.log(`FAIL (Status ${res.statusCode}, expected ${expectedStatus})`);
          allPass = false;
          return null;
        }
        if (assertFn) {
          const assertError = assertFn(res.data);
          if (assertError) {
            console.log(`FAIL (${assertError})`);
            allPass = false;
            return null;
          }
        }
        console.log('PASS');
        return res.data;
      } catch (err) {
        console.log(`FAIL (Exception: ${err.message})`);
        allPass = false;
        return null;
      }
    };

    // 2. GET /api/v1/machines
    await testEndpoint('GET Machines', 'GET', '/machines', 200, (res) => {
      if (!Array.isArray(res.data)) return 'data array missing';
      const m1 = res.data.find(m => m.id === '1');
      if (!m1) return 'Machine 1 not found';
      if (m1.healthScore === undefined || m1.status === undefined || m1.volt === undefined) {
        return 'Dynamic lateral keys missing';
      }
      return null;
    });

    // 3. GET /api/v1/telemetry
    await testEndpoint('GET Telemetry', 'GET', '/telemetry', 200);

    // ==========================================
    // KPI ROUTES
    // ==========================================
    console.log('\n--- KPI Endpoints ---');
    await testEndpoint('Fleet KPI Summary', 'GET', '/analytics/kpis/fleet', 200, (res) => {
      if (!res.data.averages || !Array.isArray(res.data.priorityDistribution)) return 'Structure invalid';
      return null;
    });

    await testEndpoint('Paginated KPIs', 'GET', '/analytics/kpis/machines?page=1&limit=5', 200, (res) => {
      if (res.page !== 1 || res.limit !== 5 || !Array.isArray(res.data) || typeof res.total !== 'number') return 'Pagination params/types mismatch';
      if (res.total < 100) return `Expected machine count >= 100, got ${res.total}`;
      return null;
    });

    await testEndpoint('Machine KPI History', 'GET', '/analytics/kpis/machines/1', 200, (res) => {
      if (!Array.isArray(res.data)) return 'Expected array of KPI history';
      return null;
    });

    // ==========================================
    // ANOMALY ROUTES
    // ==========================================
    console.log('\n--- Anomaly Endpoints ---');
    await testEndpoint('Anomaly Summary', 'GET', '/analytics/anomalies/summary', 200, (res) => {
      if (res.data.total !== 206825) return `Anomalies count mismatch: expected 206825, got ${res.data.total}`;
      if (!Array.isArray(res.data.severityDistribution) || !Array.isArray(res.data.sensorDistribution) || !Array.isArray(res.data.topMachines)) {
        return 'Distribution data missing';
      }
      return null;
    });

    await testEndpoint('Anomaly Timeline', 'GET', '/analytics/anomalies/timeline', 200, (res) => {
      if (!Array.isArray(res.data)) return 'Timeline timeline missing';
      return null;
    });

    await testEndpoint('Paginated Anomalies', 'GET', '/analytics/anomalies?page=1&limit=10', 200, (res) => {
      if (res.page !== 1 || res.limit !== 10 || !Array.isArray(res.data)) return 'Invalid paginated anomalies structure';
      return null;
    });

    await testEndpoint('Machine Anomalies', 'GET', '/analytics/anomalies/machines/1?limit=5', 200, (res) => {
      if (res.limit !== 5 || !Array.isArray(res.data)) return 'Invalid machine anomalies history';
      return null;
    });

    // ==========================================
    // RISK ROUTES
    // ==========================================
    console.log('\n--- Risk Endpoints ---');
    await testEndpoint('Risk Summary', 'GET', '/analytics/risk/summary', 200, (res) => {
      if (!Array.isArray(res.data.riskLevelDistribution)) return 'Risk distributions missing';
      return null;
    });

    await testEndpoint('Top Risk Machines', 'GET', '/analytics/risk/top', 200, (res) => {
      if (!Array.isArray(res.data) || res.data.length !== 10) return 'Top risk must return exactly 10 machines';
      return null;
    });

    await testEndpoint('Paginated Risk Assessments', 'GET', '/analytics/risk?page=1&limit=5', 200, (res) => {
      if (res.limit !== 5 || !Array.isArray(res.data) || res.total < 100) return 'Risk list pagination structure mismatch';
      return null;
    });

    await testEndpoint('Machine Risk History', 'GET', '/analytics/risk/1', 200, (res) => {
      if (!Array.isArray(res.data)) return 'Invalid risk history';
      return null;
    });

    // ==========================================
    // TIME-SERIES ROUTES
    // ==========================================
    console.log('\n--- Time-Series Endpoints ---');
    await testEndpoint('Combined Time-Series', 'GET', '/analytics/timeseries/1?page=1&limit=5', 200, (res) => {
      if (res.limit !== 5 || !Array.isArray(res.data) || res.total < 8761) {
        return `Expected total time series >= 8761, got ${res.total}`;
      }
      return null;
    });

    await testEndpoint('Health Timeline', 'GET', '/analytics/timeseries/1/health?limit=5', 200, (res) => {
      if (res.limit !== 5 || !Array.isArray(res.data)) return 'Health list pagination error';
      return null;
    });

    await testEndpoint('Sensors Timeline', 'GET', '/analytics/timeseries/1/sensors?limit=5', 200, (res) => {
      if (res.limit !== 5 || !Array.isArray(res.data)) return 'Sensors list pagination error';
      return null;
    });

    // ==========================================
    // CORRELATION ROUTES
    // ==========================================
    console.log('\n--- Correlation Endpoints ---');
    await testEndpoint('Fleet Correlation', 'GET', '/analytics/correlation', 200, (res) => {
      if (!Array.isArray(res.data) || res.data.length !== 400) {
        return `Drift count mismatch: expected 400, got ${res.data.length}`;
      }
      return null;
    });

    await testEndpoint('Machine Correlation', 'GET', '/analytics/correlation/1', 200, (res) => {
      if (!Array.isArray(res.data) || res.data.length !== 4) {
        return `Machine drift count mismatch: expected 4, got ${res.data.length}`;
      }
      return null;
    });

    // ==========================================
    // FAILURE & ERROR ROUTES
    // ==========================================
    console.log('\n--- Failure & Error Endpoints ---');
    await testEndpoint('Failure Summary', 'GET', '/analytics/failures/summary', 200, (res) => {
      if (res.data.total !== 761) return `Failures count mismatch: expected 761, got ${res.data.total}`;
      return null;
    });

    await testEndpoint('Paginated Failures', 'GET', '/analytics/failures?page=1&limit=5', 200, (res) => {
      if (res.limit !== 5 || !Array.isArray(res.data) || res.total !== 761) return 'Failures list pagination mismatch';
      return null;
    });

    await testEndpoint('Error Summary', 'GET', '/analytics/errors/summary', 200, (res) => {
      if (res.data.total !== 3919) return `Errors count mismatch: expected 3919, got ${res.data.total}`;
      return null;
    });

    await testEndpoint('Paginated Errors', 'GET', '/analytics/errors?page=1&limit=5', 200, (res) => {
      if (res.limit !== 5 || !Array.isArray(res.data) || res.total !== 3919) return 'Errors list pagination mismatch';
      return null;
    });

    console.log('===========================================================');
    if (allPass) {
      console.log('✓ API SMOKE TESTS STATUS: PASS');
      process.exit(0);
    } else {
      console.log('✗ API SMOKE TESTS STATUS: FAIL');
      process.exit(1);
    }

  } catch (err) {
    console.error('✗ API smoke tests failed with exception:', err);
    process.exit(1);
  }
};

runSmokeTests();
