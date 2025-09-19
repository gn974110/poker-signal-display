/**
 * Error Handling Middleware
 * Provides centralized error handling for API routes
 */

/**
 * Async error wrapper to catch and pass errors to error handler
 * @param {Function} fn - Async function to wrap
 * @returns {Function} Wrapped function
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Main error handling middleware
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error details
  console.error(`Error: ${error.message}`, {
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });

  // Default error response
  let response = {
    success: false,
    error: 'Internal Server Error',
    message: 'An unexpected error occurred'
  };

  let statusCode = 500;

  // Handle specific error types
  if (err.name === 'ValidationError') {
    // Validation errors
    response = {
      success: false,
      error: 'Validation Error',
      message: 'One or more validation errors occurred',
      details: err.details || err.message
    };
    statusCode = 400;
  } else if (err.name === 'CastError') {
    // Database casting errors
    response = {
      success: false,
      error: 'Invalid Data Format',
      message: 'The provided data format is invalid'
    };
    statusCode = 400;
  } else if (err.code === 11000) {
    // MongoDB duplicate key error
    response = {
      success: false,
      error: 'Duplicate Entry',
      message: 'A record with this data already exists'
    };
    statusCode = 409;
  } else if (err.name === 'JsonWebTokenError') {
    // JWT errors
    response = {
      success: false,
      error: 'Invalid Token',
      message: 'Authentication token is invalid'
    };
    statusCode = 401;
  } else if (err.name === 'TokenExpiredError') {
    // JWT expiration
    response = {
      success: false,
      error: 'Token Expired',
      message: 'Authentication token has expired'
    };
    statusCode = 401;
  } else if (err.name === 'UnauthorizedError') {
    // Authorization errors
    response = {
      success: false,
      error: 'Unauthorized',
      message: 'Access denied'
    };
    statusCode = 401;
  } else if (err.name === 'ForbiddenError') {
    // Forbidden errors
    response = {
      success: false,
      error: 'Forbidden',
      message: 'Insufficient permissions'
    };
    statusCode = 403;
  } else if (err.name === 'NotFoundError' || err.message.includes('not found')) {
    // Not found errors
    response = {
      success: false,
      error: 'Not Found',
      message: err.message || 'The requested resource was not found'
    };
    statusCode = 404;
  } else if (err.name === 'TimeoutError') {
    // Timeout errors
    response = {
      success: false,
      error: 'Request Timeout',
      message: 'The request took too long to process'
    };
    statusCode = 408;
  } else if (err.name === 'RateLimitError') {
    // Rate limiting errors
    response = {
      success: false,
      error: 'Rate Limit Exceeded',
      message: 'Too many requests. Please try again later.'
    };
    statusCode = 429;
  } else if (err.name === 'DatabaseError' || err.message.includes('database')) {
    // Database connection/query errors
    response = {
      success: false,
      error: 'Database Error',
      message: 'A database error occurred'
    };
    statusCode = 503;
  } else if (err.name === 'ServiceUnavailableError') {
    // Service unavailable
    response = {
      success: false,
      error: 'Service Unavailable',
      message: 'The service is temporarily unavailable'
    };
    statusCode = 503;
  } else if (err.name === 'GameNotFoundError') {
    // Game/round not found
    response = {
      success: false,
      error: 'Game Not Found',
      message: err.message || 'The requested game round was not found'
    };
    statusCode = 404;
  } else if (err.name === 'InvalidGameStateError') {
    // Invalid game state
    response = {
      success: false,
      error: 'Invalid Game State',
      message: err.message || 'The game is in an invalid state for this operation'
    };
    statusCode = 422;
  } else if (err.name === 'ScannerConnectionError') {
    // Scanner system connection issues
    response = {
      success: false,
      error: 'Scanner Connection Error',
      message: 'Unable to connect to the scanner system'
    };
    statusCode = 503;
  } else if (err.name === 'CardDataError') {
    // Card data parsing/validation errors
    response = {
      success: false,
      error: 'Card Data Error',
      message: err.message || 'Invalid or corrupted card data'
    };
    statusCode = 422;
  } else if (err.name === 'MonitoringServiceError') {
    // Monitoring service specific errors
    response = {
      success: false,
      error: 'Monitoring Service Error',
      message: err.message || 'Error accessing monitoring data'
    };
    statusCode = 503;
  } else if (err.name === 'GameServiceError') {
    // Game service specific errors
    response = {
      success: false,
      error: 'Game Service Error',
      message: err.message || 'Error accessing game data'
    };
    statusCode = 503;
  } else if (err.name === 'ResultCalculationError') {
    // Game result calculation errors
    response = {
      success: false,
      error: 'Result Calculation Error',
      message: err.message || 'Error calculating game results'
    };
    statusCode = 422;
  } else if (err.statusCode || err.status) {
    // Custom status code errors
    statusCode = err.statusCode || err.status;
    response = {
      success: false,
      error: err.name || 'Error',
      message: err.message || 'An error occurred'
    };
  }

  // Add additional context in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
    response.details = {
      name: err.name,
      code: err.code,
      statusCode: err.statusCode || err.status
    };
  }

  // Add request context for debugging
  response.meta = {
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  };

  // Send error response
  res.status(statusCode).json(response);
};

/**
 * 404 Not Found handler for undefined routes
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const notFoundHandler = (req, res, next) => {
  const error = new Error(`Route not found - ${req.originalUrl}`);
  error.name = 'NotFoundError';
  error.statusCode = 404;
  next(error);
};

/**
 * Create a service error with specific properties
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {string} name - Error name
 * @returns {Error} Formatted error object
 */
const createServiceError = (message, statusCode = 500, name = 'ServiceError') => {
  const error = new Error(message);
  error.name = name;
  error.statusCode = statusCode;
  return error;
};

