const TelemetryModel = require('../models/telemetry.model');

const postTelemetry = async (req, res, next) => {
  try {
    const reading = await TelemetryModel.saveReading(req.body);
    return res.status(201).json({
      success: true,
      data: reading
    });
  } catch (error) {
    next(error);
  }
};

const getTelemetryHistory = async (req, res, next) => {
  try {
    const { page, limit, machineId, startDate, endDate } = req.query;
    const history = await TelemetryModel.findPaginated({ page, limit, machineId, startDate, endDate });
    return res.status(200).json(history);
  } catch (error) {
    next(error);
  }
};

const getMachineTelemetryHistory = async (req, res, next) => {
  try {
    const { page, limit, startDate, endDate } = req.query;
    const machineId = req.params.machineId;
    const history = await TelemetryModel.findPaginated({ page, limit, machineId, startDate, endDate });
    return res.status(200).json(history);
  } catch (error) {
    next(error);
  }
};

module.exports = { postTelemetry, getTelemetryHistory, getMachineTelemetryHistory };