// backend/src/controllers/analytics.controller.js

const AnalyticsService = require('../services/analytics.service');

// ==========================================
// A. KPI CONTROLLERS
// ==========================================

const getFleetKPISummary = async (req, res, next) => {
  try {
    const summary = await AnalyticsService.getFleetKPISummary();
    return res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    next(error);
  }
};

const getPaginatedMachineKPIs = async (req, res, next) => {
  try {
    const result = await AnalyticsService.getPaginatedMachineKPIs(req.query);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

const getMachineKPIHistory = async (req, res, next) => {
  try {
    const history = await AnalyticsService.getMachineKPIHistory(req.params.machineId);
    return res.status(200).json({
      success: true,
      data: history
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// B. ANOMALY CONTROLLERS
// ==========================================

const getAnomalySummary = async (req, res, next) => {
  try {
    const summary = await AnalyticsService.getAnomalySummary(req.query);
    return res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    next(error);
  }
};

const getAnomalyTimeline = async (req, res, next) => {
  try {
    const timeline = await AnalyticsService.getAnomalyTimeline(req.query);
    return res.status(200).json({
      success: true,
      data: timeline
    });
  } catch (error) {
    next(error);
  }
};

const getPaginatedAnomalies = async (req, res, next) => {
  try {
    const result = await AnalyticsService.getPaginatedAnomalies(req.query);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

const getMachineAnomalyHistory = async (req, res, next) => {
  try {
    const result = await AnalyticsService.getMachineAnomalyHistory(req.params.machineId, req.query);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// C. RISK CONTROLLERS
// ==========================================

const getFleetRiskSummary = async (req, res, next) => {
  try {
    const summary = await AnalyticsService.getFleetRiskSummary();
    return res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    next(error);
  }
};

const getTopHighRiskMachines = async (req, res, next) => {
  try {
    const list = await AnalyticsService.getTopHighRiskMachines();
    return res.status(200).json({
      success: true,
      data: list
    });
  } catch (error) {
    next(error);
  }
};

const getPaginatedRiskAssessments = async (req, res, next) => {
  try {
    const result = await AnalyticsService.getPaginatedRiskAssessments(req.query);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

const getMachineRiskHistory = async (req, res, next) => {
  try {
    const history = await AnalyticsService.getMachineRiskHistory(req.params.machineId);
    return res.status(200).json({
      success: true,
      data: history
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// D. TIME-SERIES CONTROLLERS
// ==========================================

const getCombinedTimeSeries = async (req, res, next) => {
  try {
    const result = await AnalyticsService.getCombinedTimeSeries(req.params.machineId, req.query);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

const getMachineHealthHistory = async (req, res, next) => {
  try {
    const result = await AnalyticsService.getMachineHealthHistory(req.params.machineId, req.query);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

const getMachineSensorHistory = async (req, res, next) => {
  try {
    const result = await AnalyticsService.getMachineSensorHistory(req.params.machineId, req.query);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// E. CORRELATION CONTROLLERS
// ==========================================

const getFleetDrift = async (req, res, next) => {
  try {
    const list = await AnalyticsService.getFleetDrift();
    return res.status(200).json({
      success: true,
      data: list
    });
  } catch (error) {
    next(error);
  }
};

const getMachineDrift = async (req, res, next) => {
  try {
    const data = await AnalyticsService.getMachineDrift(req.params.machineId);
    return res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// F. FAILURE CONTROLLERS
// ==========================================

const getFailureSummary = async (req, res, next) => {
  try {
    const summary = await AnalyticsService.getFailureSummary(req.query);
    return res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    next(error);
  }
};

const getPaginatedFailures = async (req, res, next) => {
  try {
    const result = await AnalyticsService.getPaginatedFailures(req.query);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// G. ERROR CONTROLLERS
// ==========================================

const getErrorSummary = async (req, res, next) => {
  try {
    const summary = await AnalyticsService.getErrorSummary(req.query);
    return res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    next(error);
  }
};

const getPaginatedErrors = async (req, res, next) => {
  try {
    const result = await AnalyticsService.getPaginatedErrors(req.query);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

const getAnalyticsOverview = async (req, res, next) => {
  try {
    const overview = await AnalyticsService.getAnalyticsOverview();
    return res.status(200).json({
      success: true,
      data: overview
    });
  } catch (error) {
    next(error);
  }
};

const getMaintenanceMonthlySummary = async (req, res, next) => {
  try {
    const monthlySummary = await AnalyticsService.getMaintenanceMonthlySummary();
    return res.status(200).json({
      success: true,
      data: monthlySummary
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};