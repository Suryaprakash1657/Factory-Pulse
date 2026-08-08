const { Router } = require('express');
const { getSettings, updateSettings } = require('../controllers/settings.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.get('/', authMiddleware, getSettings);
router.put('/', authMiddleware, roleMiddleware('Admin'), updateSettings);

module.exports = router;
//settingsroute