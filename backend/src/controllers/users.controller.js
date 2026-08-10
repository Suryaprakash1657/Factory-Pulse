const UserService = require('../services/users.service');

/**
 * Controller to get all users.
 */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await UserService.getAllUsers();
    return res.status(200).json({
      success: true,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Controller to update a user's role.
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    
    // 1. Validate that the role is one of the 4 allowed roles
    const allowedRoles = ['Admin', 'Maintenance Engineer', 'Quality Inspector', 'Operator'];
    if (!allowedRoles.includes(role)) {
      const error = new Error('Invalid role specified');
      error.statusCode = 400;
      throw error;
    }

    // 2. Prevent the Admin from modifying their own role
    if (String(req.user.id) === String(id)) {
      const error = new Error('Admins cannot change their own roles to prevent lockout');
      error.statusCode = 400;
      throw error;
    }

    const updatedUser = await UserService.updateUserRole(id, role);
    return res.status(200).json({
      success: true,
      message: 'User role updated successfully',
      data: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, updateUserRole };
