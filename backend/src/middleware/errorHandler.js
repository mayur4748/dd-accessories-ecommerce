'use strict';

const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Centralized error handler. Normalizes known errors into the API envelope.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  // Postgres unique violation
  if (err.code === '23505') {
    statusCode = 409;
    message = 'Resource already exists';
    details = err.detail;
  }
  // Postgres foreign key violation
  if (err.code === '23503') {
    statusCode = 400;
    message = 'Related resource not found';
  }

  if (statusCode >= 500 && !env.isProd) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {}),
      ...(!env.isProd && statusCode >= 500 ? { stack: err.stack } : {}),
    },
  });
}

module.exports = { notFound, errorHandler };
