const http = require('http');

const PORT = 5000;

const makeRequest = (method, path, token, body = null) => {
    return new Promise((resolve, reject) => {
        const payload = body ? JSON.stringify(body) : null;
        const options = {
            hostname: 'localhost',
            port: PORT,
            path: `/api/v1${path}`,
            method: method,
            headers: {
                'Content-Type': 'application/json',
            }
        };
        if (token) {
            options.headers['Authorization'] = `Bearer ${token}`;
        }
        if (payload) {
            options.headers['Content-Length'] = Buffer.byteLength(payload);
        }

        const req = http.request(options, (res) => {
            let resBody = '';
            res.on('data', (chunk) => resBody += chunk);
            res.on('end', () => {
                try {
                    resolve({ statusCode: res.statusCode, data: JSON.parse(resBody) });
                } catch (e) {
                    resolve({ statusCode: res.statusCode, data: resBody });
                }
            });
        });

        req.on('error', reject);
        if (payload) {
            req.write(payload);
        }
        req.end();
    });
};

const login = async (email, password) => {
    const res = await makeRequest('POST', '/auth/login', null, { email, password });
    return res.data.data ? res.data.data.token : null;
};

(async () => {
    try {
        console.log('Starting API RBAC Audit...');
        console.log('===========================================================');
        
        // 1. Authenticate Operator
        const operatorToken = await login('operator@factorypulse.com', 'Pulse123!');
        console.log('Authenticated Operator User. Token obtained:', !!operatorToken);
        
        // 2. Operator attempts to update system settings (Admin only)
        const putSettingsRes = await makeRequest('PUT', '/settings', operatorToken, { tempThreshold: 90.0 });
        console.log(`Operator PUT /settings: status = ${putSettingsRes.statusCode} (Expected: 403)`);
        console.log('Response:', putSettingsRes.data);

        // 3. Operator attempts to log maintenance (Admin/Maintenance only)
        const postMaintRes = await makeRequest('POST', '/maintenance', operatorToken, {
            machineId: 'CNC-01',
            technicianId: 4,
            technician: 'Operator User',
            date: '2026-08-09',
            type: 'Scheduled',
            partsReplaced: 'None',
            remarks: 'Operator hack attempt'
        });
        console.log(`Operator POST /maintenance: status = ${postMaintRes.statusCode} (Expected: 403)`);
        console.log('Response:', postMaintRes.data);

        // 4. Operator attempts to log a defect (Admin/Quality Inspector only)
        const postDefectRes = await makeRequest('POST', '/defects', operatorToken, {
            machineId: 'CNC-01',
            productId: 'PRD-123',
            type: 'Flash Defect',
            severity: 'Minor',
            quantity: 1,
            inspectorId: 4,
            inspector: 'Operator User',
            date: '2026-08-09',
            notes: 'Operator hack defect'
        });
        console.log(`Operator POST /defects: status = ${postDefectRes.statusCode} (Expected: 403)`);
        console.log('Response:', postDefectRes.data);

        // 5. Operator attempts to clear alerts (Admin/Maintenance only)
        const putAlertsRes = await makeRequest('PUT', '/alerts/clear-all', operatorToken);
        console.log(`Operator PUT /alerts/clear-all: status = ${putAlertsRes.statusCode} (Expected: 403)`);
        console.log('Response:', putAlertsRes.data);

        console.log('\n--- Inherent Registration Role Assignment Hack Check ---');
        // 6. Registration check: Can anyone register as an Admin user?
        const randomEmail = `hacker-${Date.now()}@factorypulse.com`;
        const registerRes = await makeRequest('POST', '/auth/register', null, {
            name: 'Hacker Admin',
            email: randomEmail,
            password: 'Password123!',
            role: 'Admin'
        });
        console.log(`Register as Admin: status = ${registerRes.statusCode} (Expected: 400 or role demotion to Operator)`);
        console.log('Response:', registerRes.data);

        if (registerRes.statusCode === 201 && registerRes.data.data.user.role === 'Admin') {
            console.log('🔥 VULNERABILITY CONFIRMED: Unauthenticated user was able to self-register with Admin privileges!');
        }

        console.log('===========================================================');
    } catch (err) {
        console.error(err);
    }
})();
