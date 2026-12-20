const { Category } = require('../models/Category');
const { Expense } = require('../models/Expense');
const Budget = require('../models/Budget');
const ApiError = require('../utils/ApiError');

async function listCategories(userId) {
  return Category.find({ user: userId }).sort({ isDefault: -1, name: 1 });
}

async function createCategory(userId, { name }) {
  const existing = await Category.findOne({
    user: userId,
    name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
  });
  if (existing) {
    throw new ApiError(409, `Category "${name}" already exists`);
  }

  return Category.create({ name, user: userId, isDefault: false });
}

async function deleteCategory(userId, categoryId) {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const [expenseCount, budgetCount] = await Promise.all([
    Expense.countDocuments({ user: userId, category: categoryId }),
    Budget.countDocuments({ user: userId, category: categoryId }),
  ]);
  if (expenseCount > 0) {
    throw new ApiError(409, 'Cannot delete category with existing expenses');
  }
  if (budgetCount > 0) {
    throw new ApiError(409, 'Cannot delete category with existing budgets');
  }

  await category.deleteOne();
  return { id: categoryId };
}

module.exports = {
  listCategories,
  createCategory,
  deleteCategory,
};
