const { Expense } = require('../models/Expense');
const { Category } = require('../models/Category');
const ApiError = require('../utils/ApiError');

async function ensureUserCategory(userId, categoryId) {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }
  return category;
}

function parseEndDate(rawEndDate) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawEndDate)) {
    return new Date(`${rawEndDate}T23:59:59.999Z`);
  }
  return new Date(rawEndDate);
}

function parseStartDate(rawStartDate) {
  return new Date(rawStartDate);
}

async function createExpense(userId, payload) {
  await ensureUserCategory(userId, payload.category);

  const expense = await Expense.create({
    ...payload,
    user: userId,
  });

  return expense.populate('category', 'name');
}

async function listExpenses(userId, query) {
  const { category, paymentMethod, startDate, endDate, search, sortBy, sortOrder, page, limit } =
    query;

  const filter = { user: userId };

  if (category) {
    filter.category = category;
  }

  if (paymentMethod) {
    filter.paymentMethod = paymentMethod;
  }

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      const parsedStart = parseStartDate(startDate);
      if (Number.isNaN(parsedStart.getTime())) {
        throw new ApiError(400, 'Invalid startDate');
      }
      filter.date.$gte = parsedStart;
    }
    if (endDate) {
      const parsedEnd = parseEndDate(endDate);
      if (Number.isNaN(parsedEnd.getTime())) {
        throw new ApiError(400, 'Invalid endDate');
      }
      filter.date.$lte = parsedEnd;
    }
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.description = { $regex: escaped, $options: 'i' };
  }

  const sortDirection = sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortBy]: sortDirection, _id: sortDirection };

  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    Expense.find(filter).populate('category', 'name').sort(sort).skip(skip).limit(limit),
    Expense.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    data,
    page,
    limit,
    total,
    totalPages,
  };
}

async function getExpenseById(userId, expenseId) {
  const expense = await Expense.findOne({ _id: expenseId, user: userId }).populate(
    'category',
    'name'
  );
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }
  return expense;
}

async function updateExpense(userId, expenseId, updates) {
  if (updates.category) {
    await ensureUserCategory(userId, updates.category);
  }

  const expense = await Expense.findOneAndUpdate(
    { _id: expenseId, user: userId },
    { $set: updates },
    { new: true, runValidators: true }
  ).populate('category', 'name');

  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }

  return expense;
}

async function deleteExpense(userId, expenseId) {
  const expense = await Expense.findOneAndDelete({ _id: expenseId, user: userId });
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }
  return { id: expenseId };
}

module.exports = {
  createExpense,
  listExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
};
