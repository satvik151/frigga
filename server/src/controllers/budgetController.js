const asyncHandler = require('../utils/asyncHandler');
const budgetService = require('../services/budgetService');

const upsertBudget = asyncHandler(async (req, res) => {
  const budget = await budgetService.upsertBudget(req.user._id, req.body);
  res.status(200).json({ data: budget });
});

const getBudgets = asyncHandler(async (req, res) => {
  const result = await budgetService.listBudgets(req.user._id, req.query.month);
  res.status(200).json(result);
});

const getBudgetStatus = asyncHandler(async (req, res) => {
  const result = await budgetService.getBudgetStatus(req.user._id, req.query.month);
  res.status(200).json(result);
});

const deleteBudget = asyncHandler(async (req, res) => {
  const result = await budgetService.deleteBudget(req.user._id, req.params.id);
  res.status(200).json(result);
});

module.exports = {
  upsertBudget,
  getBudgets,
  getBudgetStatus,
  deleteBudget,
};
