const db = require('../config/db');

class MachineModel {
  static async findAll() {
    const queryStr = `
      SELECT m.*, 
             COALESCE(k.health_index, m.health_score) AS health_score,
             CASE 
                 WHEN r.risk_level = 'High' THEN 'Critical'
                 WHEN r.risk_level = 'Medium' THEN 'Warning'
                 WHEN r.risk_level = 'Low' THEN 'Healthy'
                 ELSE m.status
             END AS status,
             COALESCE(r.failure_probability, 0.0) AS failure_probability,
             COALESCE(t.volt, 0.0) AS volt,
             COALESCE(t.rotate, 0.0) AS rotate,
             COALESCE(t.pressure, 0.0) AS pressure,
             COALESCE(t.vibration, m.vibration) AS vibration
      FROM machines m
      LEFT JOIN LATERAL (
          SELECT health_index FROM machine_kpis 
          WHERE machine_id = m.id 
          ORDER BY calculated_at DESC LIMIT 1
      ) k ON TRUE
      LEFT JOIN LATERAL (
          SELECT risk_level, failure_probability FROM risk_assessments 
          WHERE machine_id = m.id 
          ORDER BY assessed_at DESC LIMIT 1
      ) r ON TRUE
      LEFT JOIN LATERAL (
          SELECT volt, rotate, pressure, vibration FROM telemetry_logs 
          WHERE machine_id = m.id 
          ORDER BY recorded_at DESC LIMIT 1
      ) t ON TRUE
      ORDER BY m.id ASC;
    `;
    const machinesRes = await db.query(queryStr);
    const maintsRes = await db.query('SELECT id, machine_id AS "machineId", date, type, technician, parts_replaced AS "partsReplaced", remarks FROM maintenance_logs ORDER BY date DESC;');
    const defectsRes = await db.query('SELECT id, machine_id AS "machineId", product_id AS "productId", type, severity, quantity, inspector, date, notes FROM defect_logs ORDER BY date DESC;');

    const machines = machinesRes.rows.map(m => ({
      id: m.id,
      name: m.name,
      type: m.type,
      model: m.model,
      installationDate: m.installation_date,
      temperature: parseFloat(m.temperature || 0),
      toolWear: parseFloat(m.tool_wear || 0),
      vibration: parseFloat(m.vibration || 0),
      volt: parseFloat(m.volt || 0),
      rotate: parseFloat(m.rotate || 0),
      pressure: parseFloat(m.pressure || 0),
      failureProbability: parseFloat(m.failure_probability || 0),
      lastMaintenance: m.last_maintenance,
      healthScore: m.health_score,
      status: m.status,
      location: m.location,
      manufacturer: m.manufacturer,
      createdAt: m.created_at,
      updatedAt: m.updated_at,
      maintenanceHistory: [],
      defectHistory: []
    }));

    const machineMap = new Map(machines.map(m => [m.id, m]));

    for (const maint of maintsRes.rows) {
      const mach = machineMap.get(maint.machineId);
      if (mach) {
        const { machineId, ...maintItem } = maint;
        mach.maintenanceHistory.push(maintItem);
      }
    }

    for (const defect of defectsRes.rows) {
      const mach = machineMap.get(defect.machineId);
      if (mach) {
        const { machineId, ...defectItem } = defect;
        mach.defectHistory.push(defectItem);
      }
    }

    return machines;
  }

