const db = require('../config/db');

class AlertModel {
  static async findAll() {
    const result = await db.query(
      `SELECT id, machine_id AS "machineId", severity, timestamp, title, suggested_action AS "suggestedAction", acknowledged, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM alerts
       ORDER BY timestamp DESC;`
    );
    return result.rows;
  }

  static async acknowledge(alertId) {
    const result = await db.query(
      `UPDATE alerts
       SET acknowledged = TRUE, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, machine_id AS "machineId", severity, timestamp, title, suggested_action AS "suggestedAction", acknowledged, created_at AS "createdAt", updated_at AS "updatedAt";`,
      [alertId]
    );
    return result.rows[0];
  }

  static async clearAll() {
    const result = await db.query(
      `UPDATE alerts
       SET acknowledged = TRUE, updated_at = CURRENT_TIMESTAMP
       RETURNING id, machine_id AS "machineId", severity, timestamp, title, suggested_action AS "suggestedAction", acknowledged, created_at AS "createdAt", updated_at AS "updatedAt";`
    );
    return result.rows;
  }

  static async create(alertData, client = db) {
    const { id, machineId, severity, timestamp, title, suggestedAction, acknowledged } = alertData;
    const finalId = id || `alert-${Date.now()}`;
    const result = await client.query(
      `INSERT INTO alerts (id, machine_id, severity, timestamp, title, suggested_action, acknowledged)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, machine_id AS "machineId", severity, timestamp, title, suggested_action AS "suggestedAction", acknowledged, created_at AS "createdAt", updated_at AS "updatedAt";`,
      [finalId, machineId, severity, timestamp || new Date(), title, suggestedAction || null, acknowledged || false]
    );
    return result.rows[0];
  }

  static async findPaginated({ page = 1, limit = 25, severity = '', acknowledged = '', date = '', startDate = '', endDate = '', search = '' }) {
    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.max(1, parseInt(limit) || 25);
    const offset = (parsedPage - 1) * parsedLimit;
    
    let whereClauses = [];
    let params = [];
    let paramIndex = 1;

    if (severity && severity !== 'All') {
      whereClauses.push(`severity = $${paramIndex}`);
      params.push(severity);
      paramIndex++;
    }

    if (acknowledged !== '') {
      const isAck = String(acknowledged).toLowerCase() === 'true';
      whereClauses.push(`acknowledged = $${paramIndex}`);
      params.push(isAck);
      paramIndex++;
    }

    if (date) {
      whereClauses.push(`timestamp::date = $${paramIndex}`);
      params.push(date);
      paramIndex++;
    }

    if (startDate) {
      whereClauses.push(`timestamp >= $${paramIndex}`);
      params.push(new Date(startDate));
      paramIndex++;
    }

    if (endDate) {
      whereClauses.push(`timestamp <= $${paramIndex}`);
      params.push(new Date(endDate));
      paramIndex++;
    }

    if (search) {
      whereClauses.push(`(title ILIKE $${paramIndex} OR severity ILIKE $${paramIndex} OR machine_id ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) FROM alerts ${whereStr};`;
    const countRes = await db.query(countQuery, params);
    const total = parseInt(countRes.rows[0].count);

    const dataQuery = `
      SELECT id, machine_id AS "machineId", severity, timestamp, title, suggested_action AS "suggestedAction", acknowledged, created_at AS "createdAt", updated_at AS "updatedAt"
      FROM alerts
      ${whereStr}
      ORDER BY timestamp DESC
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

module.exports = AlertModel;