const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

const resetDB = async () => {
  const schemaPath = path.join(__dirname, '../../database/schema.sql');
  const seedPath = path.join(__dirname, '../../database/seed.sql');

  console.log('Reading database files...');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const seedSql = fs.readFileSync(seedPath, 'utf8');

  const client = await pool.connect();
  try {
    console.log('Executing schema.sql...');
    await client.query(schemaSql);
    console.log('✓ Database Schema Reset Complete');

    console.log('Executing seed.sql...');
    await client.query(seedSql);
    console.log('✓ Database Seeding Complete');
  } catch (error) {
    console.error('✗ Database Reset Failed:', error);
  } finally {
    client.release();
    await pool.end();
    console.log('Database pool closed.');
  }
};

resetDB();
