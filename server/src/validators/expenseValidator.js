const { z } = require('zod');
const { PAYMENT_METHODS } = require('../models/Expense');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

function isValidCalendarDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function parseStrictDate(val) {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val;
  }
  if (typeof val !== 'string' || !val.trim()) {
    return null;
  }
  const trimmed = val.trim();
  const datePrefixMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (datePrefixMatch) {
    const year = Number(datePrefixMatch[1]);
    const month = Number(datePrefixMatch[2]);
    const day = Number(datePrefixMatch[3]);
    if (!isValidCalendarDate(year, month, day)) {
      return null;
    }
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const strictAmountSchema = z.preprocess(
  (val) => {
    if (typeof val === 'boolean' || val === null || val === '') {
      return undefined;
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? undefined : Number(trimmed);
    }
    return val;
  },
  z
    .number({
      required_error: 'Amount is required',
      invalid_type_error: 'Amount must be a number',
    })
    .finite('Amount must be a finite number')
    .min(0.01, 'Amount must be at least 0.01')
);

const strictDateSchema = z.preprocess(
  (val) => parseStrictDate(val) ?? val,
  z.date({ required_error: 'Date is required', invalid_type_error: 'Invalid date' })
);

const createExpenseSchema = {
  body: z.object({
    amount: strictAmountSchema,
    category: z
      .string({ required_error: 'Category is required' })
      .regex(objectIdRegex, 'Invalid category ID'),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(1, 'Description is required')
      .max(200, 'Description must be at most 200 characters'),
    date: strictDateSchema,
    paymentMethod: z.enum(PAYMENT_METHODS).default('card'),
  }),
};

const updateExpenseSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid expense ID'),
  }),
  body: z
    .object({
      amount: strictAmountSchema.optional(),
      category: z.string().regex(objectIdRegex, 'Invalid category ID').optional(),
      description: z
        .string()
        .trim()
        .min(1, 'Description cannot be empty')
        .max(200, 'Description must be at most 200 characters')
        .optional(),
      date: strictDateSchema.optional(),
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
  parseStrictDate,
};