  static async findById(id) {
    const queryStr = `
      SELECT m.*, 
             COALESCE(k.health_index, m.health_score) AS health_score,
             CASE 
                 WHEN r.risk_level = 'High' THEN 'Critical'
                 WHEN r.risk_level = 'Medium' THEN 'Warning'
                 WHEN r.risk_level = 'Low' THEN 'Healthy'
                 ELSE m.status
             END AS status,
             COALESCE(r.failure_probability, 0.0) AS failure_probability,
             COALESCE(t.volt, 0.0) AS volt,
             COALESCE(t.rotate, 0.0) AS rotate,
             COALESCE(t.pressure, 0.0) AS pressure,
             COALESCE(t.vibration, m.vibration) AS vibration
      FROM machines m
      LEFT JOIN LATERAL (
          SELECT health_index FROM machine_kpis 
          WHERE machine_id = m.id 
          ORDER BY calculated_at DESC LIMIT 1
      ) k ON TRUE
      LEFT JOIN LATERAL (
          SELECT risk_level, failure_probability FROM risk_assessments 
          WHERE machine_id = m.id 
          ORDER BY assessed_at DESC LIMIT 1
      ) r ON TRUE
      LEFT JOIN LATERAL (
          SELECT volt, rotate, pressure, vibration FROM telemetry_logs 
          WHERE machine_id = m.id 
          ORDER BY recorded_at DESC LIMIT 1
      ) t ON TRUE
      WHERE m.id = $1;
    `;
    const machineRes = await db.query(queryStr, [id]);
    if (machineRes.rows.length === 0) return null;

    const m = machineRes.rows[0];

    const maintsRes = await db.query(
      'SELECT id, date, type, technician, parts_replaced AS "partsReplaced", remarks FROM maintenance_logs WHERE machine_id = $1 ORDER BY date DESC;',
      [id]
    );
    const defectsRes = await db.query(
      'SELECT id, product_id AS "productId", type, severity, quantity, inspector, date, notes FROM defect_logs WHERE machine_id = $1 ORDER BY date DESC;',
      [id]
    );

    return {
      id: m.id,
      name: m.name,
      type: m.type,
      model: m.model,
      installationDate: m.installation_date,
      temperature: parseFloat(m.temperature || 0),
      toolWear: parseFloat(m.tool_wear || 0),
      vibration: parseFloat(m.vibration || 0),
      volt: parseFloat(m.volt || 0),
      rotate: parseFloat(m.rotate || 0),
      pressure: parseFloat(m.pressure || 0),
      failureProbability: parseFloat(m.failure_probability || 0),
      lastMaintenance: m.last_maintenance,
      healthScore: m.health_score,
      status: m.status,
      location: m.location,
      manufacturer: m.manufacturer,
      createdAt: m.created_at,
      updatedAt: m.updated_at,
      maintenanceHistory: maintsRes.rows,
      defectHistory: defectsRes.rows
    };
  }

  static async create(machineData) {
    const { id, name, type, model, installationDate, location, manufacturer } = machineData;
    const result = await db.query(
      `INSERT INTO machines (id, name, type, model, installation_date, location, manufacturer)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, type, model, installation_date AS "installationDate", location, manufacturer, created_at AS "createdAt", updated_at AS "updatedAt";`,
      [id, name, type, model, installationDate || null, location || null, manufacturer || null]
    );
    
    return {
      ...result.rows[0],
      temperature: 0.0,
      toolWear: 0.0,
      vibration: 0.0,
      healthScore: 100,
      status: 'Healthy',
      lastMaintenance: null,
      maintenanceHistory: [],
      defectHistory: []
    };
  }

  static async update(id, machineData) {
    const { name, type, model, location, manufacturer, status, healthScore } = machineData;
    const result = await db.query(
      `UPDATE machines 
       SET name = COALESCE($1, name),
           type = COALESCE($2, type),
           model = COALESCE($3, model),
           location = COALESCE($4, location),
           manufacturer = COALESCE($5, manufacturer),
           status = COALESCE($6, status),
           health_score = COALESCE($7, health_score)
       WHERE id = $8
       RETURNING *;`,
      [name || null, type || null, model || null, location || null, manufacturer || null, status || null, healthScore !== undefined ? healthScore : null, id]
    );

    if (result.rows.length === 0) return null;
    const m = result.rows[0];
    return {
      id: m.id,
      name: m.name,
      type: m.type,
      model: m.model,
      installationDate: m.installation_date,
      temperature: parseFloat(m.temperature || 0),
      toolWear: parseFloat(m.tool_wear || 0),
      vibration: parseFloat(m.vibration || 0),
      lastMaintenance: m.last_maintenance,
      healthScore: m.health_score,
      status: m.status,
      location: m.location,
      manufacturer: m.manufacturer,
      createdAt: m.created_at,
      updatedAt: m.updated_at
    };
  }

