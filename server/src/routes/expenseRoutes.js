const express = require('express');
const expenseController = require('../controllers/expenseController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createExpenseSchema,
  updateExpenseSchema,
  expenseIdParamSchema,
  listExpensesSchema,
} = require('../validators/expenseValidator');

const router = express.Router();

router.use(protect);

router.get('/', validate(listExpensesSchema), expenseController.getExpenses);
router.post('/', validate(createExpenseSchema), expenseController.createExpense);
router.get('/:id', validate(expenseIdParamSchema), expenseController.getExpense);
router.put('/:id', validate(updateExpenseSchema), expenseController.updateExpense);
router.delete('/:id', validate(expenseIdParamSchema), expenseController.deleteExpense);

module.exports = router;
