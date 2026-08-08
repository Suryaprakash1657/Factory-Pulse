const { body } = require('express-validator');

const defectRules = [
  body('machineId').notEmpty().withMessage('Machine ID is required'),
  body('productId').notEmpty().withMessage('Product ID is required'),
  body('type').notEmpty().withMessage('Defect type is required'),
  body('severity').isIn(['Minor', 'Major', 'Critical']).withMessage('Valid severity required'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
];

module.exports = { defectRules };
