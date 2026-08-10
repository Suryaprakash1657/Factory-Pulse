require('./config/dotenv');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const errorMiddleware = require('./middleware/error.middleware');

// Routes
const authRoutes = require('./routes/auth.routes');
const machineRoutes = require('./routes/machine.routes');
const telemetryRoutes = require('./routes/telemetry.routes');
const maintenanceRoutes = require('./routes/maintenance.routes');
const defectRoutes = require('./routes/defect.routes');
const alertRoutes = require('./routes/alert.routes');
const settingsRoutes = require('./routes/settings.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const userRoutes = require('./routes/users.routes');

const app = express();

// Middleware
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Base Route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'FactoryPulse API Gateway Online'
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/machines', machineRoutes);
app.use('/api/v1/telemetry', telemetryRoutes);
app.use('/api/v1/maintenance', maintenanceRoutes);
app.use('/api/v1/defects', defectRoutes);
app.use('/api/v1/alerts', alertRoutes);
app.use('/api/v1/settings', settingsRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/users', userRoutes);

// Handle 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Global Error Handler
app.use(errorMiddleware);

module.exports = app;
//app.js