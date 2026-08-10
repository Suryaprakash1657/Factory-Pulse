import api from './api';

/**
 * FactoryPulse Backend API integration service layer.
 */

// --- Authentication APIs ---
export const login = async (email, password) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data.data; // contains { user, token }
};

export const register = async (name, email, password, role) => {
  const response = await api.post('/auth/register', { name, email, password, role });
  return response.data.data; // contains { user, token }
};

export const getMe = async () => {
  const response = await api.get('/auth/me');
  return response.data.data; // contains { user }
};

// --- Machines (Assets) APIs ---
export const getMachines = async (params = {}) => {
  const response = await api.get('/machines', { params });
  return response.data;
};

export const getMachineById = async (id) => {
  const response = await api.get(`/machines/${id}`);
  return response.data.data;
};

export const createMachine = async (machineData) => {
  const response = await api.post('/machines', machineData);
  return response.data.data;
};

// --- Alerts APIs ---
export const getAlerts = async (params = {}) => {
  const response = await api.get('/alerts', { params });
  return response.data;
};

export const acknowledgeAlert = async (alertId) => {
  const response = await api.put(`/alerts/${alertId}/acknowledge`);
  return response.data.data;
};

export const clearAllAlerts = async () => {
  const response = await api.put('/alerts/clear-all');
  return response.data;
};

// --- System Settings APIs ---
export const getSettings = async () => {
  const response = await api.get('/settings');
  return response.data.data;
};

export const updateSettings = async (settingsData) => {
  const response = await api.put('/settings', settingsData);
  return response.data.data;
};

// --- Analytics APIs ---
export const getAnalyticsOverview = async () => {
  const response = await api.get('/analytics/overview');
  return response.data.data;
};

export const getFleetKPIs = async () => {
  const response = await api.get('/analytics/kpis/fleet');
  return response.data.data;
};

export const getMaintenanceMonthlySummary = async () => {
  const response = await api.get('/analytics/maintenance/monthly');
  return response.data.data;
};

export const getMachineKPIs = async (params = {}) => {
  const response = await api.get('/analytics/kpis/machines', { params });
  return response.data;
};

export const getMachineKPIHistory = async (machineId) => {
  const response = await api.get(`/analytics/kpis/machines/${machineId}`);
  return response.data.data;
};

export const getAnomalySummary = async (params = {}) => {
  const response = await api.get('/analytics/anomalies/summary', { params });
  return response.data.data;
};

export const getAnomalyTimeline = async (params = {}) => {
  const response = await api.get('/analytics/anomalies/timeline', { params });
  return response.data.data;
};

export const getAnomalies = async (params = {}) => {
  const response = await api.get('/analytics/anomalies', { params });
  return response.data;
};

export const getMachineAnomalyHistory = async (machineId, params = {}) => {
  const response = await api.get(`/analytics/anomalies/machines/${machineId}`, { params });
  return response.data;
};

export const getFleetRiskSummary = async () => {
  const response = await api.get('/analytics/risk/summary');
  return response.data.data;
};

export const getTopHighRiskMachines = async () => {
  const response = await api.get('/analytics/risk/top');
  return response.data.data;
};

export const getRiskAssessments = async (params = {}) => {
  const response = await api.get('/analytics/risk', { params });
  return response.data;
};

export const getMachineRiskHistory = async (machineId) => {
  const response = await api.get(`/analytics/risk/${machineId}`);
  return response.data.data;
};

export const getCombinedTimeSeries = async (machineId, params = {}) => {
  const response = await api.get(`/analytics/timeseries/${machineId}`, { params });
  return response.data;
};

export const getMachineHealthHistory = async (machineId, params = {}) => {
  const response = await api.get(`/analytics/timeseries/${machineId}/health`, { params });
  return response.data;
};

export const getMachineSensorHistory = async (machineId, params = {}) => {
  const response = await api.get(`/analytics/timeseries/${machineId}/sensors`, { params });
  return response.data;
};

export const getFleetDrift = async () => {
  const response = await api.get('/analytics/correlation');
  return response.data.data;
};

export const getMachineDrift = async (machineId) => {
  const response = await api.get(`/analytics/correlation/${machineId}`);
  return response.data.data;
};

export const getFailureSummary = async (params = {}) => {
  const response = await api.get('/analytics/failures/summary', { params });
  return response.data.data;
};

export const getFailures = async (params = {}) => {
  const response = await api.get('/analytics/failures', { params });
  return response.data;
};

export const getErrorSummary = async (params = {}) => {
  const response = await api.get('/analytics/errors/summary', { params });
  return response.data.data;
};

export const getErrors = async (params = {}) => {
  const response = await api.get('/analytics/errors', { params });
  return response.data;
};

// --- Maintenance Logs APIs ---
export const getMaintenanceHistory = async (params = {}) => {
  // Support passing machineId directly or as key in params
  let targetParams = { ...params };
  if (typeof params === 'string' || typeof params === 'number') {
    targetParams = { machineId: params };
  }
  const response = await api.get('/maintenance', { params: targetParams });
  return response.data;
};

export const logMaintenance = async (maintenanceData) => {
  const response = await api.post('/maintenance', maintenanceData);
  return response.data.data;
};

// --- Defect Logs APIs ---
export const getDefects = async (params = {}) => {
  const response = await api.get('/defects', { params });
  return response.data;
};

export const logDefect = async (defectData) => {
  const response = await api.post('/defects', defectData);
  return response.data.data;
};

// --- Telemetry Logs APIs ---
export const postTelemetry = async (telemetryData) => {
  const response = await api.post('/telemetry', telemetryData);
  return response.data.data;
};

export const getTelemetryLogs = async (params = {}) => {
  const response = await api.get('/telemetry', { params });
  return response.data;
};

// --- User Management APIs (Admin only) ---
export const getAllUsers = async () => {
  const response = await api.get('/users');
  return response.data.data;
};

export const updateUserRole = async (id, role) => {
  const response = await api.put(`/users/${id}/role`, { role });
  return response.data.data;
};
