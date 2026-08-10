const { Client } = require('pg');

const client = new Client({
    host: 'localhost',
    port: 5432,
    database: 'factorypulse',
    user: 'postgres',
    password: '1657',
});

(async () => {
    try {
        await client.connect();
        
        const tables = ['telemetry_logs', 'machine_kpis', 'risk_assessments', 'anomaly_events', 'time_series_metrics'];
        for (const t of tables) {
            const dateCol = t === 'telemetry_logs' ? 'recorded_at' : (t === 'machine_kpis' ? 'calculated_at' : (t === 'risk_assessments' ? 'assessed_at' : 'timestamp'));
            try {
                const res = await client.query(`SELECT MIN(${dateCol}) as min_d, MAX(${dateCol}) as max_d, COUNT(*)::integer as count FROM ${t};`);
                console.log(`${t.padEnd(20)}: Count=${res.rows[0].count}, Min=${res.rows[0].min_d}, Max=${res.rows[0].max_d}`);
            } catch (err) {
                console.log(`${t.padEnd(20)}: Error - ${err.message}`);
            }
        }
    } catch (err) {
        console.error(err);
    } finally {
        await client.end();
    }
})();
