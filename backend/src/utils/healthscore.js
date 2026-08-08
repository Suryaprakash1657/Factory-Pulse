/**
 * Calculates health score based on parameters and thresholds.
 * @param {number} temp - Current temperature in Celsius.
 * @param {number} toolWear - Current tool wear in minutes.
 * @param {number} vibration - Current vibration in mm/s.
 * @param {object} thresholds - System settings thresholds.
 * @returns {number} Health score between 0 and 100.
 */
const calculateHealthScore = (temp, toolWear, vibration, thresholds) => {
  const tempThreshold = parseFloat(thresholds?.temp_threshold || thresholds?.tempThreshold || 85.0);
  const toolWearThreshold = parseFloat(thresholds?.tool_wear_threshold || thresholds?.toolWearThreshold || 75.0);
  const vibrationThreshold = parseFloat(thresholds?.vibration_threshold || thresholds?.vibrationThreshold || 4.0);

  let penalties = 0;

  if (temp > tempThreshold) {
    penalties += Math.min(30, 10 + (temp - tempThreshold) * 2);
  }
  if (toolWear > toolWearThreshold) {
    penalties += Math.min(30, 10 + (toolWear - toolWearThreshold) * 1.5);
  }
  if (vibration > vibrationThreshold) {
    penalties += Math.min(40, 15 + (vibration - vibrationThreshold) * 10);
  }

  const score = Math.max(0, Math.round(100 - penalties));
  return score;
};

module.exports = { calculateHealthScore };
//healthscore