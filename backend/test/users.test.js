const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const app = require('../src/app');
const db = require('../src/config/db');

let server;
let port;

// Tokens for different roles
let adminToken;
let operatorToken;
let maintenanceToken;
let qualityToken;

// Target test operator user ID
let targetOperatorId;

// Helper to make HTTP requests
const makeRequest = (method, path, authToken = null, payload = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: port,
      path: `/api/v1${path}`,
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

// Helper login function
const getLoginToken = async (email, password) => {
  const res = await makeRequest('POST', '/auth/login', null, { email, password });
  return res.data.data.token;
};

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  port = server.address().port;

  // Login as seeded roles
  const testPassword = process.env.TEST_USER_PASSWORD || 'Pulse123!';
  adminToken = await getLoginToken('admin@factorypulse.com', testPassword);
  operatorToken = await getLoginToken('operator@factorypulse.com', testPassword);
  maintenanceToken = await getLoginToken('maintenance@factorypulse.com', testPassword);
  qualityToken = await getLoginToken('quality@factorypulse.com', testPassword);

  // Retrieve operator user ID for role change testing
  const usersRes = await makeRequest('GET', '/users', adminToken);
  const opUser = usersRes.data.data.find(u => u.email === 'operator@factorypulse.com');
  targetOperatorId = opUser ? opUser.id : null;
});

test.after(() => {
  server.close();
});

// ==========================================
// 1. ROLE-BASED ACCESS CONTROL (GET /users)
// ==========================================

test('GET /users: Admin can retrieve users list', async () => {
  const res = await makeRequest('GET', '/users', adminToken);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.data.success, true);
  assert.ok(Array.isArray(res.data.data));
  // Ensure sensitive columns are omitted
  res.data.data.forEach(user => {
    assert.strictEqual(user.passwordHash, undefined);
    assert.strictEqual(user.password_hash, undefined);
  });
});

test('GET /users: Operator is blocked (403)', async () => {
  const res = await makeRequest('GET', '/users', operatorToken);
  assert.strictEqual(res.statusCode, 403);
});

test('GET /users: Maintenance Engineer is blocked (403)', async () => {
  const res = await makeRequest('GET', '/users', maintenanceToken);
  assert.strictEqual(res.statusCode, 403);
});

test('GET /users: Quality Inspector is blocked (403)', async () => {
  const res = await makeRequest('GET', '/users', qualityToken);
  assert.strictEqual(res.statusCode, 403);
});

// ==========================================
// 2. ROLE UPDATES (PUT /users/:id/role)
// ==========================================

test('PUT /users/:id/role: Admin can update another user\'s role', async () => {
  assert.ok(targetOperatorId, 'Target operator ID must be defined');

  // Change Operator -> Maintenance Engineer
  const updateRes = await makeRequest('PUT', `/users/${targetOperatorId}/role`, adminToken, {
    role: 'Maintenance Engineer'
  });
  assert.strictEqual(updateRes.statusCode, 200);
  assert.strictEqual(updateRes.data.data.role, 'Maintenance Engineer');

  // Revert back to Operator for clean DB state
  const revertRes = await makeRequest('PUT', `/users/${targetOperatorId}/role`, adminToken, {
    role: 'Operator'
  });
  assert.strictEqual(revertRes.statusCode, 200);
  assert.strictEqual(revertRes.data.data.role, 'Operator');
});

test('PUT /users/:id/role: Operator cannot change roles (403)', async () => {
  const res = await makeRequest('PUT', `/users/${targetOperatorId}/role`, operatorToken, {
    role: 'Admin'
  });
  assert.strictEqual(res.statusCode, 403);
});

test('PUT /users/:id/role: Maintenance Engineer cannot change roles (403)', async () => {
  const res = await makeRequest('PUT', `/users/${targetOperatorId}/role`, maintenanceToken, {
    role: 'Admin'
  });
  assert.strictEqual(res.statusCode, 403);
});

test('PUT /users/:id/role: Quality Inspector cannot change roles (403)', async () => {
  const res = await makeRequest('PUT', `/users/${targetOperatorId}/role`, qualityToken, {
    role: 'Admin'
  });
  assert.strictEqual(res.statusCode, 403);
});

test('PUT /users/:id/role: Admin cannot change their own role (400)', async () => {
  // Get admin user profile details to get admin ID
  const usersRes = await makeRequest('GET', '/users', adminToken);
  const adminUser = usersRes.data.data.find(u => u.email === 'admin@factorypulse.com');
  const adminId = adminUser.id;

  const res = await makeRequest('PUT', `/users/${adminId}/role`, adminToken, {
    role: 'Operator'
  });
  assert.strictEqual(res.statusCode, 400);
  assert.ok(res.data.message.includes('lockout') || res.data.message.includes('own role'));
});

test('PUT /users/:id/role: Invalid roles are rejected (400)', async () => {
  const res = await makeRequest('PUT', `/users/${targetOperatorId}/role`, adminToken, {
    role: 'SuperAdmin'
  });
  assert.strictEqual(res.statusCode, 400);
});

// ==========================================
// 3. REGISTRATION ROLE INJECTION PROTECTION
// ==========================================

test('POST /auth/register: Malicious role parameter is ignored (forces Operator)', async () => {
  const uniqueEmail = `test_rbac_inject_${Date.now()}@factorypulse.com`;
  
  const testPassword = process.env.TEST_USER_PASSWORD || 'Pulse123!';
  const regRes = await makeRequest('POST', '/auth/register', null, {
    name: 'Malicious Signup',
    email: uniqueEmail,
    password: testPassword,
    role: 'Admin'
  });

  assert.strictEqual(regRes.statusCode, 201);
  assert.strictEqual(regRes.data.data.user.role, 'Operator');

  // Query database directly to verify persistence
  const dbUserRes = await db.query('SELECT role FROM users WHERE email = $1;', [uniqueEmail]);
  assert.strictEqual(dbUserRes.rows[0].role, 'Operator');

  // Clean up registered user from PostgreSQL to protect database cleanliness
  await db.query('DELETE FROM users WHERE email = $1;', [uniqueEmail]);
});
