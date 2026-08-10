// backend/src/utils/import-azure-csv.js

const fs = require('fs');
const path = require('path');
const { Transform } = require('stream');
const { pool } = require('../config/db');
const { from: copyFrom } = require('pg-copy-streams');
const csv = require('csv-parser');

const CLEANED_DIR = path.join(__dirname, '../../../etl/cleaned');
const REPORTS_DIR = path.join(__dirname, '../../../etl/reports');
const DATASET_VERSION = 'v1.0.0-2015';

// Stream transformer to split anomaly_report rows by triggered methods
class AnomalyTransformStream extends Transform {
  constructor() {
    super();
    this.isFirstChunk = true;
    this.buffer = '';
  }

  _transform(chunk, encoding, callback) {
    this.buffer += chunk.toString();
    const lines = this.buffer.split(/\r?\n/);
    this.buffer = lines.pop(); // Keep last incomplete line

    for (const line of lines) {
      if (this.isFirstChunk) {
        this.isFirstChunk = false;
        // Skip header row
        continue;
      }
      if (!line.trim()) continue;

      const cells = line.split(',');
      if (cells.length < 15) continue;

      const datetime = cells[0];
      const machineID = cells[1];
      const sensor = cells[2];
      const z_severity = cells[5];
      const iqr_severity = cells[7];
      const roll_severity = cells[9];
      const spike_severity = cells[11];
      const eng_viol = cells[12] === 'True';
      const severity_score = cells[14];

      if (z_severity === 'Warning' || z_severity === 'Critical') {
        this.push(`${machineID},${datetime},${sensor},${z_severity},${severity_score},Z-Score\n`);
      }
      if (iqr_severity === 'Warning' || iqr_severity === 'Critical') {
        this.push(`${machineID},${datetime},${sensor},${iqr_severity},${severity_score},IQR\n`);
      }
      if (roll_severity === 'Warning' || roll_severity === 'Critical') {
        this.push(`${machineID},${datetime},${sensor},${roll_severity},${severity_score},Rolling\n`);
      }
      if (spike_severity === 'Warning' || spike_severity === 'Critical') {
        this.push(`${machineID},${datetime},${sensor},${spike_severity},${severity_score},Spike\n`);
      }
      if (eng_viol) {
        this.push(`${machineID},${datetime},${sensor},Critical,${severity_score},Engineering\n`);
      }
    }
    callback();
  }

  _flush(callback) {
    if (this.buffer.trim()) {
      const cells = this.buffer.split(',');
      if (cells.length >= 15) {
        const datetime = cells[0];
        const machineID = cells[1];
        const sensor = cells[2];
        const z_severity = cells[5];
        const iqr_severity = cells[7];
        const roll_severity = cells[9];
        const spike_severity = cells[11];
        const eng_viol = cells[12] === 'True';
        const severity_score = cells[14];

        if (z_severity === 'Warning' || z_severity === 'Critical') {
          this.push(`${machineID},${datetime},${sensor},${z_severity},${severity_score},Z-Score\n`);
        }
        if (iqr_severity === 'Warning' || iqr_severity === 'Critical') {
          this.push(`${machineID},${datetime},${sensor},${iqr_severity},${severity_score},IQR\n`);
        }
        if (roll_severity === 'Warning' || roll_severity === 'Critical') {
          this.push(`${machineID},${datetime},${sensor},${roll_severity},${severity_score},Rolling\n`);
        }
        if (spike_severity === 'Warning' || spike_severity === 'Critical') {
          this.push(`${machineID},${datetime},${sensor},${spike_severity},${severity_score},Spike\n`);
        }
        if (eng_viol) {
          this.push(`${machineID},${datetime},${sensor},Critical,${severity_score},Engineering\n`);
        }
      }
    }
    callback();
  }
}

class LimitLineStream extends Transform {
  constructor(limit = 20000) {
    super();
    this.limit = limit;
    this.lineCount = 0;
    this.buffer = '';
    this.isFinished = false;
  }

