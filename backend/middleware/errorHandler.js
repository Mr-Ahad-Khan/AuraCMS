/**
 * Centralized Express Error Handling Middleware.
 * Catches all errors thrown sync/async in routes and returns uniform JSON responses.
 * Also parses common Mongoose database exceptions (Validation, Duplicate Key, CastError)
 * into friendly client-facing API alerts.
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log to console for developer visibility (disable in production to avoid cluttering cloud logging platforms)
  if (process.env.NODE_ENV !== 'production') {
    console.error('[Global Error Handled]:', err);
  }

  // 1. Mongoose Bad ObjectId (CastError)
  // Triggers when a request queries a resource with a malformed ID (e.g. GET /api/posts/123-invalid)
  if (err.name === 'CastError') {
    const message = `Resource not found with id of ${err.value}`;
    error = { message, statusCode: 404 };
  }

  // 2. Mongoose Duplicate Key Error (11000)
  // Triggers when a unique field is violated, e.g. registering an email that already exists
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `Duplicate value entered for ${field}. Please use another value.`;
    error = { message, statusCode: 400 };
  }

  // 3. Mongoose Validation Error
  // Triggers when schemas validations fail (e.g. password too short)
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val) => val.message).join(', ');
    error = { message, statusCode: 400 };
  }

  // Determine final status code and response payload
  const statusCode = error.statusCode || err.statusCode || 500;
  const responseMessage = error.message || 'Server encountered an unexpected error.';

  res.status(statusCode).json({
    success: false,
    message: responseMessage,
    // Provide stack trace under development environments to ease debugging
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};

module.exports = errorHandler;
