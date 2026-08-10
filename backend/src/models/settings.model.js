const db = require('../config/db');

class SettingsModel {
  static async getSystemSettings() {
    const result = await db.query('SELECT * FROM system_settings ORDER BY id ASC LIMIT 1;');
    if (result.rows.length === 0) {
      return {
        tempThreshold: 85.0,
        toolWearThreshold: 75.0,
        vibrationThreshold: 4.0,
        technicians: ["Alex Rivera", "Sarah Jenkins", "Mark Zhang", "Dave Vance", "Emma Watson"],
        defectTypes: ["Surface Roughness", "Dimensional Warping", "Flash Defect", "Surface Microcrack", "Sealing Tear", "Other"],
        serviceTypes: ["Scheduled", "Calibration", "Breakdown", "Audit"],
        severities: ["Minor", "Major", "Critical"],
        telemetrySimulatorEnabled: process.env.TELEMETRY_SIMULATOR_ENABLED !== 'false'
      };
    }

    const s = result.rows[0];
    return {
      tempThreshold: parseFloat(s.temp_threshold),
      toolWearThreshold: parseFloat(s.tool_wear_threshold),
      vibrationThreshold: parseFloat(s.vibration_threshold),
      technicians: s.technicians,
      defectTypes: s.defect_types,
      serviceTypes: s.service_types,
      severities: s.severities,
      telemetrySimulatorEnabled: process.env.TELEMETRY_SIMULATOR_ENABLED !== 'false'
    };
  }

  static async updateSystemSettings(newSettings) {
    const { tempThreshold, toolWearThreshold, vibrationThreshold, technicians, defectTypes, serviceTypes, severities } = newSettings;
    
    const checkRes = await db.query('SELECT id FROM system_settings ORDER BY id ASC LIMIT 1;');
    
    let result;
    if (checkRes.rows.length === 0) {
      result = await db.query(
        `INSERT INTO system_settings (temp_threshold, tool_wear_threshold, vibration_threshold, technicians, defect_types, service_types, severities)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *;`,
        [
          tempThreshold, 
          toolWearThreshold, 
          vibrationThreshold, 
          JSON.stringify(technicians || []), 
          JSON.stringify(defectTypes || []), 
          JSON.stringify(serviceTypes || []), 
          JSON.stringify(severities || [])
        ]
      );
    } else {
      const id = checkRes.rows[0].id;
      result = await db.query(
        `UPDATE system_settings
         SET temp_threshold = COALESCE($1, temp_threshold),
             tool_wear_threshold = COALESCE($2, tool_wear_threshold),
             vibration_threshold = COALESCE($3, vibration_threshold),
             technicians = COALESCE($4, technicians),
             defect_types = COALESCE($5, defect_types),
             service_types = COALESCE($6, service_types),
             severities = COALESCE($7, severities),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $8
         RETURNING *;`,
        [
          tempThreshold !== undefined ? tempThreshold : null,
          toolWearThreshold !== undefined ? toolWearThreshold : null,
          vibrationThreshold !== undefined ? vibrationThreshold : null,
          technicians ? JSON.stringify(technicians) : null,
          defectTypes ? JSON.stringify(defectTypes) : null,
          serviceTypes ? JSON.stringify(serviceTypes) : null,
          severities ? JSON.stringify(severities) : null,
          id
        ]
      );
    }

    const s = result.rows[0];
    return {
      tempThreshold: parseFloat(s.temp_threshold),
      toolWearThreshold: parseFloat(s.tool_wear_threshold),
      vibrationThreshold: parseFloat(s.vibration_threshold),
      technicians: s.technicians,
      defectTypes: s.defect_types,
      serviceTypes: s.service_types,
      severities: s.severities,
      telemetrySimulatorEnabled: process.env.TELEMETRY_SIMULATOR_ENABLED !== 'false'
    };
  }
}

module.exports = SettingsModel;