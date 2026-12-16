import { AppError } from '../utils/AppError.js';

/**
 * Handles requests to undefined API routes.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Centralized Express error handler that maps operational, validation,
 * Mongoose, and JSON parsing errors to consistent JSON responses.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error.';
  let details = err.details || null;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON request body.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed.';
    details = Object.fromEntries(
      Object.entries(err.errors).map(([field, issue]) => [field, issue.message])
    );
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for field "${err.path}".`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'resource';
    message = `A record with that ${duplicateField} already exists.`;
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[OpsBoard API Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
  });
}
