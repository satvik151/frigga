const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

function createStrictMoneySchema(label = 'Amount') {
  return z.preprocess(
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
        required_error: `${label} is required`,
        invalid_type_error: `${label} must be a number`,
      })
      .finite(`${label} must be a finite number`)
      .min(0.01, `${label} must be at least 0.01`)
  );
}

module.exports = { objectIdRegex, createStrictMoneySchema };
