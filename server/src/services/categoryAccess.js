const { Category } = require('../models/Category');
const ApiError = require('../utils/ApiError');

async function ensureUserCategory(userId, categoryId) {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }
  return category;
}

module.exports = { ensureUserCategory };
