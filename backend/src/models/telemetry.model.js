const db = require('../config/db');
const { calculateHealthScore } = require('../utils/healthscore');

class TelemetryModel {
  static async saveReading(readingData) {
    const { machineId, temperature, toolWear, vibration, volt, rotate, pressure, recordedAt } = readingData;
    
    const result = await db.query(
      `INSERT INTO telemetry_logs (machine_id, temperature, tool_wear, vibration, volt, rotate, pressure, recorded_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, machine_id AS "machineId", temperature, tool_wear AS "toolWear", vibration, volt, rotate, pressure, recorded_at AS "recordedAt", created_at AS "createdAt";`,
      [
        machineId, 
        temperature !== undefined ? temperature : null, 
        toolWear !== undefined ? toolWear : null, 
        vibration, 
        volt !== undefined && volt !== null ? volt : null, 
        rotate !== undefined && rotate !== null ? rotate : null, 
        pressure !== undefined && pressure !== null ? pressure : null, 
        recordedAt || new Date()
      ]
    );
    
    const savedReading = result.rows[0];

    // Fetch previous status of the machine
    const prevMachineRes = await db.query('SELECT status FROM machines WHERE id = $1;', [machineId]);
    const prevStatus = prevMachineRes.rows[0]?.status || 'Healthy';
    
    // Fetch system settings thresholds
    const settingsRes = await db.query(
      'SELECT temp_threshold, tool_wear_threshold, vibration_threshold FROM system_settings ORDER BY id ASC LIMIT 1;'
    );
    const thresholds = settingsRes.rows[0] || {
      temp_threshold: 85.0,
      tool_wear_threshold: 75.0,
      vibration_threshold: 4.0,
    };
    
    // Calculate health score and status
    const healthScore = calculateHealthScore(parseFloat(temperature), parseFloat(toolWear), parseFloat(vibration), thresholds);
    let status = 'Healthy';
    if (healthScore < 50) {
      status = 'Critical';
    } else if (healthScore < 85) {
      status = 'Warning';
    }
    
    // Update machines table with current telemetry and health
    await db.query(
      `UPDATE machines 
       SET temperature = $1, tool_wear = $2, vibration = $3, health_score = $4, status = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6;`,
      [parseFloat(temperature), parseFloat(toolWear), parseFloat(vibration), healthScore, status, machineId]
    );

    // Fetch the latest alert for this machine to implement throttling
    const lastAlertRes = await db.query(
      'SELECT acknowledged, severity FROM alerts WHERE machine_id = $1 ORDER BY timestamp DESC LIMIT 1;',
      [machineId]
    );
    const lastAlert = lastAlertRes.rows[0];

    let shouldCreateAlert = false;
    if (status !== 'Healthy') {
      if (prevStatus === 'Healthy') {
        // Machine has recovered and entered the fault state again
        shouldCreateAlert = true;
      } else if (status !== prevStatus) {
        // Machine transitioned into a different Warning/Critical state
        // Only create a new alert if the previous one has been acknowledged
        if (!lastAlert || lastAlert.acknowledged === true) {
          shouldCreateAlert = true;
        }
      }
    }

    if (shouldCreateAlert) {
      const alertId = `alert-${Date.now()}-${machineId}`;
      let alertTitle = `${machineId} Status Degraded to ${status}`;
      let suggestedAction = "Inspect spindle nodes and clear calibration.";

      const tempLimit = parseFloat(thresholds.temp_threshold || 85.0);
      const wearLimit = parseFloat(thresholds.tool_wear_threshold || 75.0);

      if (parseFloat(temperature) > tempLimit) {
        alertTitle = `${machineId} Spindle Temp Exceeded Limit (${parseFloat(temperature).toFixed(1)}°C)`;
        suggestedAction = "Verify cooling lines and reduce axis feed rate.";
      } else if (parseFloat(toolWear) > wearLimit) {
        alertTitle = `${machineId} Critical Tool Wear detected (${parseFloat(toolWear).toFixed(1)}%)`;
        suggestedAction = "Replace spindle cutter jaws and recalibrate offsets.";
      }

      await db.query(
        `INSERT INTO alerts (id, machine_id, severity, timestamp, title, suggested_action, acknowledged)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP, $4, $5, FALSE)
         ON CONFLICT (id) DO NOTHING;`,
        [alertId, machineId, status, alertTitle, suggestedAction]
      );
    }
    // Run retention cleanup in background if configured
    const retentionDays = parseInt(process.env.TELEMETRY_RETENTION_DAYS);
    if (retentionDays > 0) {
      this.cleanupOldData(retentionDays).catch(err => console.error('Retention error:', err));
    }
    
    return {
      ...savedReading,
      temperature: savedReading.temperature !== null ? parseFloat(savedReading.temperature) : null,
      toolWear: savedReading.toolWear !== null ? parseFloat(savedReading.toolWear) : null,
      vibration: parseFloat(savedReading.vibration),
      volt: parseFloat(savedReading.volt || 0),
      rotate: parseFloat(savedReading.rotate || 0),
      pressure: parseFloat(savedReading.pressure || 0)
    };
  }

