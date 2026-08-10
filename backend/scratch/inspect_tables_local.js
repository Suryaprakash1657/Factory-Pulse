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
        
        console.log('\n--- Row Counts ---');
        for (const table of tables) {
            try {
                const res = await client.query(`SELECT COUNT(*)::integer AS cnt FROM ${table};`);
                console.log(`${table}: ${res.rows[0].cnt}`);
            } catch (err) {
                console.log(`${table}: ERROR - ${err.message}`);
            }
        }
        
        console.log('\n--- Machine ID Patterns ---');
        const patternNumeric = await client.query("SELECT COUNT(*) FROM machines WHERE id ~ '^[0-9]+$';");
        console.log(`Numeric Machine IDs (Azure): ${patternNumeric.rows[0].count}`);
        
        const patternAlpha = await client.query("SELECT COUNT(*) FROM machines WHERE id !~ '^[0-9]+$';");
        console.log(`Non-numeric Machine IDs (AI4I/Mock): ${patternAlpha.rows[0].count}`);

        console.log('\n--- Selected Machines Integrity Profile ---');
        const profilesRes = await client.query(`
            SELECT m.id, m.name, 
                   COALESCE(k.health_index, m.health_score) AS health_score,
                   CASE 
                       WHEN r.risk_level = 'High' THEN 'Critical'
                       WHEN r.risk_level = 'Medium' THEN 'Warning'
                       WHEN r.risk_level = 'Low' THEN 'Healthy'
                       ELSE m.status
                   END AS status,
                   COALESCE(r.failure_probability, 0.0) AS failure_probability,
                   m.temperature,
                   COALESCE(t.vibration, m.vibration) AS vibration,
                   COALESCE(t.volt, 0.0) AS volt,
                   COALESCE(t.rotate, 0.0) AS rotate,
                   COALESCE(t.pressure, 0.0) AS pressure
            FROM machines m
            LEFT JOIN LATERAL (
                SELECT health_index FROM machine_kpis 
                WHERE machine_id = m.id 
                ORDER BY calculated_at DESC LIMIT 1
            ) k ON TRUE
            LEFT JOIN LATERAL (
                SELECT risk_level, failure_probability FROM risk_assessments 
                WHERE machine_id = m.id 
                ORDER BY assessed_at DESC LIMIT 1
            ) r ON TRUE
            LEFT JOIN LATERAL (
                SELECT volt, rotate, pressure, vibration FROM telemetry_logs 
                WHERE machine_id = m.id 
                ORDER BY recorded_at DESC LIMIT 1
            ) t ON TRUE
            WHERE m.id IN ('1', '2', '10', '50', '100')
            ORDER BY m.id::integer ASC;
        `);
        console.log(JSON.stringify(profilesRes.rows, null, 2));
        console.log('\n--- Dashboard Overview Counts Query ---');
        const overviewRes = await client.query(`
          SELECT 
            COUNT(*)::integer AS "totalMachines",
            COUNT(CASE WHEN status_resolved = 'Healthy' THEN 1 END)::integer AS "healthyMachines",
            COUNT(CASE WHEN status_resolved = 'Warning' THEN 1 END)::integer AS "warningMachines",
            COUNT(CASE WHEN status_resolved = 'Critical' THEN 1 END)::integer AS "criticalMachines"
          FROM (
            SELECT 
              m.id,
              CASE 
                  WHEN r.risk_level = 'High' THEN 'Critical'
                  WHEN r.risk_level = 'Medium' THEN 'Warning'
                  WHEN r.risk_level = 'Low' THEN 'Healthy'
                  ELSE m.status
              END AS status_resolved
            FROM machines m
            LEFT JOIN LATERAL (
                SELECT risk_level FROM risk_assessments 
                WHERE machine_id = m.id 
                ORDER BY assessed_at DESC LIMIT 1
            ) r ON TRUE
          ) sub;
        `);
        console.log(overviewRes.rows[0]);

        console.log('\n--- Cutoff Verification (>= 2026-01-01 vs < 2026-01-01) ---');
        
        const telCutoff = await client.query(`
          SELECT 
            COUNT(CASE WHEN recorded_at >= '2026-01-01T00:00:00Z' THEN 1 END)::integer AS simulated,
            COUNT(CASE WHEN recorded_at < '2026-01-01T00:00:00Z' THEN 1 END)::integer AS historical
          FROM telemetry_logs;
        `);
        console.log('telemetry_logs cutoff counts:', telCutoff.rows[0]);

        const tsCutoff = await client.query(`
          SELECT 
            COUNT(CASE WHEN timestamp >= '2026-01-01T00:00:00Z' THEN 1 END)::integer AS simulated,
            COUNT(CASE WHEN timestamp < '2026-01-01T00:00:00Z' THEN 1 END)::integer AS historical
          FROM time_series_metrics;
        `);
        console.log('time_series_metrics cutoff counts:', tsCutoff.rows[0]);

        const anomalyCutoff = await client.query(`
          SELECT 
            COUNT(CASE WHEN timestamp >= '2026-01-01T00:00:00Z' THEN 1 END)::integer AS simulated,
            COUNT(CASE WHEN timestamp < '2026-01-01T00:00:00Z' THEN 1 END)::integer AS historical
          FROM anomaly_events;
        `);
        console.log('anomaly_events cutoff counts:', anomalyCutoff.rows[0]);

    } catch (err) {
        console.error('❌ Database operations failed', err);
    } finally {
        await client.end();
    }
})();
