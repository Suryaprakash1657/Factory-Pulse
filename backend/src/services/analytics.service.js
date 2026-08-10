// backend/src/services/analytics.service.js

const AnalyticsModel = require('../models/analytics.model');

class AnalyticsService {
  // Helper to sanitize pagination parameters
  static sanitizePagination({ page, limit }) {
    let sanitizedPage = parseInt(page) || 1;
    if (sanitizedPage < 1) sanitizedPage = 1;

    let sanitizedLimit = parseInt(limit) || 25;
    if (sanitizedLimit < 1) sanitizedLimit = 25;
    if (sanitizedLimit > 100) sanitizedLimit = 100; // Enforce maximum limit of 100

    return { page: sanitizedPage, limit: sanitizedLimit };
  }

  // ==========================================
  // A. KPI SERVICES
  // ==========================================

  static async getFleetKPISummary() {
    return AnalyticsModel.getFleetKPISummary();
  }

  static async getPaginatedMachineKPIs({ page, limit }) {
    const pagination = this.sanitizePagination({ page, limit });
    return AnalyticsModel.getPaginatedMachineKPIs(pagination);
  }

  static async getMachineKPIHistory(machineId) {
    if (!machineId) throw new Error('Machine ID is required');
    return AnalyticsModel.getMachineKPIHistory(String(machineId).trim());
  }

  // ==========================================
  // B. ANOMALY SERVICES
  // ==========================================

  static async getAnomalySummary(filters = {}) {
    const { machineId, sensor, severity, startDate, endDate } = filters;
    return AnalyticsModel.getAnomalySummary({
      machineId: machineId ? String(machineId).trim() : null,
      sensor: sensor ? String(sensor).trim() : null,
      severity: severity ? String(severity).trim() : null,
      startDate,
      endDate
    });
  }

  static async getAnomalyTimeline(filters = {}) {
    const { machineId, sensor, severity, startDate, endDate } = filters;
    return AnalyticsModel.getAnomalyTimeline({
      machineId: machineId ? String(machineId).trim() : null,
      sensor: sensor ? String(sensor).trim() : null,
      severity: severity ? String(severity).trim() : null,
      startDate,
      endDate
    });
  }

  static async getPaginatedAnomalies(filters = {}) {
    const pagination = this.sanitizePagination({ page: filters.page, limit: filters.limit });
    return AnalyticsModel.getPaginatedAnomalies({
      ...filters,
      ...pagination,
      machineId: filters.machineId ? String(filters.machineId).trim() : null,
      sensor: filters.sensor ? String(filters.sensor).trim() : null,
      severity: filters.severity ? String(filters.severity).trim() : null
    });
  }

  static async getMachineAnomalyHistory(machineId, filters = {}) {
    if (!machineId) throw new Error('Machine ID is required');
    const pagination = this.sanitizePagination({ page: filters.page, limit: filters.limit });
    return AnalyticsModel.getMachineAnomalyHistory(String(machineId).trim(), {
      ...filters,
      ...pagination
    });
  }

  // ==========================================
  // C. RISK SERVICES
  // ==========================================

  static async getFleetRiskSummary() {
    return AnalyticsModel.getFleetRiskSummary();
  }

  static async getTopHighRiskMachines() {
    return AnalyticsModel.getTopHighRiskMachines();
  }

  static async getPaginatedRiskAssessments({ page, limit }) {
    const pagination = this.sanitizePagination({ page, limit });
    return AnalyticsModel.getPaginatedRiskAssessments(pagination);
  }

  static async getMachineRiskHistory(machineId) {
    if (!machineId) throw new Error('Machine ID is required');
    return AnalyticsModel.getMachineRiskHistory(String(machineId).trim());
  }

  // ==========================================
  // D. TIME-SERIES SERVICES
  // ==========================================

  static async getCombinedTimeSeries(machineId, { page, limit, startDate, endDate }) {
    if (!machineId) throw new Error('Machine ID is required');
    const pagination = this.sanitizePagination({ page, limit });
    return AnalyticsModel.getCombinedTimeSeries(String(machineId).trim(), {
      ...pagination,
      startDate,
      endDate
    });
  }

  static async getMachineHealthHistory(machineId, { page, limit, startDate, endDate }) {
    if (!machineId) throw new Error('Machine ID is required');
    const pagination = this.sanitizePagination({ page, limit });
    return AnalyticsModel.getMachineHealthHistory(String(machineId).trim(), {
      ...pagination,
      startDate,
      endDate
    });
  }

  static async getMachineSensorHistory(machineId, { page, limit, startDate, endDate }) {
    if (!machineId) throw new Error('Machine ID is required');
    const pagination = this.sanitizePagination({ page, limit });
    return AnalyticsModel.getMachineSensorHistory(String(machineId).trim(), {
      ...pagination,
      startDate,
      endDate
    });
  }

  // ==========================================
  // E. CORRELATION SERVICES
  // ==========================================

  static async getFleetDrift() {
    return AnalyticsModel.getFleetDrift();
  }

  static async getMachineDrift(machineId) {
    if (!machineId) throw new Error('Machine ID is required');
    return AnalyticsModel.getMachineDrift(String(machineId).trim());
  }

  // ==========================================
  // F. FAILURE SERVICES
  // ==========================================

  static async getFailureSummary(filters = {}) {
    const { machineId, startDate, endDate } = filters;
    return AnalyticsModel.getFailureSummary({
      machineId: machineId ? String(machineId).trim() : null,
      startDate,
      endDate
    });
  }

  static async getPaginatedFailures(filters = {}) {
    const pagination = this.sanitizePagination({ page: filters.page, limit: filters.limit });
    return AnalyticsModel.getPaginatedFailures({
      ...filters,
      ...pagination,
      machineId: filters.machineId ? String(filters.machineId).trim() : null
    });
  }

  // ==========================================
  // G. ERROR SERVICES
  // ==========================================

  static async getErrorSummary(filters = {}) {
    const { machineId, startDate, endDate } = filters;
    return AnalyticsModel.getErrorSummary({
      machineId: machineId ? String(machineId).trim() : null,
      startDate,
      endDate
    });
  }

  static async getPaginatedErrors(filters = {}) {
    const pagination = this.sanitizePagination({ page: filters.page, limit: filters.limit });
    return AnalyticsModel.getPaginatedErrors({
      ...filters,
      ...pagination,
      machineId: filters.machineId ? String(filters.machineId).trim() : null
    });
  }

  static async getAnalyticsOverview() {
    return AnalyticsModel.getAnalyticsOverview();
  }

  static async getMaintenanceMonthlySummary() {
    return AnalyticsModel.getMaintenanceMonthlySummary();
  }
}

module.exports = AnalyticsService;