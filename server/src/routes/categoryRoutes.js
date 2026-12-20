const express = require('express');
const categoryController = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createCategorySchema, categoryIdParamSchema } = require('../validators/categoryValidator');

const router = express.Router();

router.use(protect);

router.get('/', categoryController.getCategories);
router.post('/', validate(createCategorySchema), categoryController.createCategory);
router.delete('/:id', validate(categoryIdParamSchema), categoryController.deleteCategory);

module.exports = router;
