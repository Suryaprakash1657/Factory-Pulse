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
        const res = await client.query("SELECT id, name, location FROM machines ORDER BY id LIMIT 30;");
        console.log(res.rows);
        const countRes = await client.query("SELECT id LIKE 'M_%' as is_m, COUNT(*) FROM machines GROUP BY is_m;");
        console.log('Machine prefixes count:', countRes.rows);
    } catch (err) {
        console.error(err);
    } finally {
        await client.end();
    }
})();
