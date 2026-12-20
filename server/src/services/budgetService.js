const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const { Category } = require('../models/Category');
const { Expense } = require('../models/Expense');
const ApiError = require('../utils/ApiError');

function getMonthRangeUTC(month) {
  const [yearStr, monthStr] = month.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0));
  return { start, end };
}

async function ensureUserCategory(userId, categoryId) {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }
  return category;
}

async function upsertBudget(userId, { category, month, limit }) {
  await ensureUserCategory(userId, category);

  const budget = await Budget.findOneAndUpdate(
    { user: userId, category, month },
    { $set: { limit } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('category', 'name');

  return budget;
}

async function listBudgets(userId, month) {
  const budgets = await Budget.find({ user: userId, month })
    .populate('category', 'name')
    .sort({ createdAt: 1 });

  return { month, data: budgets };
}

async function getBudgetStatus(userId, month) {
  const { start, end } = getMonthRangeUTC(month);
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const [budgets, spentAgg] = await Promise.all([
    Budget.find({ user: userId, month }).populate('category', 'name').sort({ createdAt: 1 }),
    Expense.aggregate([
      {
        $match: {
          user: userObjectId,
          date: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: '$category',
          spent: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const spentByCategory = new Map(spentAgg.map((row) => [row._id.toString(), row.spent]));

  const data = budgets.map((budget) => {
    const catId = budget.category._id.toString();
    const spent = Math.round((spentByCategory.get(catId) || 0) * 100) / 100;
    const limit = budget.limit;
    const remaining = Math.round((limit - spent) * 100) / 100;
    const percentUsed = Math.round((spent / limit) * 10000) / 100;

    return {
      _id: budget._id,
      category: {
        _id: budget.category._id,
        name: budget.category.name,
      },
      month: budget.month,
      spent,
      limit,
      remaining,
      percentUsed,
      isWarning: percentUsed > 80,
      isOverBudget: percentUsed > 100,
    };
  });

  return { month, data };
}

async function deleteBudget(userId, budgetId) {
  const budget = await Budget.findOneAndDelete({ _id: budgetId, user: userId });
  if (!budget) {
    throw new ApiError(404, 'Budget not found');
  }
  return { id: budgetId };
}

module.exports = {
  getMonthRangeUTC,
  upsertBudget,
  listBudgets,
  getBudgetStatus,
  deleteBudget,
};
