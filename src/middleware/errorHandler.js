const { AppError } = require('../utils/errors');
const logger = require('../utils/logger');

function statusToCode(status) {
  switch (status) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    default:
      return 'ERROR';
  }
}

function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'BAD_REQUEST',
        message: 'Invalid JSON payload',
      },
    });
  }

  if (err instanceof AppError) {
    const body = {
      error: {
        code: statusToCode(err.statusCode),
        message: err.message,
      },
    };
    if (err.details) {
      body.error.details = err.details;
    }
    return res.status(err.statusCode).json(body);
  }

  if (err && err.code === 'ERR_SQLITE_ERROR') {
    logger.error('Database constraint or query error', {
      path: req.originalUrl,
      method: req.method,
      errorMessage: err.message,
    });
    return res.status(400).json({
      error: {
        code: 'BAD_REQUEST',
        message: 'Database operation failed due to invalid data or constraint violation',
      },
    });
  }

  logger.error('Unhandled server error', {
    path: req.originalUrl,
    method: req.method,
    errorName: err?.name,
    errorMessage: err?.message,
  });

  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    },
  });
}

module.exports = { errorHandler };
