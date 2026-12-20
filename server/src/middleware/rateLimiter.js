const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const authRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.nodeEnv === 'test' ? 1000 : env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      message: 'Too many authentication attempts, please try again later',
      details: null,
    },
  },
});

module.exports = { authRateLimiter };
