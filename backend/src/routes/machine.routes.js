const { Router } = require('express');
const { getAllMachines, getMachineById, createMachine, updateMachine } = require('../controllers/machine.controller');
const { machineRules } = require('../validators/machine.validator');
const validate = require('../middleware/validation.middleware');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.get('/', authMiddleware, getAllMachines);
router.get('/:id', authMiddleware, getMachineById);
router.post('/', authMiddleware, roleMiddleware('Admin', 'Maintenance Engineer'), machineRules, validate, createMachine);
router.put('/:id', authMiddleware, roleMiddleware('Admin', 'Maintenance Engineer'), machineRules, validate, updateMachine);

module.exports = router;
//machineroutes