  static async getHistoryByMachineId(machineId) {
    const result = await db.query(
      `SELECT id, machine_id AS "machineId", temperature, tool_wear AS "toolWear", vibration, volt, rotate, pressure, recorded_at AS "recordedAt", created_at AS "createdAt"
       FROM telemetry_logs
       WHERE machine_id = $1
       ORDER BY recorded_at DESC;`,
      [machineId]
    );
    
    return result.rows.map(r => ({
      ...r,
      temperature: r.temperature !== null ? parseFloat(r.temperature) : null,
      toolWear: r.toolWear !== null ? parseFloat(r.toolWear) : null,
      vibration: parseFloat(r.vibration),
      volt: parseFloat(r.volt || 0),
      rotate: parseFloat(r.rotate || 0),
      pressure: parseFloat(r.pressure || 0)
    }));
  }

  static async findPaginated({ page = 1, limit = 25, machineId = '', startDate = '', endDate = '' }) {
    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.max(1, parseInt(limit) || 25);
    const offset = (parsedPage - 1) * parsedLimit;
    
    let whereClauses = [];
    let params = [];
    let paramIndex = 1;

    if (machineId) {
      whereClauses.push(`machine_id = $${paramIndex}`);
      params.push(machineId);
      paramIndex++;
    }

    if (startDate) {
      whereClauses.push(`recorded_at >= $${paramIndex}`);
      params.push(new Date(startDate));
      paramIndex++;
    }

    if (endDate) {
      whereClauses.push(`recorded_at <= $${paramIndex}`);
      params.push(new Date(endDate));
      paramIndex++;
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) FROM telemetry_logs ${whereStr};`;
    const countRes = await db.query(countQuery, params);
    const total = parseInt(countRes.rows[0].count);

    const dataQuery = `
      SELECT id, machine_id AS "machineId", temperature, tool_wear AS "toolWear", vibration, volt, rotate, pressure, recorded_at AS "recordedAt", created_at AS "createdAt"
      FROM telemetry_logs
      ${whereStr}
      ORDER BY recorded_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
    `;

    const dataRes = await db.query(dataQuery, [...params, parsedLimit, offset]);

    return {
      data: dataRes.rows.map(r => ({
        ...r,
        temperature: r.temperature !== null ? parseFloat(r.temperature) : null,
        toolWear: r.toolWear !== null ? parseFloat(r.toolWear) : null,
        vibration: parseFloat(r.vibration),
        volt: parseFloat(r.volt || 0),
        rotate: parseFloat(r.rotate || 0),
        pressure: parseFloat(r.pressure || 0)
      })),
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages: Math.ceil(total / parsedLimit)
    };
  }

  static async cleanupOldData(retentionDays) {
    if (!retentionDays || retentionDays <= 0) return;
    try {
      // 1. Prune telemetry_logs
      await db.query(
        `DELETE FROM telemetry_logs 
         WHERE recorded_at < NOW() - $1 * INTERVAL '1 day' 
           AND recorded_at >= '2026-01-01T00:00:00Z';`,
        [retentionDays]
      );

      // 2. Prune time_series_metrics
      await db.query(
        `DELETE FROM time_series_metrics 
         WHERE timestamp < NOW() - $1 * INTERVAL '1 day' 
           AND timestamp >= '2026-01-01T00:00:00Z';`,
        [retentionDays]
      );

      // 3. Prune anomaly_events
      await db.query(
        `DELETE FROM anomaly_events 
         WHERE timestamp < NOW() - $1 * INTERVAL '1 day' 
           AND timestamp >= '2026-01-01T00:00:00Z';`,
        [retentionDays]
      );
    } catch (err) {
      console.error('Failed to run telemetry retention cleanup:', err);
    }
  }
}

module.exports = TelemetryModel;