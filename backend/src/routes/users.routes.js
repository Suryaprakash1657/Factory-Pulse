const { Router } = require('express');
const { getAllUsers, updateUserRole } = require('../controllers/users.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

// Retrieve all users (Admin only)
router.get('/', authMiddleware, roleMiddleware('Admin'), getAllUsers);

// Update a user's role (Admin only)
router.put('/:id/role', authMiddleware, roleMiddleware('Admin'), updateUserRole);

module.exports = router;
