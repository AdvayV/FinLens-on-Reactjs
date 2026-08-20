const { AppError } = require('../lib/app-error.cjs');

function notFound(req, _res, next) {
  next(new AppError(404, `Route ${req.method} ${req.originalUrl} was not found`, 'NOT_FOUND'));
}

function errorHandler(error, _req, res, _next) {
  let normalized = error;
  if (error?.name === 'ValidationError') normalized = new AppError(400, 'Stored data failed validation', 'VALIDATION_ERROR');
  else if (error?.name === 'CastError') normalized = new AppError(400, 'Invalid resource identifier', 'INVALID_ID');
  else if (error?.code === 11000) normalized = new AppError(409, 'A record with that value already exists', 'CONFLICT');
  const status = normalized.statusCode || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    message: status >= 500 ? 'An unexpected server error occurred' : normalized.message,
    code: normalized.code || 'INTERNAL_ERROR',
    ...(normalized.details ? { details: normalized.details } : {}),
  });
}

module.exports = { notFound, errorHandler };
