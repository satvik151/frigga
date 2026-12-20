const asyncHandler = require('../utils/asyncHandler');
const categoryService = require('../services/categoryService');

const getCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.listCategories(req.user._id);
  res.status(200).json({ data: categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.user._id, req.body);
  res.status(201).json({ data: category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const result = await categoryService.deleteCategory(req.user._id, req.params.id);
  res.status(200).json(result);
});

module.exports = {
  getCategories,
  createCategory,
  deleteCategory,
};
