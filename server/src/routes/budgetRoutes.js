const express = require('express');
const budgetController = require('../controllers/budgetController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  upsertBudgetSchema,
  monthQuerySchema,
  budgetIdParamSchema,
} = require('../validators/budgetValidator');

const router = express.Router();

router.use(protect);

router.get('/', validate(monthQuerySchema), budgetController.getBudgets);
router.get('/status', validate(monthQuerySchema), budgetController.getBudgetStatus);
router.put('/', validate(upsertBudgetSchema), budgetController.upsertBudget);
router.post('/', validate(upsertBudgetSchema), budgetController.upsertBudget);
router.delete('/:id', validate(budgetIdParamSchema), budgetController.deleteBudget);

module.exports = router;
