const MachineModel = require('../models/machine.model');

const getAllMachines = async (req, res, next) => {
  try {
    const { page, limit, search, type, status, sortBy, sortOrder } = req.query;
    const result = await MachineModel.findPaginated({
      page,
      limit,
      search,
      type,
      status,
      sortBy,
      sortOrder
    });
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getMachineById = async (req, res, next) => {
  try {
    const machine = await MachineModel.findById(req.params.id);
    if (!machine) {
      return res.status(404).json({
        success: false,
        message: 'Machine not found'
      });
    }
    return res.status(200).json({
      success: true,
      data: machine
    });
  } catch (error) {
    next(error);
  }
};

const createMachine = async (req, res, next) => {
  try {
    const newMachine = await MachineModel.create(req.body);
    return res.status(201).json({
      success: true,
      data: newMachine
    });
  } catch (error) {
    next(error);
  }
};

const updateMachine = async (req, res, next) => {
  try {
    const updated = await MachineModel.update(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Machine not found'
      });
    }
    return res.status(200).json({
      success: true,
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllMachines, getMachineById, createMachine, updateMachine };