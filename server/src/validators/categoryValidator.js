const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createCategorySchema = {
  body: z.object({
    name: z
      .string({ required_error: 'Category name is required' })
      .trim()
      .min(1, 'Category name cannot be empty')
      .max(40, 'Category name must be at most 40 characters'),
  }),
};

const categoryIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid category ID'),
  }),
};

module.exports = { createCategorySchema, categoryIdParamSchema };
