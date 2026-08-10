// backend/src/models/analytics.model.js

const db = require('../config/db');

class AnalyticsModel {
  // Helper to construct dynamic WHERE filters for date ranges and identifiers
  static buildFilters({ machineId, sensor, severity, anomalyType, startDate, endDate, dateCol = 'timestamp', machineIdCol = 'machine_id' }) {
    const whereClauses = [];
    const params = [];
    let paramIndex = 1;

    if (machineId) {
      whereClauses.push(`${machineIdCol} = $${paramIndex}`);
      params.push(machineId);
      paramIndex++;
    }

    if (sensor) {
      whereClauses.push(`sensor = $${paramIndex}`);
      params.push(sensor);
      paramIndex++;
    }

    if (severity) {
      whereClauses.push(`severity = $${paramIndex}`);
      params.push(severity);
      paramIndex++;
    }

    if (anomalyType) {
      whereClauses.push(`anomaly_type = $${paramIndex}`);
      params.push(anomalyType);
      paramIndex++;
    }

    if (startDate) {
      whereClauses.push(`${dateCol} >= $${paramIndex}`);
      params.push(new Date(startDate));
      paramIndex++;
    }

    if (endDate) {
      whereClauses.push(`${dateCol} <= $${paramIndex}`);
      params.push(new Date(endDate));
      paramIndex++;
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    return { whereStr, params, nextParamIndex: paramIndex };
  }

  // ==========================================
  // A. KPI METRICS
  // ==========================================

  static async getFleetKPISummary() {
    const latestCalcRes = await db.query('SELECT MAX(calculated_at) AS latest FROM machine_kpis;');
    const latestDate = latestCalcRes.rows[0].latest;

    if (!latestDate) {
      return { averages: {}, priorityDistribution: [] };
    }

    const statsRes = await db.query(
      `SELECT 
         AVG(health_index)::numeric(5,2) AS "avgHealth",
         AVG(risk_score)::numeric(5,2) AS "avgRisk",
         AVG(stability_score)::numeric(5,2) AS "avgStability",
         AVG(reliability_score)::numeric(5,2) AS "avgReliability",
         AVG(availability_score)::numeric(5,2) AS "avgAvailability"
       FROM machine_kpis
       WHERE calculated_at = $1;`,
      [latestDate]
    );

    const distRes = await db.query(
      `SELECT maintenance_priority AS priority, COUNT(*)::integer AS count
       FROM machine_kpis
       WHERE calculated_at = $1
       GROUP BY maintenance_priority
       ORDER BY count DESC;`,
      [latestDate]
    );

    return {
      averages: statsRes.rows[0] || {},
      priorityDistribution: distRes.rows
    };
  }

  static async getPaginatedMachineKPIs({ page = 1, limit = 25 }) {
    const offset = (page - 1) * limit;
    
    const countRes = await db.query('SELECT COUNT(*) FROM machines;');
    const total = parseInt(countRes.rows[0].count);

    const queryStr = `
      SELECT m.id, m.name, m.model,
             k.health_index AS "healthIndex",
             k.risk_score AS "riskScore",
             k.stability_score AS "stabilityScore",
             k.reliability_score AS "reliabilityScore",
             k.availability_score AS "availabilityScore",
             k.maintenance_priority AS "maintenancePriority",
             k.calculated_at AS "calculatedAt"
      FROM machines m
      LEFT JOIN LATERAL (
          SELECT * FROM machine_kpis 
          WHERE machine_id = m.id 
          ORDER BY calculated_at DESC LIMIT 1
      ) k ON TRUE
      ORDER BY m.id ASC
      LIMIT $1 OFFSET $2;
    `;
    const dataRes = await db.query(queryStr, [limit, offset]);

    return {
      data: dataRes.rows.map(r => ({
        ...r,
        healthIndex: r.healthIndex ? parseFloat(r.healthIndex) : null,
        riskScore: r.riskScore ? parseFloat(r.riskScore) : null,
        stabilityScore: r.stabilityScore ? parseFloat(r.stabilityScore) : null,
        reliabilityScore: r.reliabilityScore ? parseFloat(r.reliabilityScore) : null,
        availabilityScore: r.availabilityScore ? parseFloat(r.availabilityScore) : null
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    };
  }

  static async getMachineKPIHistory(machineId) {
    const result = await db.query(
      `SELECT 
         id, health_index AS "healthIndex", risk_score AS "riskScore", 
         stability_score AS "stabilityScore", reliability_score AS "reliabilityScore", 
         availability_score AS "availabilityScore", maintenance_priority AS "maintenancePriority", 
         calculated_at AS "calculatedAt"
       FROM machine_kpis
       WHERE machine_id = $1
       ORDER BY calculated_at DESC;`,
      [machineId]
    );
    return result.rows.map(r => ({
      ...r,
      healthIndex: parseFloat(r.healthIndex),
      riskScore: parseFloat(r.riskScore),
      stabilityScore: parseFloat(r.stabilityScore),
      reliabilityScore: parseFloat(r.reliabilityScore),
      availabilityScore: parseFloat(r.availabilityScore)
    }));
  }

  // ==========================================
  // B. ANOMALY METRICS
  // ==========================================

  static async getAnomalySummary(filters = {}) {
    const { whereStr, params } = this.buildFilters({ ...filters, dateCol: 'timestamp' });

    const totalRes = await db.query(`SELECT COUNT(*)::integer AS total FROM anomaly_events ${whereStr};`, params);
    
    const severityRes = await db.query(
      `SELECT severity, COUNT(*)::integer AS count 
       FROM anomaly_events 
       ${whereStr} 
       GROUP BY severity;`,
      params
    );

    const sensorRes = await db.query(
      `SELECT sensor, COUNT(*)::integer AS count 
       FROM anomaly_events 
       ${whereStr} 
       GROUP BY sensor;`,
      params
    );

    const topMachinesRes = await db.query(
      `SELECT machine_id AS "machineId", COUNT(*)::integer AS count 
       FROM anomaly_events 
       ${whereStr} 
       GROUP BY machine_id 
       ORDER BY count DESC 
       LIMIT 10;`,
      params
    );

    return {
      total: totalRes.rows[0].total || 0,
      severityDistribution: severityRes.rows,
      sensorDistribution: sensorRes.rows,
      topMachines: topMachinesRes.rows
    };
  }

  static async getAnomalyTimeline(filters = {}) {
    const { whereStr, params } = this.buildFilters({ ...filters, dateCol: 'timestamp' });

    const timelineRes = await db.query(
      `SELECT DATE_TRUNC('day', timestamp) AS date, COUNT(*)::integer AS count
       FROM anomaly_events
       ${whereStr}
       GROUP BY date
       ORDER BY date ASC;`,
      params
    );

    return timelineRes.rows;
  }

  static async getPaginatedAnomalies(filters = {}) {
    const page = filters.page || 1;
    const limit = filters.limit || 25;
    const offset = (page - 1) * limit;

    const { whereStr, params, nextParamIndex } = this.buildFilters({ ...filters, dateCol: 'timestamp' });

    const countRes = await db.query(`SELECT COUNT(*) FROM anomaly_events ${whereStr};`, params);
    const total = parseInt(countRes.rows[0].count);

    const queryStr = `
      SELECT id, machine_id AS "machineId", timestamp, sensor, severity, 
             severity_score AS "severityScore", anomaly_type AS "anomalyType"
      FROM anomaly_events
      ${whereStr}
      ORDER BY timestamp DESC
      LIMIT $${nextParamIndex} OFFSET $${nextParamIndex + 1};
    `;

    const dataRes = await db.query(queryStr, [...params, limit, offset]);

    return {
      data: dataRes.rows,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    };
  }

  static async getMachineAnomalyHistory(machineId, filters = {}) {
    return this.getPaginatedAnomalies({ ...filters, machineId });
  }

  // ==========================================
  // C. RISK METRICS
  // ==========================================

  static async getFleetRiskSummary() {
    const latestAssessRes = await db.query('SELECT MAX(assessed_at) AS latest FROM risk_assessments;');
    const latestDate = latestAssessRes.rows[0].latest;

    if (!latestDate) {
      return { riskLevelDistribution: [] };
    }

    const distRes = await db.query(
      `SELECT risk_level AS "riskLevel", COUNT(*)::integer AS count
       FROM risk_assessments
       WHERE assessed_at = $1
       GROUP BY risk_level
       ORDER BY count DESC;`,
      [latestDate]
    );

    return {
      riskLevelDistribution: distRes.rows
    };
  }

  static async getTopHighRiskMachines() {
    const queryStr = `
      SELECT m.id, m.name,
             r.risk_score AS "riskScore",
             r.failure_probability AS "failureProbability",
             r.risk_level AS "riskLevel",
             r.likely_cause AS "likelyCause",
             r.cause_confidence AS "causeConfidence",
             r.assessed_at AS "assessedAt"
      FROM machines m
      INNER JOIN LATERAL (
          SELECT * FROM risk_assessments 
          WHERE machine_id = m.id 
          ORDER BY assessed_at DESC LIMIT 1
      ) r ON TRUE
      ORDER BY r.risk_score DESC
      LIMIT 10;
    `;
    const res = await db.query(queryStr);
    return res.rows.map(r => ({
      ...r,
      riskScore: parseFloat(r.riskScore),
      failureProbability: parseFloat(r.failureProbability),
      causeConfidence: parseFloat(r.causeConfidence)
    }));
  }

  static async getPaginatedRiskAssessments({ page = 1, limit = 25 }) {
    const offset = (page - 1) * limit;

    const countRes = await db.query('SELECT COUNT(*) FROM machines;');
    const total = parseInt(countRes.rows[0].count);

    const queryStr = `
      SELECT m.id, m.name,
             r.risk_score AS "riskScore",
             r.failure_probability AS "failureProbability",
             r.risk_level AS "riskLevel",
             r.maintenance_window AS "maintenanceWindow",
             r.primary_recommendation AS "primaryRecommendation",
             r.action_recommendations AS "actionRecommendations",
             r.likely_cause AS "likelyCause",
             r.cause_confidence AS "causeConfidence",
             r.assessed_at AS "assessedAt"
      FROM machines m
      LEFT JOIN LATERAL (
          SELECT * FROM risk_assessments 
          WHERE machine_id = m.id 
          ORDER BY assessed_at DESC LIMIT 1
      ) r ON TRUE
      ORDER BY r.risk_score DESC, m.id ASC
      LIMIT $1 OFFSET $2;
    `;
    const dataRes = await db.query(queryStr, [limit, offset]);

    return {
      data: dataRes.rows.map(r => ({
        ...r,
        riskScore: r.riskScore ? parseFloat(r.riskScore) : null,
        failureProbability: r.failureProbability ? parseFloat(r.failureProbability) : null,
        causeConfidence: r.causeConfidence ? parseFloat(r.causeConfidence) : null
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    };
  }

  static async getMachineRiskHistory(machineId) {
    const res = await db.query(
      `SELECT 
         id, risk_score AS "riskScore", failure_probability AS "failureProbability", 
         risk_level AS "riskLevel", maintenance_window AS "maintenanceWindow", 
         primary_recommendation AS "primaryRecommendation", action_recommendations AS "actionRecommendations", 
         likely_cause AS "likelyCause", cause_confidence AS "causeConfidence", 
         assessed_at AS "assessedAt"
       FROM risk_assessments
       WHERE machine_id = $1
       ORDER BY assessed_at DESC;`,
      [machineId]
    );
    return res.rows.map(r => ({
      ...r,
      riskScore: parseFloat(r.riskScore),
      failureProbability: parseFloat(r.failureProbability),
      causeConfidence: parseFloat(r.causeConfidence)
    }));
  }

  // ==========================================
  // D. TIME-SERIES METRICS
  // ==========================================

  static async getCombinedTimeSeries(machineId, { page = 1, limit = 25, startDate, endDate }) {
    const offset = (page - 1) * limit;

    const { whereStr, params, nextParamIndex } = this.buildFilters({ machineId, startDate, endDate, dateCol: 'recorded_at', machineIdCol: 'machine_id' });

    const countRes = await db.query(`SELECT COUNT(*) FROM telemetry_logs ${whereStr};`, params);
    const total = parseInt(countRes.rows[0].count);

    const queryStr = `
      SELECT t.recorded_at AS timestamp, 
             t.volt, t.rotate, t.pressure, t.vibration, 
             ts.volt_roll_mean AS "voltRollMean", 
             ts.pressure_roll_mean AS "pressureRollMean", 
             ts.vibration_roll_mean AS "vibrationRollMean", 
             ts.health_index AS "healthIndex"
      FROM telemetry_logs t
      LEFT JOIN time_series_metrics ts ON t.machine_id = ts.machine_id AND t.recorded_at = ts.timestamp
      ${whereStr.replace(/recorded_at/g, 't.recorded_at').replace(/machine_id/g, 't.machine_id')}
      ORDER BY t.recorded_at DESC
      LIMIT $${nextParamIndex} OFFSET $${nextParamIndex + 1};
    `;

    const dataRes = await db.query(queryStr, [...params, limit, offset]);

    return {
      data: dataRes.rows.map(r => ({
        timestamp: r.timestamp,
        volt: parseFloat(r.volt || 0),
        rotate: parseFloat(r.rotate || 0),
        pressure: parseFloat(r.pressure || 0),
        vibration: parseFloat(r.vibration || 0),
        voltRollMean: r.voltRollMean ? parseFloat(r.voltRollMean) : null,
        pressureRollMean: r.pressureRollMean ? parseFloat(r.pressureRollMean) : null,
        vibrationRollMean: r.vibrationRollMean ? parseFloat(r.vibrationRollMean) : null,
        healthIndex: r.healthIndex ? parseFloat(r.healthIndex) : null
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    };
  }

  static async getMachineHealthHistory(machineId, { page = 1, limit = 25, startDate, endDate }) {
    const offset = (page - 1) * limit;

    const { whereStr, params, nextParamIndex } = this.buildFilters({ machineId, startDate, endDate, dateCol: 'timestamp' });

    const countRes = await db.query(`SELECT COUNT(*) FROM time_series_metrics ${whereStr};`, params);
    const total = parseInt(countRes.rows[0].count);

    const queryStr = `
      SELECT timestamp, health_index AS "healthIndex"
      FROM time_series_metrics
      ${whereStr}
      ORDER BY timestamp DESC
      LIMIT $${nextParamIndex} OFFSET $${nextParamIndex + 1};
    `;

    const dataRes = await db.query(queryStr, [...params, limit, offset]);

    return {
      data: dataRes.rows.map(r => ({
        timestamp: r.timestamp,
        healthIndex: parseFloat(r.healthIndex || 0)
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    };
  }

  static async getMachineSensorHistory(machineId, { page = 1, limit = 25, startDate, endDate }) {
    const offset = (page - 1) * limit;

    const { whereStr, params, nextParamIndex } = this.buildFilters({ machineId, startDate, endDate, dateCol: 'recorded_at', machineIdCol: 'machine_id' });

    const countRes = await db.query(`SELECT COUNT(*) FROM telemetry_logs ${whereStr};`, params);
    const total = parseInt(countRes.rows[0].count);

    const queryStr = `
      SELECT recorded_at AS timestamp, volt, rotate, pressure, vibration
      FROM telemetry_logs
      ${whereStr}
      ORDER BY recorded_at DESC
      LIMIT $${nextParamIndex} OFFSET $${nextParamIndex + 1};
    `;

    const dataRes = await db.query(queryStr, [...params, limit, offset]);

    return {
      data: dataRes.rows.map(r => ({
        timestamp: r.timestamp,
        volt: parseFloat(r.volt || 0),
        rotate: parseFloat(r.rotate || 0),
        pressure: parseFloat(r.pressure || 0),
        vibration: parseFloat(r.vibration || 0)
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    };
  }

  // ==========================================
  // E. CORRELATION METRICS
  // ==========================================

  static async getFleetDrift() {
    const res = await db.query(
      `SELECT machine_id AS "machineId", sensor, slope, intercept, classification
       FROM correlation_metrics
       ORDER BY machine_id ASC, sensor ASC;`
    );
    return res.rows.map(r => ({
      ...r,
      slope: parseFloat(r.slope),
      intercept: parseFloat(r.intercept)
    }));
  }

  static async getMachineDrift(machineId) {
    const res = await db.query(
      `SELECT machine_id AS "machineId", sensor, slope, intercept, classification
       FROM correlation_metrics
       WHERE machine_id = $1
       ORDER BY sensor ASC;`,
      [machineId]
    );
    return res.rows.map(r => ({
      ...r,
      slope: parseFloat(r.slope),
      intercept: parseFloat(r.intercept)
    }));
  }

  // ==========================================
  // F. FAILURE METRICS
  // ==========================================

  static async getFailureSummary(filters = {}) {
    const { whereStr, params } = this.buildFilters({ ...filters, dateCol: 'timestamp' });

    const totalRes = await db.query(`SELECT COUNT(*)::integer AS total FROM failures ${whereStr};`, params);

    const compRes = await db.query(
      `SELECT component, COUNT(*)::integer AS count 
       FROM failures 
       ${whereStr} 
       GROUP BY component 
       ORDER BY count DESC;`,
      params
    );

    const topRes = await db.query(
      `SELECT machine_id AS "machineId", COUNT(*)::integer AS count
       FROM failures
       ${whereStr}
       GROUP BY machine_id
       ORDER BY count DESC
       LIMIT 10;`,
      params
    );

    return {
      total: totalRes.rows[0].total || 0,
      componentDistribution: compRes.rows,
      topMachines: topRes.rows
    };
  }

  static async getPaginatedFailures(filters = {}) {
    const page = filters.page || 1;
    const limit = filters.limit || 25;
    const offset = (page - 1) * limit;

    const { whereStr, params, nextParamIndex } = this.buildFilters({ ...filters, dateCol: 'timestamp' });

    const countRes = await db.query(`SELECT COUNT(*) FROM failures ${whereStr};`, params);
    const total = parseInt(countRes.rows[0].count);

    const queryStr = `
      SELECT id, machine_id AS "machineId", timestamp, component
      FROM failures
      ${whereStr}
      ORDER BY timestamp DESC
      LIMIT $${nextParamIndex} OFFSET $${nextParamIndex + 1};
    `;

    const dataRes = await db.query(queryStr, [...params, limit, offset]);

    return {
      data: dataRes.rows,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    };
  }

  // ==========================================
  // G. ERROR METRICS
  // ==========================================

  static async getErrorSummary(filters = {}) {
    const { whereStr, params } = this.buildFilters({ ...filters, dateCol: 'timestamp' });

    const totalRes = await db.query(`SELECT COUNT(*)::integer AS total FROM errors ${whereStr};`, params);

    const errCodeRes = await db.query(
      `SELECT error_code AS "errorCode", COUNT(*)::integer AS count 
       FROM errors 
       ${whereStr} 
       GROUP BY error_code 
       ORDER BY count DESC;`,
      params
    );

    const topRes = await db.query(
      `SELECT machine_id AS "machineId", COUNT(*)::integer AS count
       FROM errors
       ${whereStr}
       GROUP BY machine_id
       ORDER BY count DESC
       LIMIT 10;`,
      params
    );

    return {
      total: totalRes.rows[0].total || 0,
      errorCodeDistribution: errCodeRes.rows,
      topMachines: topRes.rows
    };
  }

  static async getPaginatedErrors(filters = {}) {
    const page = filters.page || 1;
    const limit = filters.limit || 25;
    const offset = (page - 1) * limit;

    const { whereStr, params, nextParamIndex } = this.buildFilters({ ...filters, dateCol: 'timestamp' });

    const countRes = await db.query(`SELECT COUNT(*) FROM errors ${whereStr};`, params);
    const total = parseInt(countRes.rows[0].count);

    const queryStr = `
      SELECT id, machine_id AS "machineId", timestamp, error_code AS "errorCode"
      FROM errors
      ${whereStr}
      ORDER BY timestamp DESC
      LIMIT $${nextParamIndex} OFFSET $${nextParamIndex + 1};
    `;

    const dataRes = await db.query(queryStr, [...params, limit, offset]);

    return {
      data: dataRes.rows,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    };
  }

  static async getAnalyticsOverview() {
    const machineStatsQuery = `
      SELECT 
        COUNT(*)::integer AS "totalMachines",
        COUNT(CASE WHEN status_resolved = 'Healthy' THEN 1 END)::integer AS "healthyMachines",
        COUNT(CASE WHEN status_resolved = 'Warning' THEN 1 END)::integer AS "warningMachines",
        COUNT(CASE WHEN status_resolved = 'Critical' THEN 1 END)::integer AS "criticalMachines",
        AVG(temp_resolved)::numeric(5,2) AS "averageTemperature"
      FROM (
        SELECT 
          m.id,
          COALESCE(t.temperature, m.temperature) AS temp_resolved,
          CASE 
              WHEN r.risk_level = 'High' THEN 'Critical'
              WHEN r.risk_level = 'Medium' THEN 'Warning'
              WHEN r.risk_level = 'Low' THEN 'Healthy'
              ELSE m.status
          END AS status_resolved
        FROM machines m
        LEFT JOIN LATERAL (
            SELECT risk_level FROM risk_assessments 
            WHERE machine_id = m.id 
            ORDER BY assessed_at DESC LIMIT 1
        ) r ON TRUE
        LEFT JOIN LATERAL (
            SELECT temperature FROM telemetry_logs 
            WHERE machine_id = m.id 
            ORDER BY recorded_at DESC LIMIT 1
        ) t ON TRUE
      ) sub;
    `;
    const machineStatsRes = await db.query(machineStatsQuery);
    const machineStats = machineStatsRes.rows[0] || {};

    // 2. Get open alerts count (unacknowledged)
    const alertsRes = await db.query('SELECT COUNT(*)::integer AS count FROM alerts WHERE acknowledged = FALSE;');
    const openAlerts = alertsRes.rows[0]?.count || 0;

    // 3. Get defects today (from latest seeded date)
    const defectsRes = await db.query(
      `SELECT COALESCE(SUM(quantity), 0)::integer AS count 
       FROM defect_logs 
       WHERE date = (SELECT COALESCE(MAX(date), CURRENT_DATE) FROM defect_logs);`
    );
    const defectsToday = defectsRes.rows[0]?.count || 0;

    // 4. Get pending maintenance (health index < 80)
    const maintRes = await db.query(`
      SELECT COUNT(*)::integer AS count
      FROM machines m
      LEFT JOIN LATERAL (
          SELECT health_index FROM machine_kpis 
          WHERE machine_id = m.id 
          ORDER BY calculated_at DESC LIMIT 1
      ) k ON TRUE
      WHERE COALESCE(k.health_index, 100) < 80;
    `);
    const pendingMaintenance = maintRes.rows[0]?.count || 0;

    return {
      totalMachines: machineStats.totalMachines || 0,
      healthyMachines: machineStats.healthyMachines || 0,
      warningMachines: machineStats.warningMachines || 0,
      criticalMachines: machineStats.criticalMachines || 0,
      openAlerts: openAlerts,
      defectsToday: defectsToday,
      pendingMaintenance: pendingMaintenance,
      averageTemperature: machineStats.averageTemperature ? parseFloat(machineStats.averageTemperature) : null
    };
  }

  static async getMaintenanceMonthlySummary() {
    const query = `
      SELECT 
        EXTRACT(MONTH FROM date)::integer AS month_num,
        TO_CHAR(date, 'Mon') AS month,
        COUNT(*)::integer AS count
      FROM maintenance_logs
      GROUP BY month_num, month
      ORDER BY month_num ASC;
    `;
    const res = await db.query(query);
    
    const monthsMap = {
      Jan: 0, Feb: 0, Mar: 0, Apr: 0, May: 0, Jun: 0,
      Jul: 0, Aug: 0, Sep: 0, Oct: 0, Nov: 0, Dec: 0
    };
    
    res.rows.forEach(r => {
      if (monthsMap[r.month] !== undefined) {
        monthsMap[r.month] = r.count;
      }
    });
    
    return monthsMap;
  }
}

module.exports = AnalyticsModel;