//constants.js
module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET
    ? (() => { throw new Error('CRITICAL: JWT_SECRET environment variable must be set in production!'); })()
    : (process.env.JWT_SECRET || 'factorypulse-secret-key'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  DEFAULT_THRESHOLDS: {
    TEMP: 85.0,
    TOOL_WEAR: 75.0,
    VIBRATION: 4.0
  }
};