  _transform(chunk, encoding, callback) {
    if (this.isFinished) {
      callback();
      return;
    }

    this.buffer += chunk.toString();
    const lines = this.buffer.split(/\r?\n/);
    this.buffer = lines.pop(); // Keep last incomplete line

    let output = '';
    for (const line of lines) {
      if (this.lineCount === 0) {
        // Forward header line
        output += line + '\n';
        this.lineCount++;
      } else if (this.lineCount <= this.limit) {
        output += line + '\n';
        this.lineCount++;
      } else {
        this.isFinished = true;
        break;
      }
    }

    if (output) {
      this.push(output);
    }

    callback();
  }

  _flush(callback) {
    if (!this.isFinished && this.buffer.trim()) {
      if (this.lineCount <= this.limit) {
        this.push(this.buffer + '\n');
      }
    }
    callback();
  }
}

const bulkInsert = async (client, tableName, columns, rows, onConflictClause = 'DO NOTHING') => {
  if (rows.length === 0) return;
  const colCount = columns.length;
  const maxRowsPerChunk = Math.floor(60000 / colCount);

  for (let i = 0; i < rows.length; i += maxRowsPerChunk) {
    const chunkRows = rows.slice(i, i + maxRowsPerChunk);
    const valueStrings = [];
    const values = [];
    let valIdx = 1;

    for (const row of chunkRows) {
      const placeholders = [];
      for (let j = 0; j < colCount; j++) {
        placeholders.push(`$${valIdx++}`);
        values.push(row[j]);
      }
      valueStrings.push(`(${placeholders.join(', ')})`);
    }

    const queryText = `
      INSERT INTO ${tableName} (${columns.join(', ')})
      VALUES ${valueStrings.join(', ')}
      ON CONFLICT ${onConflictClause};
    `;
    await client.query(queryText, values);
  }
};

// Helper to load any non-telemetry CSV file as rows
const loadCsvFile = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    if (!fs.existsSync(filePath)) {
      return reject(new Error(`File not found: ${filePath}`));
    }
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (err) => reject(err));
  });
};

