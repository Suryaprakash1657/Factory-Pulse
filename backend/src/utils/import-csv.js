const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { pool } = require('../config/db');
const { calculateHealthScore } = require('./healthscore');

// Helper to determine the failure reason from AI4I columns
const getFailureReason = (row) => {
  const reasons = [];
  if (row.TWF === '1') reasons.push('Tool Wear Failure (TWF)');
  if (row.HDF === '1') reasons.push('Heat Dissipation Failure (HDF)');
  if (row.PWF === '1') reasons.push('Power Failure (PWF)');
  if (row.OSF === '1') reasons.push('Overstrain Failure (OSF)');
  if (row.RNF === '1') reasons.push('Random Failure (RNF)');
  if (reasons.length === 0 && row['Machine failure'] === '1') reasons.push('Unspecified Machine Failure');
  return reasons.join(', ');
};

// Helper to get suggested actions based on failure modes
const getSuggestedAction = (row) => {
  if (row.TWF === '1') return 'Replace the cutting tool immediately. Calibrate spindle tool wear parameters.';
  if (row.HDF === '1') return 'Check coolant level and flow rate. Clean heat dissipation vents and filter.';
  if (row.PWF === '1') return 'Check supply voltage and electrical feed line. Inspect motor drive circuits.';
  if (row.OSF === '1') return 'Reduce spindle load and feed rate. Inspect workpiece material hardness.';
  return 'Inspect machine spindle alignment and run diagnostics test.';
};

