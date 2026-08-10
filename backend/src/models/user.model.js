const db = require('../config/db');

class UserModel {
  static async findByEmail(email) {
    const result = await db.query('SELECT * FROM users WHERE email = $1;', [email]);
    if (result.rows.length === 0) return null;
    
    const user = result.rows[0];
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.password_hash,
      role: user.role,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    };
  }

  static async create(userData) {
    const { name, email, passwordHash, role } = userData;
    const result = await db.query(
      `INSERT INTO users (name, email, password_hash, role) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, name, email, password_hash AS "passwordHash", role, created_at AS "createdAt", updated_at AS "updatedAt";`,
      [name, email, passwordHash, role || 'Operator']
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await db.query('SELECT id, name, email, role, created_at AS "createdAt", updated_at AS "updatedAt" FROM users WHERE id = $1;', [id]);
    if (result.rows.length === 0) return null;
    return result.rows[0];
  }

  static async findAll() {
    const result = await db.query(
      `SELECT id, name, email, role, created_at AS "createdAt", updated_at AS "updatedAt" 
       FROM users 
       ORDER BY id ASC;`
    );
    return result.rows;
  }

  static async updateRole(id, role) {
    const result = await db.query(
      `UPDATE users 
       SET role = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING id, name, email, role, created_at AS "createdAt", updated_at AS "updatedAt";`,
      [role, id]
    );
    if (result.rows.length === 0) {
      const error = new Error('User not found');
      error.statusCode = 404;
      throw error;
    }
    return result.rows[0];
  }
}

module.exports = UserModel;