const DefectModel = require('../models/defect.model');

const logDefect = async (req, res, next) => {
  try {
    const defect = await DefectModel.create(req.body);
    return res.status(201).json({
      success: true,
      data: defect
    });
  } catch (error) {
    next(error);
  }
};

const getAllDefects = async (req, res, next) => {
  try {
    const { page, limit, machine, severity, inspector, startDate, endDate } = req.query;
    const result = await DefectModel.findPaginated({
      page,
      limit,
      machine,
      severity,
      inspector,
      startDate,
      endDate
    });
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { logDefect, getAllDefects };