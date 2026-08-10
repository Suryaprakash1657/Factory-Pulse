const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

const resetDB = async () => {
  const schemaPath = path.join(__dirname, '../../database/schema.sql');
  const seedPath = path.join(__dirname, '../../database/seed.sql');
  const migrationPath = path.join(__dirname, '../../database/migrations/001_azure_pdm_integration.sql');

  console.log('Reading database files...');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const seedSql = fs.readFileSync(seedPath, 'utf8');
  const migrationSql = fs.readFileSync(migrationPath, 'utf8');

  const client = await pool.connect();
  try {
    console.log('Executing schema.sql...');
    await client.query(schemaSql);
    console.log('✓ Database Schema Reset Complete');

    console.log('Executing seed.sql...');
    await client.query(seedSql);
    console.log('✓ Database Seeding Complete');

    console.log('Executing 001_azure_pdm_integration.sql migration...');
    await client.query(migrationSql);
    console.log('✓ Database Migrations Complete');
  } catch (error) {
    console.error('✗ Database Reset Failed:', error);
  } finally {
    client.release();
    await pool.end();
    console.log('Database pool closed.');
  }
};

resetDB();
