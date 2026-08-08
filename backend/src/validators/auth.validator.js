const { body } = require('express-validator');

/**
 * Validation rules for registration endpoint.
 */
const registerRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Valid email address is required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .optional()
    .isIn(['Admin', 'Maintenance Engineer', 'Quality Inspector', 'Operator'])
    .withMessage('Role must be Admin, Maintenance Engineer, Quality Inspector, or Operator')
];

/**
 * Validation rules for login endpoint.
 */
const loginRules = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Valid email address is required')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

module.exports = { registerRules, loginRules };
