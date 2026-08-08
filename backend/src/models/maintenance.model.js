const db = require('../config/db');

class MaintenanceModel {
  static async create(logData) {
    const { id, machineId, technicianId, technician, date, type, partsReplaced, remarks } = logData;
    const finalId = id || `m-${Date.now()}`;
    
    const result = await db.query(
      `INSERT INTO maintenance_logs (id, machine_id, technician_id, technician, date, type, parts_replaced, remarks)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, machine_id AS "machineId", technician_id AS "technicianId", technician, date, type, parts_replaced AS "partsReplaced", remarks, created_at AS "createdAt", updated_at AS "updatedAt";`,
      [finalId, machineId, technicianId || null, technician, date, type, partsReplaced || null, remarks || null]
    );

    const savedLog = result.rows[0];

    // Reset machine state to perfect on maintenance
    const resetTemp = 40.0;
    const resetToolWear = 5.0;
    const resetVibration = 0.5;
    const resetHealth = 98;
    const resetStatus = 'Healthy';

    await db.query(
      `UPDATE machines 
       SET last_maintenance = $1, temperature = $2, tool_wear = $3, vibration = $4, health_score = $5, status = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7;`,
      [date, resetTemp, resetToolWear, resetVibration, resetHealth, resetStatus, machineId]
    );

    return savedLog;
  }

  static async findByMachineId(machineId) {
    if (!machineId) {
      const result = await db.query(
        `SELECT id, machine_id AS "machineId", technician_id AS "technicianId", technician, date, type, parts_replaced AS "partsReplaced", remarks, created_at AS "createdAt", updated_at AS "updatedAt"
         FROM maintenance_logs
         ORDER BY date DESC;`
      );
      return result.rows;
    }

    const result = await db.query(
      `SELECT id, machine_id AS "machineId", technician_id AS "technicianId", technician, date, type, parts_replaced AS "partsReplaced", remarks, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM maintenance_logs
       WHERE machine_id = $1
       ORDER BY date DESC;`,
      [machineId]
    );
    return result.rows;
  }

  static async findPaginated({ page = 1, limit = 25, machine = '', technician = '', date = '', startDate = '', endDate = '', type = '' }) {
    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.max(1, parseInt(limit) || 25);
    const offset = (parsedPage - 1) * parsedLimit;
    
    let whereClauses = [];
    let params = [];
    let paramIndex = 1;

    if (machine) {
      whereClauses.push(`machine_id = $${paramIndex}`);
      params.push(machine);
      paramIndex++;
    }

    if (technician) {
      whereClauses.push(`technician ILIKE $${paramIndex}`);
      params.push(`%${technician}%`);
      paramIndex++;
    }

    if (date) {
      whereClauses.push(`date = $${paramIndex}`);
      params.push(date);
      paramIndex++;
    }

    if (startDate) {
      whereClauses.push(`date >= $${paramIndex}`);
      params.push(startDate);
      paramIndex++;
    }

    if (endDate) {
      whereClauses.push(`date <= $${paramIndex}`);
      params.push(endDate);
      paramIndex++;
    }

    if (type && type !== 'All') {
      whereClauses.push(`type = $${paramIndex}`);
      params.push(type);
      paramIndex++;
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) FROM maintenance_logs ${whereStr};`;
    const countRes = await db.query(countQuery, params);
    const total = parseInt(countRes.rows[0].count);

    const dataQuery = `
      SELECT id, machine_id AS "machineId", technician_id AS "technicianId", technician, date, type, parts_replaced AS "partsReplaced", remarks, created_at AS "createdAt", updated_at AS "updatedAt"
      FROM maintenance_logs
      ${whereStr}
      ORDER BY date DESC, created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
    `;

    const dataRes = await db.query(dataQuery, [...params, parsedLimit, offset]);

    return {
      data: dataRes.rows,
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages: Math.ceil(total / parsedLimit)
    };
  }
}

module.exports = MaintenanceModel;