const MaintenanceModel = require('../models/maintenance.model');

const logMaintenance = async (req, res, next) => {
  try {
    const log = await MaintenanceModel.create(req.body);
    return res.status(201).json({
      success: true,
      data: log
    });
  } catch (error) {
    next(error);
  }
};

const getMaintenanceHistory = async (req, res, next) => {
  try {
    const { page, limit, machine, technician, date, machineId, startDate, endDate, type } = req.query;
    const targetMachine = machine || machineId || req.params.machineId;
    const result = await MaintenanceModel.findPaginated({
      page,
      limit,
      machine: targetMachine,
      technician,
      date,
      startDate,
      endDate,
      type
    });
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { logMaintenance, getMaintenanceHistory };