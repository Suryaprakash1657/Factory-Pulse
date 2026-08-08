const { body } = require('express-validator');

const machineRules = [
  body('id').notEmpty().withMessage('Machine ID is required'),
  body('name').notEmpty().withMessage('Machine name is required'),
  body('type').notEmpty().withMessage('Machine type is required')
];

module.exports = { machineRules };
