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
        const result = await client.query('SELECT current_database(), current_user;');
        console.log(result.rows);
    } catch (err) {
        console.error('❌ Connection failed');
        console.error(err);
    } finally {
        await client.end();
    }
})();