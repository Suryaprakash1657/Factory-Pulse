const { Pool } = require('pg');
require('./dotenv'); // Ensure env vars are loaded

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    }
  : {
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    };

const pool = new Pool(poolConfig);

/**
 * Establishes a database connection, tests it using SELECT NOW(), and logs the result.
 */
const connectDB = async () => {
  const client = await pool.connect();
  try {
    await client.query('SELECT NOW();');
    console.log('✓ PostgreSQL Connected');
  } finally {
    client.release();
  }
};

/**
 * Tests the database connection by acquiring a client from the pool
 * and executing a basic query. Logs success or failure.
 */
const testConnection = async () => {
  try {
    await connectDB();
    return true;
  } catch (error) {
    console.error('✗ Database Connection Failed');
    console.error(`Error details: ${error.message}`);
    if (error.code) {
      console.error(`Error code: ${error.code}`);
    }
    return false;
  }
};

module.exports = {
  pool,
  connectDB,
  testConnection,
  query: (text, params) => pool.query(text, params)
};