const importCSV = async () => {
  const csvFilePath = path.join(__dirname, '../../database/AI4I_2020.csv');
  console.log(`Starting CSV import from: ${csvFilePath}`);

  if (!fs.existsSync(csvFilePath)) {
    console.error(`Error: CSV file not found at ${csvFilePath}`);
    process.exit(1);
  }

  const startTime = Date.now();
  const client = await pool.connect();

  let totalRows = 0;
  let savedLogs = 0;
  let skippedDuplicates = 0;
  let createdMachines = 0;
  let createdAlerts = 0;
  let errorCount = 0;

  // Fixed baseline date to ensure repeatable, deterministic timestamps
  const baselineDate = new Date('2026-07-01T00:00:00Z');

  try {
    // 1. Fetch existing machine IDs to avoid redundant lookups
    const machinesRes = await client.query('SELECT id FROM machines;');
    const existingMachines = new Set(machinesRes.rows.map((r) => r.id));

    // 2. Fetch current system settings thresholds
    const settingsRes = await client.query(
      'SELECT temp_threshold, tool_wear_threshold, vibration_threshold FROM system_settings ORDER BY id ASC LIMIT 1;'
    );
    const thresholds = settingsRes.rows[0] || {
      temp_threshold: 85.0,
      tool_wear_threshold: 75.0,
      vibration_threshold: 4.0,
    };

    console.log('Using thresholds:', thresholds);

    // 3. Start database transaction
    await client.query('BEGIN');

    const rows = [];
    
    // Parse CSV file
    await new Promise((resolve, reject) => {
      fs.createReadStream(csvFilePath)
        .pipe(csv({
          mapHeaders: ({ header }) => header.replace(/^\uFEFF/, '').trim()
        }))
        .on('data', (data) => rows.push(data))
        .on('end', resolve)
        .on('error', reject);
    });

    console.log(`Parsed ${rows.length} rows from CSV. Processing database insertions...`);

    // 4. Loop through and process rows
    for (const row of rows) {
      totalRows++;

      // Validation
      const udi = parseInt(row.UDI);
      const machineId = row['Product ID'];
      const rawTempK = parseFloat(row['Air temperature [K]']);
      const rawProcTempK = parseFloat(row['Process temperature [K]']);
      const rawSpeed = parseFloat(row['Rotational speed [rpm]']);
      const rawTorque = parseFloat(row['Torque [Nm]']);
      const rawToolWearMin = parseFloat(row['Tool wear [min]']);

      if (isNaN(udi) || !machineId || isNaN(rawTempK) || isNaN(rawProcTempK) || isNaN(rawSpeed) || isNaN(rawTorque) || isNaN(rawToolWearMin)) {
        errorCount++;
        continue;
      }

      // Column Mappings
      const temperature = parseFloat((rawProcTempK - 273.15).toFixed(2)); // Kelvin to Celsius
      const toolWear = rawToolWearMin;
      const vibration = parseFloat(((rawSpeed * rawTorque) / 30000.0).toFixed(2)); // Synthetic vibration
      const hasFailure = row['Machine failure'] === '1';

      // Calculate health score using healthscore.js utility
      let healthScore = calculateHealthScore(temperature, toolWear, vibration, thresholds);
      if (hasFailure) {
        // Boost penalty for actual failures
        healthScore = Math.min(healthScore, 35); 
      }

      // Determine machine status
      let status = 'Healthy';
      if (healthScore < 50 || hasFailure) {
        status = 'Critical';
      } else if (healthScore < 85) {
        status = 'Warning';
      }

      // Sequential timestamp spaced at 5-minute intervals starting from baseline
      const recordedAt = new Date(baselineDate.getTime() + udi * 5 * 60 * 1000);

      // Create machine dynamically if it does not exist
      if (!existingMachines.has(machineId)) {
        const variantType = row.Type === 'L' ? 'Low Variant' : row.Type === 'M' ? 'Medium Variant' : 'High Variant';
        await client.query(
          `INSERT INTO machines (id, name, type, model, installation_date, temperature, tool_wear, vibration, health_score, status, location, manufacturer)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12);`,
          [
            machineId,
            `Milling Machine ${machineId}`,
            'Milling Machine',
            variantType,
            '2023-01-01',
            temperature,
            toolWear,
            vibration,
            healthScore,
            status,
            'Bay 1 - Machining Wing',
            'Precision Corp',
          ]
        );
        existingMachines.add(machineId);
        createdMachines++;
      } else {
        // Update existing machine's current status and telemetry parameters
        await client.query(
          `UPDATE machines 
           SET temperature = $1, tool_wear = $2, vibration = $3, health_score = $4, status = $5, updated_at = CURRENT_TIMESTAMP
           WHERE id = $6;`,
          [temperature, toolWear, vibration, healthScore, status, machineId]
        );
      }

      // Insert telemetry log with duplicate prevention (ON CONFLICT DO NOTHING)
      const telemetryRes = await client.query(
        `INSERT INTO telemetry_logs (machine_id, temperature, tool_wear, vibration, recorded_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (machine_id, recorded_at) DO NOTHING
         RETURNING id;`,
        [machineId, temperature, toolWear, vibration, recordedAt]
      );

      if (telemetryRes.rowCount > 0) {
        savedLogs++;

        // If telemetry contains failure, generate alert via AlertService/AlertModel
        if (hasFailure) {
          const alertId = `alert-${machineId}-${recordedAt.getTime()}`;
          const alertTitle = `Failure on machine ${machineId}: ${getFailureReason(row)}`;
          const suggestedAction = getSuggestedAction(row);
          const alertSeverity = (row.TWF === '1' || row.HDF === '1' || row.PWF === '1' || row.OSF === '1') ? 'Critical' : 'Warning';

          // We require the AlertModel dynamically inside loop to run directly on transaction client
          const AlertModel = require('../models/alert.model');
          await AlertModel.create({
            id: alertId,
            machineId,
            severity: alertSeverity,
            timestamp: recordedAt,
            title: alertTitle,
            suggestedAction,
            acknowledged: false
          }, client); // Pass client to keep it inside the transaction!

          createdAlerts++;
        }
      } else {
        skippedDuplicates++;
      }
    }

    // 5. Commit transaction
    await client.query('COMMIT');
    console.log('✓ Database transaction committed successfully.');

  } catch (error) {
    // Rollback transaction in case of failure
    await client.query('ROLLBACK');
    console.error('✗ CSV Import transaction rolled back due to error:', error);
    errorCount++;
  } finally {
    client.release();
  }

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log('\n--- IMPORT SUMMARY ---');
  console.log(`Processed Rows:       ${totalRows}`);
  console.log(`Machines Created:     ${createdMachines}`);
  console.log(`Telemetry Saved:      ${savedLogs}`);
  console.log(`Duplicates Skipped:   ${skippedDuplicates}`);
  console.log(`Alerts Generated:     ${createdAlerts}`);
  console.log(`Errors Logged:        ${errorCount}`);
  console.log(`Total Duration:       ${durationSec} seconds`);
  console.log('----------------------\n');
};

if (require.main === module) {
  importCSV()
    .then(() => {
      console.log('Import operation finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Import process failed:', err);
      process.exit(1);
    });
}

module.exports = importCSV;
