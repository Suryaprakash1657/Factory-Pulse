const db = require('../config/db');

class DefectModel {
  static async create(defectData) {
    const { id, machineId, productId, type, severity, quantity, inspectorId, inspector, date, notes } = defectData;
    const finalId = id || `d-${Date.now()}`;
    
    const result = await db.query(
      `INSERT INTO defect_logs (id, machine_id, product_id, type, severity, quantity, inspector_id, inspector, date, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, machine_id AS "machineId", product_id AS "productId", type, severity, quantity, inspector_id AS "inspectorId", inspector, date, notes, created_at AS "createdAt", updated_at AS "updatedAt";`,
      [finalId, machineId, productId, type, severity, quantity, inspectorId || null, inspector, date, notes || null]
    );
    return result.rows[0];
  }

  static async findAll() {
    const result = await db.query(
      `SELECT id, machine_id AS "machineId", product_id AS "productId", type, severity, quantity, inspector_id AS "inspectorId", inspector, date, notes, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM defect_logs
       ORDER BY date DESC;`
    );
    return result.rows;
  }

  static async findPaginated({ page = 1, limit = 25, machine = '', severity = '', inspector = '', startDate = '', endDate = '' }) {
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

    if (severity && severity !== 'All') {
      whereClauses.push(`severity = $${paramIndex}`);
      params.push(severity);
      paramIndex++;
    }

    if (inspector) {
      whereClauses.push(`inspector ILIKE $${paramIndex}`);
      params.push(`%${inspector}%`);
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

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) FROM defect_logs ${whereStr};`;
    const countRes = await db.query(countQuery, params);
    const total = parseInt(countRes.rows[0].count);

    const dataQuery = `
      SELECT id, machine_id AS "machineId", product_id AS "productId", type, severity, quantity, inspector_id AS "inspectorId", inspector, date, notes, created_at AS "createdAt", updated_at AS "updatedAt"
      FROM defect_logs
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

module.exports = DefectModel;