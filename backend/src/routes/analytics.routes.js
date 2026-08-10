// backend/src/routes/analytics.routes.js

const { Router } = require('express');
const {
  getFleetKPISummary,
  getPaginatedMachineKPIs,
  getMachineKPIHistory,
  getAnomalySummary,
  getAnomalyTimeline,
  getPaginatedAnomalies,
  getMachineAnomalyHistory,
  getFleetRiskSummary,
  getTopHighRiskMachines,
  getPaginatedRiskAssessments,
  getMachineRiskHistory,
  getCombinedTimeSeries,
  getMachineHealthHistory,
  getMachineSensorHistory,
  getFleetDrift,
  getMachineDrift,
  getFailureSummary,
  getPaginatedFailures,
  getErrorSummary,
  getPaginatedErrors,
  getAnalyticsOverview,
  getMaintenanceMonthlySummary
} = require('../controllers/analytics.controller');

const authMiddleware = require('../middleware/auth.middleware');
const validate = require('../middleware/validation.middleware');
const { generalQueryRules, machineIdParamRules } = require('../validators/analytics.validator');

const router = Router();

// OVERVIEW ROUTE
router.get('/overview', authMiddleware, getAnalyticsOverview);
router.get('/maintenance/monthly', authMiddleware, getMaintenanceMonthlySummary);

// A. KPI ROUTES
router.get('/kpis/fleet', authMiddleware, getFleetKPISummary);
router.get('/kpis/machines', authMiddleware, generalQueryRules, validate, getPaginatedMachineKPIs);
router.get('/kpis/machines/:machineId', authMiddleware, machineIdParamRules, validate, getMachineKPIHistory);

// B. ANOMALY ROUTES
router.get('/anomalies/summary', authMiddleware, generalQueryRules, validate, getAnomalySummary);
router.get('/anomalies/timeline', authMiddleware, generalQueryRules, validate, getAnomalyTimeline);
router.get('/anomalies/machines/:machineId', authMiddleware, machineIdParamRules, validate, getMachineAnomalyHistory);
router.get('/anomalies', authMiddleware, generalQueryRules, validate, getPaginatedAnomalies);

// C. RISK ROUTES
router.get('/risk/summary', authMiddleware, getFleetRiskSummary);
router.get('/risk/top', authMiddleware, getTopHighRiskMachines);
router.get('/risk/machines/:machineId', authMiddleware, machineIdParamRules, validate, getMachineRiskHistory); // Support secondary path format
router.get('/risk/:machineId', authMiddleware, machineIdParamRules, validate, getMachineRiskHistory);
router.get('/risk', authMiddleware, generalQueryRules, validate, getPaginatedRiskAssessments);

// D. TIME-SERIES ROUTES
router.get('/timeseries/:machineId/health', authMiddleware, machineIdParamRules, validate, getMachineHealthHistory);
router.get('/timeseries/:machineId/sensors', authMiddleware, machineIdParamRules, validate, getMachineSensorHistory);
router.get('/timeseries/:machineId', authMiddleware, machineIdParamRules, validate, getCombinedTimeSeries);

// E. CORRELATION ROUTES
router.get('/correlation/:machineId', authMiddleware, machineIdParamRules, validate, getMachineDrift);
router.get('/correlation', authMiddleware, getFleetDrift);

// F. FAILURE ROUTES
router.get('/failures/summary', authMiddleware, generalQueryRules, validate, getFailureSummary);
router.get('/failures', authMiddleware, generalQueryRules, validate, getPaginatedFailures);

// G. ERROR ROUTES
router.get('/errors/summary', authMiddleware, generalQueryRules, validate, getErrorSummary);
router.get('/errors', authMiddleware, generalQueryRules, validate, getPaginatedErrors);

module.exports = router;