  static async findPaginated({ page = 1, limit = 25, search = '', type = '', status = '', sortBy = 'id', sortOrder = 'asc' }) {
    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.max(1, parseInt(limit) || 25);
    const offset = (parsedPage - 1) * parsedLimit;
    
    let whereClauses = [];
    let params = [];
    let paramIndex = 1;

    if (search) {
      whereClauses.push(`(m.id ILIKE $${paramIndex} OR m.name ILIKE $${paramIndex} OR m.type ILIKE $${paramIndex} OR COALESCE(r.risk_level, m.status) ILIKE $${paramIndex} OR m.manufacturer ILIKE $${paramIndex} OR m.location ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (type && type !== 'All') {
      whereClauses.push(`m.type = $${paramIndex}`);
      params.push(type);
      paramIndex++;
    }

    if (status && status !== 'All') {
      if (status === 'Critical') {
        whereClauses.push(`COALESCE(r.risk_level, m.status) IN ('High', 'Critical')`);
      } else if (status === 'Warning') {
        whereClauses.push(`COALESCE(r.risk_level, m.status) IN ('Medium', 'Warning')`);
      } else if (status === 'Healthy') {
        whereClauses.push(`COALESCE(r.risk_level, m.status) IN ('Low', 'Healthy')`);
      } else {
        whereClauses.push(`COALESCE(r.risk_level, m.status) = $${paramIndex}`);
        params.push(status);
        paramIndex++;
      }
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const allowedSortColumns = {
      id: 'm.id',
      name: 'm.name',
      type: 'm.type',
      status: `CASE WHEN COALESCE(r.risk_level, m.status) IN ('High', 'Critical') THEN 3 WHEN COALESCE(r.risk_level, m.status) IN ('Medium', 'Warning') THEN 2 ELSE 1 END`,
      healthScore: 'COALESCE(k.health_index, m.health_score)',
      health_score: 'COALESCE(k.health_index, m.health_score)'
    };
    const sortCol = allowedSortColumns[sortBy] || 'm.id';
    const sortDir = sortOrder.toLowerCase() === 'desc' ? 'DESC' : 'ASC';

    // Count total rows matching criteria
    const countQuery = `
      SELECT COUNT(*) 
      FROM machines m
      LEFT JOIN LATERAL (
          SELECT health_index FROM machine_kpis 
          WHERE machine_id = m.id 
          ORDER BY calculated_at DESC LIMIT 1
      ) k ON TRUE
      LEFT JOIN LATERAL (
          SELECT risk_level FROM risk_assessments 
          WHERE machine_id = m.id 
          ORDER BY assessed_at DESC LIMIT 1
      ) r ON TRUE
      ${whereStr};
    `;
    const countRes = await db.query(countQuery, params);
    const total = parseInt(countRes.rows[0].count);

    // Fetch data matching page and limit
    const dataQuery = `
      SELECT m.id, m.name, m.type, m.model, m.installation_date AS "installationDate",
             m.temperature, m.tool_wear AS "toolWear", COALESCE(t.vibration, m.vibration) AS vibration, m.last_maintenance AS "lastMaintenance",
             COALESCE(k.health_index, m.health_score) AS "healthScore", 
             CASE 
                 WHEN r.risk_level = 'High' THEN 'Critical'
                 WHEN r.risk_level = 'Medium' THEN 'Warning'
                 WHEN r.risk_level = 'Low' THEN 'Healthy'
                 ELSE m.status
             END AS status,
             COALESCE(r.failure_probability, 0.0) AS "failureProbability",
             COALESCE(t.volt, 0.0) AS volt, COALESCE(t.rotate, 0.0) AS rotate, COALESCE(t.pressure, 0.0) AS pressure,
             m.location, m.manufacturer, m.created_at, m.updated_at
      FROM machines m
      LEFT JOIN LATERAL (
          SELECT health_index FROM machine_kpis 
          WHERE machine_id = m.id 
          ORDER BY calculated_at DESC LIMIT 1
      ) k ON TRUE
      LEFT JOIN LATERAL (
          SELECT risk_level, failure_probability FROM risk_assessments 
          WHERE machine_id = m.id 
          ORDER BY assessed_at DESC LIMIT 1
      ) r ON TRUE
      LEFT JOIN LATERAL (
          SELECT volt, rotate, pressure, vibration FROM telemetry_logs 
          WHERE machine_id = m.id 
          ORDER BY recorded_at DESC LIMIT 1
      ) t ON TRUE
      ${whereStr} 
      ORDER BY ${sortCol} ${sortDir} 
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
    `;
    
    const dataRes = await db.query(dataQuery, [...params, parsedLimit, offset]);

    return {
      data: dataRes.rows.map(m => ({
        ...m,
        temperature: parseFloat(m.temperature || 0),
        toolWear: parseFloat(m.toolWear || 0),
        vibration: parseFloat(m.vibration || 0),
        volt: parseFloat(m.volt || 0),
        rotate: parseFloat(m.rotate || 0),
        pressure: parseFloat(m.pressure || 0),
        failureProbability: parseFloat(m.failureProbability || 0)
      })),
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages: Math.ceil(total / parsedLimit)
    };
  }
}

module.exports = MachineModel;