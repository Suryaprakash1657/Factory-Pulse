const { Client } = require('pg');

const client = new Client({
    host: 'localhost',
    port: 5432,
    database: 'factorypulse',
    user: 'postgres',
    password: '1657',
});

const tables = [
    'users',
    'machines',
    'telemetry_logs',
    'maintenance_logs',
    'defect_logs',
    'alerts',
    'failures',
    'errors',
    'etl_runs',
    'machine_kpis',
    'anomaly_events',
    'risk_assessments',
    'time_series_metrics',
    'correlation_metrics'
];

(async () => {
    try {
        await client.connect();
        console.log('✅ Connected successfully!');
        console.log('\n--- Table Row Counts ---');
        for (const table of tables) {
            try {
                const res = await client.query(`SELECT COUNT(*)::integer AS count FROM ${table};`);
                console.log(`${table.padEnd(25)}: ${res.rows[0].count}`);
            } catch (err) {
                console.log(`${table.padEnd(25)}: ERROR (${err.message})`);
            }
        }
    } catch (err) {
        console.error('❌ Connection failed', err);
    } finally {
        await client.end();
    }
})();
