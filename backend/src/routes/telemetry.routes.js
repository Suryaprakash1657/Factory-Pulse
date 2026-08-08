const { Router } = require('express');
const { postTelemetry, getTelemetryHistory, getMachineTelemetryHistory } = require('../controllers/telemetry.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = Router();

router.post('/', postTelemetry);
router.get('/', authMiddleware, getTelemetryHistory);
router.get('/:machineId', authMiddleware, getMachineTelemetryHistory);

module.exports = router;
//telemetryroutes