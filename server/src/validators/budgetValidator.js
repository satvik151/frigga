const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const monthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

function getCurrentMonthUTC() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

const upsertBudgetSchema = {
  body: z.object({
    category: z
      .string({ required_error: 'Category is required' })
      .regex(objectIdRegex, 'Invalid category ID'),
    month: z
      .string({ required_error: 'Month is required' })
      .regex(monthRegex, 'Month must be in YYYY-MM format'),
    limit: z.coerce
      .number({
        required_error: 'Budget limit is required',
        invalid_type_error: 'Limit must be a number',
      })
      .positive('Budget limit must be greater than 0'),
  }),
};

const monthQuerySchema = {
  query: z.object({
    month: z
      .string()
      .regex(monthRegex, 'Month must be in YYYY-MM format')
      .optional()
      .transform((val) => val || getCurrentMonthUTC()),
  }),
};

const budgetIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid budget ID'),
  }),
};

module.exports = {
  upsertBudgetSchema,
  monthQuerySchema,
  budgetIdParamSchema,
  getCurrentMonthUTC,
};
