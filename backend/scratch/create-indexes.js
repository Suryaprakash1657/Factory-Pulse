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
        console.log('✅ Connected successfully!');
        
        console.log('Creating idx_kpis_calculated_at...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_kpis_calculated_at 
            ON machine_kpis (calculated_at DESC);
        `);
        
        console.log('Creating idx_risk_assessments_assessed_at...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_risk_assessments_assessed_at 
            ON risk_assessments (assessed_at DESC);
        `);
        
        console.log('Creating idx_anomaly_events_timestamp...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_anomaly_events_timestamp 
            ON anomaly_events (timestamp DESC);
        `);
        
        console.log('✅ All indexes created successfully!');
    } catch (err) {
        console.error('❌ Index creation failed', err);
    } finally {
        await client.end();
    }
})();
