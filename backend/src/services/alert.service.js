const AlertModel = require('../models/alert.model');

/**
 * Alert Service
 */
class AlertService {
  static async getAlerts() {
    return AlertModel.findAll();
  }

  static async getAlertsPaginated(options) {
    return AlertModel.findPaginated(options);
  }

  static async acknowledgeAlert(id) {
    return AlertModel.acknowledge(id);
  }

  static async clearAllAlerts() {
    return AlertModel.clearAll();
  }

  static async createAlert(alertData) {
    return AlertModel.create(alertData);
  }
}

module.exports = AlertService;