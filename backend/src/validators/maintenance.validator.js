const { body } = require('express-validator');

const maintenanceRules = [
  body('machineId').notEmpty().withMessage('Machine ID is required'),
  body('type').notEmpty().withMessage('Maintenance type is required'),
  body('technician').notEmpty().withMessage('Technician name is required')
];

module.exports = { maintenanceRules };
