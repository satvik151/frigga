const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { monthQuerySchema } = require('../validators/budgetValidator');

const router = express.Router();

router.use(protect);

router.get('/', validate(monthQuerySchema), dashboardController.getDashboard);

module.exports = router;
