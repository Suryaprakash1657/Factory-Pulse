const { Router } = require('express');
const { logDefect, getAllDefects } = require('../controllers/defect.controller');
const { defectRules } = require('../validators/defect.validator');
const validate = require('../middleware/validation.middleware');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.get('/', authMiddleware, getAllDefects);
router.post('/', authMiddleware, roleMiddleware('Admin', 'Quality Inspector'), defectRules, validate, logDefect);

module.exports = router;
//defectsroutes