const importAzureCSV = async () => {
  console.log('Starting Azure Predictive Maintenance Data Ingestion...');
  const startTime = Date.now();

  // 1. Initialize ETL Run Record
  let etlRunId = null;
  const initClient = await pool.connect();
  try {
    const etlRes = await initClient.query(
      `INSERT INTO etl_runs (started_at, dataset_version, records_processed, status)
       VALUES (CURRENT_TIMESTAMP, $1, 0, 'RUNNING')
       RETURNING id;`,
      [DATASET_VERSION]
    );
    etlRunId = etlRes.rows[0].id;
    console.log(`Initialized ETL run record ID: ${etlRunId}`);
  } catch (err) {
    console.error('Failed to initialize ETL run record:', err);
    process.exit(1);
  } finally {
    initClient.release();
  }

  const stageCounts = {};
  let currentStage = '';

  try {
    // ==========================================
    // STAGE 1: Machines Ingestion
    // ==========================================
    currentStage = 'Machines';
    console.log('Stage 1: Ingesting machines...');
    const machinesData = await loadCsvFile(path.join(CLEANED_DIR, 'machines_cleaned.csv'));

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const rows = machinesData.map(row => [
        row.machineID,
        `Machine ${row.machineID}`,
        'Rotary Machine',
        row.model,
        '2015-01-01',
        parseInt(row.age),
        'Bay 2 - Maintenance Wing',
        'FactoryPulse Asset Corp'
      ]);
      await bulkInsert(client, 'machines', ['id', 'name', 'type', 'model', 'installation_date', 'age', 'location', 'manufacturer'], rows, '(id) DO UPDATE SET model = EXCLUDED.model, age = EXCLUDED.age');
      await client.query('COMMIT');
      stageCounts[currentStage] = machinesData.length;
      console.log(`✓ Processed ${machinesData.length} machines successfully.`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    // ==========================================
    // STAGE 2: Telemetry Ingestion (COPY)
    // ==========================================
    currentStage = 'Telemetry Logs';
    console.log('Stage 2: Ingesting high-speed telemetry logs using COPY...');
    const telemetryPath = path.join(CLEANED_DIR, 'telemetry_cleaned.csv');

    if (!fs.existsSync(telemetryPath)) {
      throw new Error(`Cleaned telemetry file missing: ${telemetryPath}`);
    }

    const telClient = await pool.connect();
    try {
      await telClient.query('BEGIN');

      // Create staging table matching CSV column ordering
      await telClient.query(`
        CREATE TEMP TABLE temp_telemetry (
            datetime TIMESTAMP WITH TIME ZONE,
            machineID VARCHAR(50),
            volt NUMERIC(6, 2),
            rotate NUMERIC(6, 2),
            pressure NUMERIC(6, 2),
            vibration NUMERIC(6, 2)
        ) ON COMMIT DROP;
      `);

      const copyStream = telClient.query(copyFrom(`
        COPY temp_telemetry (datetime, machineID, volt, rotate, pressure, vibration)
        FROM STDIN WITH CSV HEADER
      `));

      const fileStream = fs.createReadStream(telemetryPath);
      const limiter = new LimitLineStream(25000);

      await new Promise((resolve, reject) => {
        fileStream.pipe(limiter).pipe(copyStream);
        copyStream.on('finish', resolve);
        copyStream.on('error', reject);
      });

      // Merge from staging table to telemetry_logs
      const mergeRes = await telClient.query(`
        INSERT INTO telemetry_logs (machine_id, recorded_at, volt, rotate, pressure, vibration)
        SELECT machineID, datetime, volt, rotate, pressure, vibration
        FROM temp_telemetry
        ON CONFLICT (machine_id, recorded_at) DO NOTHING;
      `);

      await telClient.query('COMMIT');
      stageCounts[currentStage] = mergeRes.rowCount;
      console.log(`✓ Processed telemetry logs (Loaded: ${mergeRes.rowCount} new readings).`);
    } catch (err) {
      await telClient.query('ROLLBACK');
      throw err;
    } finally {
      telClient.release();
    }

    // ==========================================
    // STAGE 3: Maintenance Logs Ingestion
    // ==========================================
    currentStage = 'Maintenance Logs';
    console.log('Stage 3: Ingesting maintenance logs...');
    const maintenanceData = await loadCsvFile(path.join(CLEANED_DIR, 'maintenance_cleaned.csv'));
    const failuresSet = new Set();

    // Load failures first to determine maintenance type
    const failuresDataForMaint = await loadCsvFile(path.join(CLEANED_DIR, 'failures_cleaned.csv'));
    for (const f of failuresDataForMaint) {
      failuresSet.add(`${f.machineID}_${f.datetime}`);
    }

    const maintClient = await pool.connect();
    try {
      await maintClient.query('BEGIN');
      const rows = maintenanceData.map(row => {
        const machineId = row.machineID;
        const datetime = row.datetime;
        const comp = row.comp;
        const dateObj = new Date(datetime);
        const timestampMs = dateObj.getTime();
        const maintId = `maint-${machineId}-${timestampMs}-${comp}`;
        const isBreakdown = failuresSet.has(`${machineId}_${datetime}`);
        const type = isBreakdown ? 'Breakdown' : 'Scheduled';
        return [
          maintId,
          machineId,
          datetime,
          type,
          comp,
          'Mark Zhang',
          'Standard component service replacement.'
        ];
      });
      await bulkInsert(maintClient, 'maintenance_logs', ['id', 'machine_id', 'date', 'type', 'parts_replaced', 'technician', 'remarks'], rows, '(id) DO NOTHING');
      await maintClient.query('COMMIT');
      stageCounts[currentStage] = maintenanceData.length;
      console.log(`✓ Processed ${maintenanceData.length} maintenance records successfully.`);
    } catch (err) {
      await maintClient.query('ROLLBACK');
      throw err;
    } finally {
      maintClient.release();
    }

    // ==========================================
    // STAGE 4: Failures Ingestion
    // ==========================================
    currentStage = 'Failures';
    console.log('Stage 4: Ingesting failures...');
    const failuresData = await loadCsvFile(path.join(CLEANED_DIR, 'failures_cleaned.csv'));

    const failClient = await pool.connect();
    try {
      await failClient.query('BEGIN');
      const rows = failuresData.map(row => {
        const machineId = row.machineID;
        const datetime = row.datetime;
        const comp = row.failure;
        const timestampMs = new Date(datetime).getTime();
        const failId = `fail-${machineId}-${timestampMs}-${comp}`;
        return [failId, machineId, datetime, comp];
      });
      await bulkInsert(failClient, 'failures', ['id', 'machine_id', 'timestamp', 'component'], rows, '(id) DO NOTHING');
      await failClient.query('COMMIT');
      stageCounts[currentStage] = failuresData.length;
      console.log(`✓ Processed ${failuresData.length} failures records successfully.`);
    } catch (err) {
      await failClient.query('ROLLBACK');
      throw err;
    } finally {
      failClient.release();
    }

    // ==========================================
    // STAGE 5: Errors Ingestion
    // ==========================================
    currentStage = 'Errors';
    console.log('Stage 5: Ingesting errors...');
    const errorsData = await loadCsvFile(path.join(CLEANED_DIR, 'errors_cleaned.csv'));

    const errClient = await pool.connect();
    try {
      await errClient.query('BEGIN');
      const rows = errorsData.map(row => {
        const machineId = row.machineID;
        const datetime = row.datetime;
        const errorID = row.errorID;
        const timestampMs = new Date(datetime).getTime();
        const errId = `err-${machineId}-${timestampMs}-${errorID}`;
        return [errId, machineId, datetime, errorID];
      });
      await bulkInsert(errClient, 'errors', ['id', 'machine_id', 'timestamp', 'error_code'], rows, '(id) DO NOTHING');
      await errClient.query('COMMIT');
      stageCounts[currentStage] = errorsData.length;
      console.log(`✓ Processed ${errorsData.length} errors records successfully.`);
    } catch (err) {
      await errClient.query('ROLLBACK');
      throw err;
    } finally {
      errClient.release();
    }

    // ==========================================
    // STAGE 6: Machine KPIs Ingestion
    // ==========================================
    currentStage = 'Machine KPIs';
    console.log('Stage 6: Ingesting machine KPIs summary...');
    const kpiData = await loadCsvFile(path.join(REPORTS_DIR, 'kpi_summary.csv'));

    // We choose a fixed date for the run calculation to make it repeatable and upsertable
    const calculationDate = new Date('2026-08-07T10:00:00Z');

    const kpiClient = await pool.connect();
    try {
      await kpiClient.query('BEGIN');
      const rows = kpiData.map(row => {
        const machineId = row['Machine ID'];
        const healthIndex = parseFloat(row['Health Index']);
        const riskScore = parseFloat(row['Risk Score']);
        const stabilityScore = parseFloat(row['Stability Score']);
        const reliabilityScore = parseFloat(row['Reliability Score']);
        const availabilityScore = parseFloat(row['Availability Score']);
        const maintCount = parseInt(row['Maintenance Count']);
        const failCount = parseInt(row['Failure Count']);
        const errCount = parseInt(row['Error Count']);
        const priority = row['Maintenance Priority'];
        return [
          machineId, healthIndex, riskScore, stabilityScore, reliabilityScore,
          availabilityScore, maintCount, failCount, errCount, priority, calculationDate
        ];
      });
      await bulkInsert(kpiClient, 'machine_kpis', [
        'machine_id', 'health_index', 'risk_score', 'stability_score', 'reliability_score',
        'availability_score', 'maintenance_count', 'failure_count', 'error_count', 'maintenance_priority', 'calculated_at'
      ], rows, `(machine_id, calculated_at) DO UPDATE SET
        health_index = EXCLUDED.health_index,
        risk_score = EXCLUDED.risk_score,
        stability_score = EXCLUDED.stability_score,
        reliability_score = EXCLUDED.reliability_score,
        availability_score = EXCLUDED.availability_score,
        maintenance_priority = EXCLUDED.maintenance_priority`);
      await kpiClient.query('COMMIT');
      stageCounts[currentStage] = kpiData.length;
      console.log(`✓ Processed ${kpiData.length} KPI records successfully.`);
    } catch (err) {
      await kpiClient.query('ROLLBACK');
      throw err;
    } finally {
      kpiClient.release();
    }

    // ==========================================
    // STAGE 7: Time-series Metrics Ingestion (COPY)
    // ==========================================
    currentStage = 'Time-series Metrics';
    console.log('Stage 7: Ingesting rolling health time-series metrics using COPY...');
    const rollHealthPath = path.join(REPORTS_DIR, 'rolling_health.csv');

    if (!fs.existsSync(rollHealthPath)) {
      throw new Error(`Rolling health file missing: ${rollHealthPath}`);
    }

    const tsClient = await pool.connect();
    try {
      await tsClient.query('BEGIN');

      // Create staging table matching CSV column ordering
      await tsClient.query(`
        CREATE TEMP TABLE temp_time_series (
            datetime TIMESTAMP WITH TIME ZONE,
            machineID VARCHAR(50),
            volt_roll_mean NUMERIC(8, 2),
            pressure_roll_mean NUMERIC(8, 2),
            vibration_roll_mean NUMERIC(8, 2),
            health_index NUMERIC(5, 2)
        ) ON COMMIT DROP;
      `);

      const tsCopyStream = tsClient.query(copyFrom(`
        COPY temp_time_series (datetime, machineID, volt_roll_mean, pressure_roll_mean, vibration_roll_mean, health_index)
        FROM STDIN WITH CSV HEADER
      `));

      const fileStream = fs.createReadStream(rollHealthPath);
      const limiter = new LimitLineStream(25000);

      await new Promise((resolve, reject) => {
        fileStream.pipe(limiter).pipe(tsCopyStream);
        tsCopyStream.on('finish', resolve);
        tsCopyStream.on('error', reject);
      });

      // Merge from staging table to time_series_metrics
      const mergeRes = await tsClient.query(`
        INSERT INTO time_series_metrics (machine_id, timestamp, volt_roll_mean, pressure_roll_mean, vibration_roll_mean, health_index)
        SELECT machineID, datetime, volt_roll_mean, pressure_roll_mean, vibration_roll_mean, health_index
        FROM temp_time_series
        ON CONFLICT (machine_id, timestamp) DO NOTHING;
      `);

      await tsClient.query('COMMIT');
      stageCounts[currentStage] = mergeRes.rowCount;
      console.log(`✓ Processed time-series rolling logs (Loaded: ${mergeRes.rowCount} new logs).`);
    } catch (err) {
      await tsClient.query('ROLLBACK');
      throw err;
    } finally {
      tsClient.release();
    }

    // ==========================================
    // STAGE 8: Correlation Metrics Ingestion
    // ==========================================
    currentStage = 'Correlation Metrics';
    console.log('Stage 8: Ingesting sensor drift correlation metrics...');
    const driftData = await loadCsvFile(path.join(REPORTS_DIR, 'sensor_drift.csv'));

    const driftClient = await pool.connect();
    try {
      await driftClient.query('BEGIN');
      const rows = driftData.map(row => [
        row.machineID,
        row.sensor,
        parseFloat(row.slope),
        parseFloat(row.intercept),
        row.classification
      ]);
      await bulkInsert(driftClient, 'correlation_metrics', ['machine_id', 'sensor', 'slope', 'intercept', 'classification'], rows, `(machine_id, sensor) DO UPDATE SET
        slope = EXCLUDED.slope,
        intercept = EXCLUDED.intercept,
        classification = EXCLUDED.classification`);
      await driftClient.query('COMMIT');
      stageCounts[currentStage] = driftData.length;
      console.log(`✓ Processed ${driftData.length} correlation records successfully.`);
    } catch (err) {
      await driftClient.query('ROLLBACK');
      throw err;
    } finally {
      driftClient.release();
    }

    // ==========================================
    // STAGE 9: Risk Assessments Ingestion
    // ==========================================
    currentStage = 'Risk Assessments';
    console.log('Stage 9: Ingesting machine risk assessments...');
    const riskData = await loadCsvFile(path.join(REPORTS_DIR, 'machine_risk_summary.csv'));

    // Fixed assessment date
    const assessmentDate = new Date('2026-08-07T10:00:00Z');

    const riskClient = await pool.connect();
    try {
      await riskClient.query('BEGIN');
      const rows = riskData.map(row => [
        row['Machine ID'],
        parseFloat(row['Calculated Risk Score']),
        parseFloat(row['Failure Probability']),
        row['Risk Level'],
        row['Maintenance Window'],
        row['Primary Recommendation'],
        row['Action Recommendations'],
        row['Likely Cause'],
        parseFloat(row['Cause Confidence']),
        assessmentDate
      ]);
      await bulkInsert(riskClient, 'risk_assessments', [
        'machine_id', 'risk_score', 'failure_probability', 'risk_level', 'maintenance_window',
        'primary_recommendation', 'action_recommendations', 'likely_cause', 'cause_confidence', 'assessed_at'
      ], rows, `(machine_id, assessed_at) DO UPDATE SET
        risk_score = EXCLUDED.risk_score,
        failure_probability = EXCLUDED.failure_probability,
        risk_level = EXCLUDED.risk_level,
        maintenance_window = EXCLUDED.maintenance_window,
        likely_cause = EXCLUDED.likely_cause,
        cause_confidence = EXCLUDED.cause_confidence`);
      await riskClient.query('COMMIT');
      stageCounts[currentStage] = riskData.length;
      console.log(`✓ Processed ${riskData.length} risk assessments successfully.`);
    } catch (err) {
      await riskClient.query('ROLLBACK');
      throw err;
    } finally {
      riskClient.release();
    }

    // ==========================================
    // STAGE 10: Anomaly Events Ingestion (COPY)
    // ==========================================
    currentStage = 'Anomaly Events';
    console.log('Stage 10: Processing and bulk copying anomaly events from report...');
    const anomalyPath = path.join(REPORTS_DIR, 'anomaly_report.csv');

    if (!fs.existsSync(anomalyPath)) {
      throw new Error(`Anomaly report file missing: ${anomalyPath}`);
    }

    const anomClient = await pool.connect();
    try {
      await anomClient.query('BEGIN');

      // Create staging table for split anomalies
      await anomClient.query(`
        CREATE TEMP TABLE temp_anomaly_events (
            machine_id VARCHAR(50),
            timestamp TIMESTAMP WITH TIME ZONE,
            sensor VARCHAR(50),
            severity VARCHAR(50),
            severity_score INT,
            anomaly_type VARCHAR(100)
        ) ON COMMIT DROP;
      `);

      const anomCopyStream = anomClient.query(copyFrom(`
        COPY temp_anomaly_events (machine_id, timestamp, sensor, severity, severity_score, anomaly_type)
        FROM STDIN WITH CSV
      `));

      const fileStream = fs.createReadStream(anomalyPath);
      const limiter = new LimitLineStream(30000);
      const transformer = new AnomalyTransformStream();

      await new Promise((resolve, reject) => {
        fileStream.pipe(limiter).pipe(transformer).pipe(anomCopyStream);
        anomCopyStream.on('finish', resolve);
        anomCopyStream.on('error', reject);
      });

      // Merge anomalies from staging table using ON CONFLICT DO NOTHING
      const mergeRes = await anomClient.query(`
        INSERT INTO anomaly_events (machine_id, timestamp, sensor, severity, severity_score, anomaly_type)
        SELECT machine_id, timestamp, sensor, severity, severity_score, anomaly_type
        FROM temp_anomaly_events
        ON CONFLICT (machine_id, timestamp, sensor, anomaly_type) DO NOTHING;
      `);

      await anomClient.query('COMMIT');
      stageCounts[currentStage] = mergeRes.rowCount;
      console.log(`✓ Processed anomaly events (Loaded: ${mergeRes.rowCount} new events).`);
    } catch (err) {
      await anomClient.query('ROLLBACK');
      throw err;
    } finally {
      anomClient.release();
    }

    // ==========================================
    // STAGE 11: Alert Generation & Deduplication
    // ==========================================
    currentStage = 'Alerts';
    console.log('Stage 11: Generating alerts from assessments...');

    const alertClient = await pool.connect();
    try {
      await alertClient.query('BEGIN');
      const timestampMs = assessmentDate.getTime();
      const selectAssessmentsQuery = `
        SELECT machine_id, risk_level, failure_probability, likely_cause, primary_recommendation, action_recommendations
        FROM risk_assessments
        WHERE assessed_at = $1 AND (risk_level = 'Critical' OR failure_probability >= 70.0);
      `;
      const assessmentsRes = await alertClient.query(selectAssessmentsQuery, [assessmentDate]);

      const rows = assessmentsRes.rows.map(row => {
        const machineId = row.machine_id;
        const likelyCause = row.likely_cause;
        const primRec = row.primary_recommendation;
        const actionRec = row.action_recommendations || '';
        const alertId = `alert-risk-${machineId}-${timestampMs}`;
        const alertTitle = `Critical Failure Risk Alert: Likely Cause - ${likelyCause}`;
        const suggestedAction = `${primRec}; Actions: ${actionRec}`.substring(0, 1000);
        return [alertId, machineId, 'Critical', assessmentDate, alertTitle, suggestedAction, false];
      });
      await bulkInsert(alertClient, 'alerts', ['id', 'machine_id', 'severity', 'timestamp', 'title', 'suggested_action', 'acknowledged'], rows, '(id) DO NOTHING');

      await alertClient.query('COMMIT');
      stageCounts[currentStage] = rows.length;
      console.log(`✓ Processed alerts (Generated ${rows.length} new alerts).`);
    } catch (err) {
      await alertClient.query('ROLLBACK');
      throw err;
    } finally {
      alertClient.release();
    }

    // ==========================================
    // STAGE 12: ETL Run Completion
    // ==========================================
    currentStage = 'ETL Runs';
    const finalClient = await pool.connect();
    const totalProcessedRecords = Object.values(stageCounts).reduce((a, b) => a + b, 0);
    try {
      await finalClient.query(
        `UPDATE etl_runs 
         SET completed_at = CURRENT_TIMESTAMP, 
             records_processed = $1, 
             status = 'SUCCESS'
         WHERE id = $2;`,
        [totalProcessedRecords, etlRunId]
      );
      stageCounts[currentStage] = 1;
      console.log(`✓ ETL Run Completed. Processed: ${totalProcessedRecords} rows.`);
    } finally {
      finalClient.release();
    }

    const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log('\n=========================================');
    console.log('✓ SUCCESS: Azure Ingestion Import Completed!');
    console.log(`Total Duration: ${durationSec} seconds`);
    console.log('=========================================');
    console.log(stageCounts);
    console.log('=========================================\n');

  } catch (error) {
    console.error(`\n✗ INGESTION ERROR in stage "${currentStage}":`, error);

    // Mark ETL run as FAILED
    if (etlRunId) {
      const failClient = await pool.connect();
      try {
        await failClient.query(
          `UPDATE etl_runs 
           SET completed_at = CURRENT_TIMESTAMP, 
               status = 'FAILED', 
               error_message = $1
           WHERE id = $2;`,
          [`Stage "${currentStage}" failed: ${error.message}`, etlRunId]
        );
        console.log(`Updated ETL run ${etlRunId} status to FAILED.`);
      } catch (dbErr) {
        console.error('Failed to log failure into etl_runs:', dbErr);
      } finally {
        failClient.release();
      }
    }
    process.exit(1);
  }
};

if (require.main === module) {
  importAzureCSV();
}

module.exports = importAzureCSV;
