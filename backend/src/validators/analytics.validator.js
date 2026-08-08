// backend/src/validators/analytics.validator.js

const { query, param } = require('express-validator');

const validatePage = query('page')
  .optional()
  .isInt({ min: 1 })
  .withMessage('Page must be a positive integer')
  .toInt();

const validateLimit = query('limit')
  .optional()
  .isInt({ min: 1, max: 100 })
  .withMessage('Limit must be an integer between 1 and 100')
  .toInt();

const validateMachineIdParam = param('machineId')
  .trim()
  .matches(/^[a-zA-Z0-9_-]+$/)
  .withMessage('Machine ID must be a valid alphanumeric string');

const validateMachineIdQuery = query('machineId')
  .optional()
  .trim()
  .matches(/^[a-zA-Z0-9_-]+$/)
  .withMessage('Machine ID must be a valid alphanumeric string');

const validateStartDate = query('startDate')
  .optional()
  .isISO8601()
  .withMessage('Start date must be a valid ISO 8601 date format')
  .toDate();

const validateEndDate = query('endDate')
  .optional()
  .isISO8601()
  .withMessage('End date must be a valid ISO 8601 date format')
  .toDate()
  .custom((value, { req }) => {
    if (value && req.query.startDate && new Date(value) < new Date(req.query.startDate)) {
      throw new Error('End date must be greater than or equal to start date');
    }
    return true;
  });

const validateSeverity = query('severity')
  .optional()
  .isIn(['Minor', 'Warning', 'Critical'])
  .withMessage('Severity must be Minor, Warning, or Critical');

const validateSensor = query('sensor')
  .optional()
  .isIn(['volt', 'rotate', 'pressure', 'vibration', 'temperature', 'tool_wear'])
  .withMessage('Sensor must be a valid telemetry sensor');

const validateAnomalyType = query('anomalyType')
  .optional()
  .isIn(['Z-Score', 'IQR', 'Rolling', 'Spike', 'Engineering'])
  .withMessage('Anomaly type must be Z-Score, IQR, Rolling, Spike, or Engineering');

const generalQueryRules = [
  validatePage,
  validateLimit,
  validateMachineIdQuery,
  validateStartDate,
  validateEndDate,
  validateSeverity,
  validateSensor,
  validateAnomalyType
];

const machineIdParamRules = [
  validateMachineIdParam,
  validatePage,
  validateLimit,
  validateStartDate,
  validateEndDate,
  validateSeverity,
  validateSensor,
  validateAnomalyType
];

module.exports = {
  generalQueryRules,
  machineIdParamRules
};
