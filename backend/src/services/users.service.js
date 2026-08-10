const UserModel = require('../models/user.model');

class UserService {
  /**
   * Retrieves all users from the database.
   * @returns {Promise<Array>} List of user objects without sensitive info.
   */
  static async getAllUsers() {
    return UserModel.findAll();
  }

  /**
   * Updates a user's role in the database.
   * @param {string|number} id - User ID.
   * @param {string} role - Target role.
   * @returns {Promise<object>} Updated user object.
   */
  static async updateUserRole(id, role) {
    return UserModel.updateRole(id, role);
  }
}

module.exports = UserService;
