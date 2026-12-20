const { z } = require('zod');
const { PAYMENT_METHODS } = require('../models/Expense');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createExpenseSchema = {
  body: z.object({
    amount: z.coerce
      .number({
        required_error: 'Amount is required',
        invalid_type_error: 'Amount must be a number',
      })
      .positive('Amount must be greater than 0'),
    category: z
      .string({ required_error: 'Category is required' })
      .regex(objectIdRegex, 'Invalid category ID'),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(1, 'Description is required')
      .max(200, 'Description must be at most 200 characters'),
    date: z.coerce.date({ required_error: 'Date is required', invalid_type_error: 'Invalid date' }),
    paymentMethod: z.enum(PAYMENT_METHODS).default('card'),
  }),
};

const updateExpenseSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid expense ID'),
  }),
  body: z
    .object({
      amount: z.coerce.number().positive('Amount must be greater than 0').optional(),
      category: z.string().regex(objectIdRegex, 'Invalid category ID').optional(),
      description: z
        .string()
        .trim()
        .min(1, 'Description cannot be empty')
        .max(200, 'Description must be at most 200 characters')
        .optional(),
      date: z.coerce.date({ invalid_type_error: 'Invalid date' }).optional(),
      paymentMethod: z.enum(PAYMENT_METHODS).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

const expenseIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid expense ID'),
  }),
};

const listExpensesSchema = {
  query: z.object({
    category: z.string().regex(objectIdRegex, 'Invalid category ID').optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    search: z.string().trim().max(100).optional(),
    sortBy: z.enum(['date', 'amount', 'createdAt']).default('date'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  }),
};

module.exports = {
  createExpenseSchema,
  updateExpenseSchema,
  expenseIdParamSchema,
  listExpensesSchema,
};
