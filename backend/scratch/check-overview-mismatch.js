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
        
        console.log('--- Overview SQL Query Result ---');
        const overviewRes = await client.query(`
            SELECT 
                COUNT(*)::integer AS "totalMachines",
                COUNT(CASE WHEN COALESCE(r.risk_level, 'Low') = 'Low' THEN 1 END)::integer AS "healthyMachines",
                COUNT(CASE WHEN COALESCE(r.risk_level, 'Low') = 'Medium' THEN 1 END)::integer AS "warningMachines",
                COUNT(CASE WHEN COALESCE(r.risk_level, 'Low') = 'High' THEN 1 END)::integer AS "criticalMachines"
            FROM machines m
            LEFT JOIN LATERAL (
                SELECT risk_level FROM risk_assessments 
                WHERE machine_id = m.id 
                ORDER BY assessed_at DESC LIMIT 1
            ) r ON TRUE;
        `);
        console.log(overviewRes.rows[0]);

        console.log('\n--- Risk Assessments count by level ---');
        const riskRes = await client.query(`
            SELECT risk_level, COUNT(*) 
            FROM risk_assessments 
            GROUP BY risk_level;
        `);
        console.log(riskRes.rows);

        console.log('\n--- Machines count by status column ---');
        const machinesStatusRes = await client.query(`
            SELECT status, COUNT(*) 
            FROM machines 
            GROUP BY status;
        `);
        console.log(machinesStatusRes.rows);

    } catch (err) {
        console.error(err);
    } finally {
        await client.end();
    }
})();
