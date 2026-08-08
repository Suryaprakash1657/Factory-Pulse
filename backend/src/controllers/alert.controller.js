const AlertService = require('../services/alert.service');

const getAllAlerts = async (req, res, next) => {
  try {
    const { page, limit, severity, acknowledged, date, startDate, endDate, search } = req.query;
    const result = await AlertService.getAlertsPaginated({ page, limit, severity, acknowledged, date, startDate, endDate, search });
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const acknowledgeAlert = async (req, res, next) => {
  try {
    const alert = await AlertService.acknowledgeAlert(req.params.id);
    return res.status(200).json({
      success: true,
      data: alert
    });
  } catch (error) {
    next(error);
  }
};

const clearAllAlerts = async (req, res, next) => {
  try {
    await AlertService.clearAllAlerts();
    return res.status(200).json({
      success: true,
      message: 'All alerts acknowledged'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllAlerts, acknowledgeAlert, clearAllAlerts };