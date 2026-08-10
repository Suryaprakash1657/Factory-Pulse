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
        const result = await client.query(`
            SELECT tablename, indexname, indexdef 
            FROM pg_indexes 
            WHERE schemaname = 'public' 
            ORDER BY tablename, indexname;
        `);
        console.log('--- Indexes ---');
        console.log(JSON.stringify(result.rows, null, 2));
    } catch (err) {
        console.error('❌ Connection failed', err);
    } finally {
        await client.end();
    }
})();