/**
 * Database error handler helper
 * @param {Error} err - Database error
 * @returns {Error} Formatted database error
 */
const handleDatabaseError = (err) => {
  const error = new Error('Database operation failed');
  error.name = 'DatabaseError';
  error.statusCode = 503;
  error.originalError = err.message;
  return error;
};

/**
 * Validation error handler helper
 * @param {string|Array} errors - Validation error details
 * @returns {Error} Formatted validation error
 */
const handleValidationError = (errors) => {
  const error = new Error('Validation failed');
  error.name = 'ValidationError';
  error.statusCode = 400;
  error.details = Array.isArray(errors) ? errors : [errors];
  return error;
};

/**
 * Rate limiting error handler
 * @param {string} message - Rate limit message
 * @returns {Error} Formatted rate limit error
 */
const handleRateLimitError = (message = 'Rate limit exceeded') => {
  const error = new Error(message);
  error.name = 'RateLimitError';
  error.statusCode = 429;
  return error;
};

/**
 * Authentication error handler
 * @param {string} message - Auth error message
 * @returns {Error} Formatted auth error
 */
const handleAuthError = (message = 'Authentication failed') => {
  const error = new Error(message);
  error.name = 'UnauthorizedError';
  error.statusCode = 401;
  return error;
};

/**
 * Authorization error handler
 * @param {string} message - Authorization error message
 * @returns {Error} Formatted authorization error
 */
const handleAuthorizationError = (message = 'Access forbidden') => {
  const error = new Error(message);
  error.name = 'ForbiddenError';
  error.statusCode = 403;
  return error;
};

/**
 * Game not found error handler
 * @param {string} roundId - Round ID that was not found
 * @param {string} message - Custom error message
 * @returns {Error} Formatted game not found error
 */
const handleGameNotFoundError = (roundId, message) => {
  const error = new Error(message || `Game round ${roundId} not found`);
  error.name = 'GameNotFoundError';
  error.statusCode = 404;
  error.roundId = roundId;
  return error;
};

/**
 * Invalid game state error handler
 * @param {string} currentState - Current game state
 * @param {string} expectedState - Expected game state
 * @param {string} message - Custom error message
 * @returns {Error} Formatted invalid game state error
 */
const handleInvalidGameStateError = (currentState, expectedState, message) => {
  const error = new Error(message || `Game is in state '${currentState}', expected '${expectedState}'`);
  error.name = 'InvalidGameStateError';
  error.statusCode = 422;
  error.currentState = currentState;
  error.expectedState = expectedState;
  return error;
};

/**
 * Scanner connection error handler
 * @param {string} message - Error message
 * @param {string} scannerEndpoint - Scanner endpoint that failed
 * @returns {Error} Formatted scanner connection error
 */
const handleScannerConnectionError = (message, scannerEndpoint) => {
  const error = new Error(message || 'Scanner system connection failed');
  error.name = 'ScannerConnectionError';
  error.statusCode = 503;
  error.scannerEndpoint = scannerEndpoint;
  return error;
};

/**
 * Card data error handler
 * @param {string} message - Error message
 * @param {Object} cardData - Invalid card data
 * @returns {Error} Formatted card data error
 */
const handleCardDataError = (message, cardData) => {
  const error = new Error(message || 'Invalid card data format');
  error.name = 'CardDataError';
  error.statusCode = 422;
  error.cardData = cardData;
  return error;
};

/**
 * Monitoring service error handler
 * @param {string} message - Error message
 * @param {string} operation - Failed operation
 * @returns {Error} Formatted monitoring service error
 */
const handleMonitoringServiceError = (message, operation) => {
  const error = new Error(message || 'Monitoring service operation failed');
  error.name = 'MonitoringServiceError';
  error.statusCode = 503;
  error.operation = operation;
  return error;
};

/**
 * Game service error handler
 * @param {string} message - Error message
 * @param {string} operation - Failed operation
 * @returns {Error} Formatted game service error
 */
const handleGameServiceError = (message, operation) => {
  const error = new Error(message || 'Game service operation failed');
  error.name = 'GameServiceError';
  error.statusCode = 503;
  error.operation = operation;
  return error;
};

/**
 * Result calculation error handler
 * @param {string} message - Error message
 * @param {Object} gameData - Game data that caused the error
 * @returns {Error} Formatted result calculation error
 */
const handleResultCalculationError = (message, gameData) => {
  const error = new Error(message || 'Unable to calculate game result');
  error.name = 'ResultCalculationError';
  error.statusCode = 422;
  error.gameData = gameData;
  return error;
};

/**
 * Performance degradation warning handler
 * @param {string} operation - Operation that is performing slowly
 * @param {number} responseTime - Current response time in ms
 * @param {number} threshold - Performance threshold in ms
 * @returns {Error} Formatted performance warning
 */
const handlePerformanceWarning = (operation, responseTime, threshold = 1000) => {
  const error = new Error(`Performance degradation detected: ${operation} took ${responseTime}ms (threshold: ${threshold}ms)`);
  error.name = 'PerformanceWarning';
  error.statusCode = 200; // Not an error, but a warning
  error.responseTime = responseTime;
  error.threshold = threshold;
  error.operation = operation;
  return error;
};

module.exports = {
  asyncHandler,
  errorHandler,
  notFoundHandler,
  createServiceError,
  handleDatabaseError,
  handleValidationError,
  handleRateLimitError,
  handleAuthError,
  handleAuthorizationError,
  // Poker-specific error handlers
  handleGameNotFoundError,
  handleInvalidGameStateError,
  handleScannerConnectionError,
  handleCardDataError,
  handleMonitoringServiceError,
  handleGameServiceError,
  handleResultCalculationError,
  handlePerformanceWarning
};