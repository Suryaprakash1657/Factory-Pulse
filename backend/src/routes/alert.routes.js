const { Router } = require('express');
const { getAllAlerts, acknowledgeAlert, clearAllAlerts } = require('../controllers/alert.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.get('/', authMiddleware, getAllAlerts);
router.put('/:id/acknowledge', authMiddleware, roleMiddleware('Admin', 'Maintenance Engineer'), acknowledgeAlert);
router.put('/clear-all', authMiddleware, roleMiddleware('Admin', 'Maintenance Engineer'), clearAllAlerts);

module.exports = router;
//alertroutes