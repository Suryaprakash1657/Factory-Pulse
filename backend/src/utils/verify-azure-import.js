// backend/src/utils/verify-azure-import.js

const { pool } = require('../config/db');

const EXPECTED_COUNTS = {
  'Machines': 100,
  'Telemetry': 876100,
  'Maintenance': 3286,
  'Failures': 761,
  'Errors': 3919,
  'Machine KPIs': 100,
  'Anomaly Events': 206825,
  'Risk Assessments': 100,
  'Time-series Metrics': 876100,
  'Correlation Metrics': 400
};

const runVerification = async () => {
  console.log('Starting Ingestion Database Verification...');
  console.log('===========================================================');
  
  const client = await pool.connect();
  let overallPass = true;

  try {
    // 1. Fetch Actual Row Counts (filtered specifically for the Azure dataset records to handle existing legacy seed data)
    const counts = {};
    
    // Azure machines are numbered 1 to 100
    const machinesRes = await client.query("SELECT COUNT(*) FROM machines WHERE id ~ '^[0-9]+$' AND id::integer >= 1 AND id::integer <= 100;");
    counts['Machines'] = parseInt(machinesRes.rows[0].count);

    // Azure telemetry logs have volt > 0.0 (legacy telemetry has volt = 0.0 default)
    const telemetryRes = await client.query("SELECT COUNT(*) FROM telemetry_logs WHERE volt > 0.0;");
    counts['Telemetry'] = parseInt(telemetryRes.rows[0].count);

    // Azure maintenance logs start with 'maint-' prefix
    const maintRes = await client.query("SELECT COUNT(*) FROM maintenance_logs WHERE id LIKE 'maint-%';");
    counts['Maintenance'] = parseInt(maintRes.rows[0].count);

    const failRes = await client.query('SELECT COUNT(*) FROM failures;');
    counts['Failures'] = parseInt(failRes.rows[0].count);

    const errRes = await client.query('SELECT COUNT(*) FROM errors;');
    counts['Errors'] = parseInt(errRes.rows[0].count);

    const kpiRes = await client.query('SELECT COUNT(*) FROM machine_kpis;');
    counts['Machine KPIs'] = parseInt(kpiRes.rows[0].count);

    const anomalyRes = await client.query('SELECT COUNT(*) FROM anomaly_events;');
    counts['Anomaly Events'] = parseInt(anomalyRes.rows[0].count);

    const riskRes = await client.query('SELECT COUNT(*) FROM risk_assessments;');
    counts['Risk Assessments'] = parseInt(riskRes.rows[0].count);

    const tsRes = await client.query('SELECT COUNT(*) FROM time_series_metrics;');
    counts['Time-series Metrics'] = parseInt(tsRes.rows[0].count);

    const corrRes = await client.query('SELECT COUNT(*) FROM correlation_metrics;');
    counts['Correlation Metrics'] = parseInt(corrRes.rows[0].count);

    // 2. Validate Row Counts and Compare
    console.log(String('Dataset').padEnd(20) + ' | ' + String('Expected').padEnd(10) + ' | ' + String('Actual').padEnd(10) + ' | Status');
    console.log('---------------------|------------|------------|--------');
    
    for (const [dataset, expected] of Object.entries(EXPECTED_COUNTS)) {
      const actual = counts[dataset];
      // Accept exact match
      const isMatch = actual === expected;
      const status = isMatch ? 'PASS' : 'FAIL';
      if (!isMatch) overallPass = false;
      
      console.log(`${dataset.padEnd(20)} | ${String(expected).padEnd(10)} | ${String(actual).padEnd(10)} | ${status}`);
    }
    console.log('===========================================================');

    // 3. Foreign Key and Orphan Checks
    console.log('\nRunning Integrity Checks...');
    
    // Telemetry orphans
    const telOrphan = await client.query('SELECT COUNT(*) FROM telemetry_logs WHERE machine_id NOT IN (SELECT id FROM machines);');
    const telOrphansCount = parseInt(telOrphan.rows[0].count);
    console.log(`Orphan Telemetry logs:     ${telOrphansCount} (Expected: 0)`);
    if (telOrphansCount > 0) overallPass = false;

    // Maintenance orphans
    const maintOrphan = await client.query('SELECT COUNT(*) FROM maintenance_logs WHERE machine_id NOT IN (SELECT id FROM machines);');
    const maintOrphansCount = parseInt(maintOrphan.rows[0].count);
    console.log(`Orphan Maintenance logs:   ${maintOrphansCount} (Expected: 0)`);
    if (maintOrphansCount > 0) overallPass = false;

    // Failures orphans
    const failOrphan = await client.query('SELECT COUNT(*) FROM failures WHERE machine_id NOT IN (SELECT id FROM machines);');
    const failOrphansCount = parseInt(failOrphan.rows[0].count);
    console.log(`Orphan Failures records:   ${failOrphansCount} (Expected: 0)`);
    if (failOrphansCount > 0) overallPass = false;

    // Errors orphans
    const errOrphan = await client.query('SELECT COUNT(*) FROM errors WHERE machine_id NOT IN (SELECT id FROM machines);');
    const errOrphansCount = parseInt(errOrphan.rows[0].count);
    console.log(`Orphan Errors records:     ${errOrphansCount} (Expected: 0)`);
    if (errOrphansCount > 0) overallPass = false;

    // Anomaly orphans
    const anomOrphan = await client.query('SELECT COUNT(*) FROM anomaly_events WHERE machine_id NOT IN (SELECT id FROM machines);');
    const anomOrphansCount = parseInt(anomOrphan.rows[0].count);
    console.log(`Orphan Anomaly records:    ${anomOrphansCount} (Expected: 0)`);
    if (anomOrphansCount > 0) overallPass = false;

    // 4. Data Validity Checks (Required fields NOT NULL, timestamps valid)
    const nullTelemetry = await client.query(
      `SELECT COUNT(*) FROM telemetry_logs 
       WHERE machine_id IS NULL OR recorded_at IS NULL OR volt IS NULL OR rotate IS NULL OR pressure IS NULL OR vibration IS NULL;`
    );
    const nullTelemetryCount = parseInt(nullTelemetry.rows[0].count);
    console.log(`Null columns in Telemetry:  ${nullTelemetryCount} (Expected: 0)`);
    if (nullTelemetryCount > 0) overallPass = false;

    const nullAnomaly = await client.query(
      `SELECT COUNT(*) FROM anomaly_events 
       WHERE machine_id IS NULL OR timestamp IS NULL OR sensor IS NULL OR severity IS NULL OR anomaly_type IS NULL;`
    );
    const nullAnomalyCount = parseInt(nullAnomaly.rows[0].count);
    console.log(`Null columns in Anomalies:  ${nullAnomalyCount} (Expected: 0)`);
    if (nullAnomalyCount > 0) overallPass = false;

    // 5. Telemetry Range Checks
    const outOfBoundsTelemetry = await client.query(
      `SELECT COUNT(*) FROM telemetry_logs 
       WHERE volt < 0 OR rotate < 0 OR pressure < 0 OR vibration < 0;`
    );
    const outOfBoundsCount = parseInt(outOfBoundsTelemetry.rows[0].count);
    console.log(`Negative Telemetry values:  ${outOfBoundsCount} (Expected: 0)`);
    if (outOfBoundsCount > 0) overallPass = false;

    // 6. Duplicate checking and Alert Deduplication check
    const duplicateAlerts = await client.query(
      `SELECT id, COUNT(*) FROM alerts GROUP BY id HAVING COUNT(*) > 1;`
    );
    const duplicateAlertsCount = duplicateAlerts.rows.length;
    console.log(`Duplicate Alert IDs:       ${duplicateAlertsCount} (Expected: 0)`);
    if (duplicateAlertsCount > 0) overallPass = false;

    console.log('===========================================================');
    if (overallPass) {
      console.log('✓ VERIFICATION STATUS: PASS');
      process.exit(0);
    } else {
      console.log('✗ VERIFICATION STATUS: FAIL (Integrity / Count mismatch)');
      process.exit(1);
    }

  } catch (err) {
    console.error('✗ Verification script failed with exception:', err);
    process.exit(1);
  } finally {
    client.release();
  }
};

runVerification();
