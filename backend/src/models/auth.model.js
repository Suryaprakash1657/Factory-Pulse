const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/constants');

class AuthModel {
  /**
   * Hashes a plain text password using bcrypt.
   * @param {string} password - The plain text password.
   * @returns {Promise<string>} The hashed password.
   */
  static async hashPassword(password) {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  /**
   * Compares a plain text password with a bcrypt hash.
   * @param {string} password - The plain text password.
   * @param {string} hash - The hashed password.
   * @returns {Promise<boolean>} True if matching, false otherwise.
   */
  static async comparePassword(password, hash) {
    return bcrypt.compare(password, hash);
  }

  /**
   * Generates a signed JWT token for the user.
   * @param {object} user - The user object containing id, email, and role.
   * @returns {string} The signed JWT token.
   */
  static generateToken(user) {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
  }
}

module.exports = AuthModel;
