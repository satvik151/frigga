const env = require('../config/env');

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    details = [{ field: err.path, message: 'Invalid identifier format' }];
  } else if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    message = fields.length ? `Duplicate value for ${fields.join(', ')}` : 'Duplicate resource';
    details = fields.map((field) => ({ field, message: 'Already exists' }));
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    details = null;
  }

  if (statusCode === 500 && env.nodeEnv === 'production') {
    message = 'Internal server error';
    details = null;
  }

  res.status(statusCode).json({
    error: {
      message,
      details,
    },
  });
}

module.exports = errorHandler;
