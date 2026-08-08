const { Router } = require('express');
const { logMaintenance, getMaintenanceHistory } = require('../controllers/maintenance.controller');
const { maintenanceRules } = require('../validators/maintenance.validator');
const validate = require('../middleware/validation.middleware');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.get('/', authMiddleware, getMaintenanceHistory);
router.post('/', authMiddleware, roleMiddleware('Admin', 'Maintenance Engineer'), maintenanceRules, validate, logMaintenance);

module.exports = router;
//maintanenceroutes