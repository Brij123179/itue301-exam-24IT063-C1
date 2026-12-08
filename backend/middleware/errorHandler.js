/**
 * Global error handler middleware.
 * Maps Mongoose ValidationError, duplicate key (11000), and CastError to clean JSON
 * without exposing stack traces or raw database internals.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
    });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join('; '),
      errors: messages,
    });
  }

  if (err.code === 11000) {
    const duplicateField = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'field';
    const message =
      duplicateField === 'email'
        ? 'Email is already registered'
        : `Duplicate value for ${duplicateField}`;
    return res.status(409).json({
      success: false,
      message,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'identifier'} format`,
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Authentication token is invalid or expired',
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Internal server error' : err.message,
  });
}

module.exports = errorHandler;
