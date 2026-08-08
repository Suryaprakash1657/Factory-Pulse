const SettingsModel = require('../models/settings.model');

const getSettings = async (req, res, next) => {
  try {
    const settings = await SettingsModel.getSystemSettings();
    return res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const settings = await SettingsModel.updateSystemSettings(req.body);
    return res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSettings, updateSettings };