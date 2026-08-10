const { Client } = require('pg');

const client = new Client({
    host: 'localhost',
    port: 5432,
    database: 'factorypulse',
    user: 'postgres',
    password: '1657',
});

const queries = [
    {
        name: "Max KPI calculated_at query",
        sql: "EXPLAIN ANALYZE SELECT MAX(calculated_at) FROM machine_kpis;"
    },
    {
        name: "Max Risk assessed_at query",
        sql: "EXPLAIN ANALYZE SELECT MAX(assessed_at) FROM risk_assessments;"
    },
    {
        name: "Overview stats query",
        sql: `EXPLAIN ANALYZE SELECT 
                COUNT(*)::integer AS "totalMachines",
                COUNT(CASE WHEN COALESCE(r.risk_level, 'Low') = 'Low' THEN 1 END)::integer AS "healthyMachines",
                COUNT(CASE WHEN COALESCE(r.risk_level, 'Low') = 'Medium' THEN 1 END)::integer AS "warningMachines",
                COUNT(CASE WHEN COALESCE(r.risk_level, 'Low') = 'High' THEN 1 END)::integer AS "criticalMachines",
                AVG(t.temperature)::numeric(5,2) AS "averageTemperature"
              FROM machines m
              LEFT JOIN LATERAL (
                  SELECT risk_level FROM risk_assessments 
                  WHERE machine_id = m.id 
                  ORDER BY assessed_at DESC LIMIT 1
              ) r ON TRUE
              LEFT JOIN LATERAL (
                  SELECT temperature FROM telemetry_logs 
                  WHERE machine_id = m.id 
                  ORDER BY recorded_at DESC LIMIT 1
              ) t ON TRUE;`
    },
    {
        name: "Anomaly timeline query",
        sql: "EXPLAIN ANALYZE SELECT DATE_TRUNC('day', timestamp) AS date, COUNT(*)::integer AS count FROM anomaly_events GROUP BY date ORDER BY date ASC;"
    }
];

(async () => {
    try {
        await client.connect();
        console.log('✅ Connected successfully!');
        
        for (const q of queries) {
            console.log('\n======================================================');
            console.log(`Query: ${q.name}`);
            console.log('======================================================');
            const res = await client.query(q.sql);
            console.log(res.rows.map(r => r['QUERY PLAN']).join('\n'));
        }
    } catch (err) {
        console.error('❌ Query EXPLAIN failed', err);
    } finally {
        await client.end();
    }
})();
