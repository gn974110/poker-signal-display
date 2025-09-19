/**
 * Request Validation Middleware
 * Provides common validation functions for API routes
 */

/**
 * Validate round ID parameter
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateRoundId = (req, res, next) => {
  const { roundId } = req.params;

  if (!roundId || typeof roundId !== 'string' || roundId.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid round ID',
      message: 'Round ID must be a non-empty string',
      field: 'roundId'
    });
  }

  // Trim and normalize the round ID
  req.params.roundId = roundId.trim();
  next();
};

/**
 * Validate date range parameters
 * @param {Array} requiredFields - Array of required date field names
 * @returns {Function} Middleware function
 */
const validateDateRange = (requiredFields = []) => {
  return (req, res, next) => {
    const errors = [];

    // Check required fields
    for (const field of requiredFields) {
      if (!req.query[field]) {
        errors.push({
          field,
          message: `${field} is required`
        });
      }
    }

    // Validate date format for all date fields
    const dateFields = ['startDate', 'endDate', 'startTime', 'endTime', 'currentStart', 'currentEnd', 'previousStart', 'previousEnd'];

    for (const field of dateFields) {
      if (req.query[field]) {
        const date = new Date(req.query[field]);
        if (isNaN(date.getTime())) {
          errors.push({
            field,
            message: `${field} must be a valid ISO date string`
          });
        }
      }
    }

    // Validate date range logic
    if (req.query.startDate && req.query.endDate) {
      const start = new Date(req.query.startDate);
      const end = new Date(req.query.endDate);

      if (start >= end) {
        errors.push({
          field: 'dateRange',
          message: 'startDate must be before endDate'
        });
      }

      // Check if date range is reasonable (not more than 1 year)
      const daysDiff = (end - start) / (1000 * 60 * 60 * 24);
      if (daysDiff > 365) {
        errors.push({
          field: 'dateRange',
          message: 'Date range cannot exceed 365 days'
        });
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        message: 'One or more validation errors occurred',
        errors
      });
    }

    next();
  };
};

/**
 * Validate pagination parameters
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validatePagination = (req, res, next) => {
  const errors = [];

  // Validate page parameter
  if (req.query.page !== undefined) {
    const page = parseInt(req.query.page);
    if (isNaN(page) || page < 1) {
      errors.push({
        field: 'page',
        message: 'page must be a positive integer'
      });
    } else {
      req.query.page = page;
    }
  }

  // Validate limit parameter
  if (req.query.limit !== undefined) {
    const limit = parseInt(req.query.limit);
    if (isNaN(limit) || limit < 1 || limit > 1000) {
      errors.push({
        field: 'limit',
        message: 'limit must be an integer between 1 and 1000'
      });
    } else {
      req.query.limit = limit;
    }
  }

  // Validate sortOrder parameter
  if (req.query.sortOrder !== undefined) {
    const validOrders = ['asc', 'desc'];
    if (!validOrders.includes(req.query.sortOrder.toLowerCase())) {
      errors.push({
        field: 'sortOrder',
        message: 'sortOrder must be either "asc" or "desc"'
      });
    } else {
      req.query.sortOrder = req.query.sortOrder.toLowerCase();
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      message: 'One or more validation errors occurred',
      errors
    });
  }

  next();
};

/**
 * Validate search query parameters
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateSearchQuery = (req, res, next) => {
  const { query, type } = req.query;
  const errors = [];

  // Validate query parameter
  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    errors.push({
      field: 'query',
      message: 'query must be a non-empty string'
    });
  } else if (query.trim().length > 100) {
    errors.push({
      field: 'query',
      message: 'query cannot exceed 100 characters'
    });
  } else {
    req.query.query = query.trim();
  }

  // Validate type parameter
  if (type !== undefined) {
    const validTypes = ['round_id', 'merchant_code', 'table'];
    if (!validTypes.includes(type)) {
      errors.push({
        field: 'type',
        message: `type must be one of: ${validTypes.join(', ')}`
      });
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      message: 'One or more validation errors occurred',
      errors
    });
  }

  next();
};

/**
 * Validate boolean parameters
 * @param {Array} booleanFields - Array of field names that should be booleans
 * @returns {Function} Middleware function
 */
const validateBooleans = (booleanFields = []) => {
  return (req, res, next) => {
    const errors = [];

    for (const field of booleanFields) {
      if (req.query[field] !== undefined) {
        const value = req.query[field];
        if (value !== 'true' && value !== 'false') {
          errors.push({
            field,
            message: `${field} must be either "true" or "false"`
          });
        } else {
          req.query[field] = value === 'true';
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        message: 'One or more validation errors occurred',
        errors
      });
    }

    next();
  };
};

/**
 * Validate timeframe parameter for metrics
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateTimeframe = (req, res, next) => {
  const { timeframe } = req.query;

  if (timeframe !== undefined) {
    const validTimeframes = ['1h', '6h', '24h', '7d'];
    if (!validTimeframes.includes(timeframe)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid timeframe',
        message: `timeframe must be one of: ${validTimeframes.join(', ')}`,
        field: 'timeframe'
      });
    }
  }

  next();
};

/**
 * Validate granularity parameter for trends
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateGranularity = (req, res, next) => {
  const { granularity } = req.query;

  if (granularity !== undefined) {
    const validGranularities = ['hour', 'day', 'week'];
    if (!validGranularities.includes(granularity)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid granularity',
        message: `granularity must be one of: ${validGranularities.join(', ')}`,
        field: 'granularity'
      });
    }
  }

  next();
};

/**
 * Sanitize string inputs to prevent injection attacks
 * @param {Array} stringFields - Array of field names to sanitize
 * @returns {Function} Middleware function
 */
const sanitizeInputs = (stringFields = []) => {
  return (req, res, next) => {
    // Sanitize query parameters
    for (const field of stringFields) {
      if (req.query[field] && typeof req.query[field] === 'string') {
        // Basic sanitization - remove potentially dangerous characters
        req.query[field] = req.query[field]
          .replace(/[<>\"']/g, '') // Remove HTML/SQL injection characters
          .trim()
          .substring(0, 100); // Limit length
      }
    }

    // Sanitize path parameters
    for (const field of stringFields) {
      if (req.params[field] && typeof req.params[field] === 'string') {
        req.params[field] = req.params[field]
          .replace(/[<>\"']/g, '')
          .trim()
          .substring(0, 100);
      }
    }

    next();
  };
};

/**
 * Validate poker/baccarat result types
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateResultType = (req, res, next) => {
  const { result } = req.query;

  if (result !== undefined) {
    const validResults = ['Banker Win', 'Player Win', 'Tie'];
    if (!validResults.includes(result)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid result type',
        message: `result must be one of: ${validResults.join(', ')}`,
        field: 'result'
      });
    }
  }

  next();
};

/**
 * Validate merchant code format
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateMerchantCode = (req, res, next) => {
  const { merchantCode } = req.query;

  if (merchantCode !== undefined) {
    // Merchant codes should be alphanumeric, 2-10 characters
    const merchantCodeRegex = /^[A-Z0-9]{2,10}$/i;
    if (!merchantCodeRegex.test(merchantCode)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid merchant code',
        message: 'merchantCode must be 2-10 alphanumeric characters',
        field: 'merchantCode'
      });
    }

    // Sanitize to uppercase
    req.query.merchantCode = merchantCode.toUpperCase();
  }

  next();
};

/**
 * Validate hall identifier
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateHall = (req, res, next) => {
  const { hall } = req.query;

  if (hall !== undefined) {
    // Hall names should be alphanumeric with optional spaces/dashes, max 20 chars
    const hallRegex = /^[A-Z0-9\s\-]{1,20}$/i;
    if (!hallRegex.test(hall)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid hall',
        message: 'hall must be 1-20 alphanumeric characters (spaces and dashes allowed)',
        field: 'hall'
      });
    }

    // Trim and normalize
    req.query.hall = hall.trim();
  }

  next();
};

/**
 * Validate table number format
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateTableNo = (req, res, next) => {
  const { tableNo } = req.query;

  if (tableNo !== undefined) {
    // Table numbers should be alphanumeric, 1-10 characters
    const tableNoRegex = /^[A-Z0-9]{1,10}$/i;
    if (!tableNoRegex.test(tableNo)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid table number',
        message: 'tableNo must be 1-10 alphanumeric characters',
        field: 'tableNo'
      });
    }

    // Normalize to uppercase
    req.query.tableNo = tableNo.toUpperCase();
  }

  next();
};

/**
 * Validate shoe ID format
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateShoeId = (req, res, next) => {
  const { shoeId } = req.query;

  if (shoeId !== undefined) {
    // Shoe IDs should be non-empty strings, max 50 characters
    if (typeof shoeId !== 'string' || shoeId.trim().length === 0 || shoeId.length > 50) {
      return res.status(400).json({
        success: false,
        error: 'Invalid shoe ID',
        message: 'shoeId must be a non-empty string with maximum 50 characters',
        field: 'shoeId'
      });
    }

    // Trim whitespace
    req.query.shoeId = shoeId.trim();
  }

  next();
};

/**
 * Validate statistics period parameter
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateStatsPeriod = (req, res, next) => {
  const { period } = req.query;

  if (period !== undefined) {
    const validPeriods = ['today', 'week', 'month'];
    if (!validPeriods.includes(period)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid period',
        message: `period must be one of: ${validPeriods.join(', ')}`,
        field: 'period'
      });
    }
  }

  next();
};

/**
 * Validate poker game state sequences
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const validateGameState = (req, res, next) => {
  const { status } = req.query;

  if (status !== undefined) {
    // Valid game states for poker/baccarat scanner system
    const validStates = ['S', 'P', 'D', 'I', 'G', 'C', 'E'];
    if (!validStates.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid game state',
        message: `status must be one of: ${validStates.join(', ')} (S=Start, P=Player, D=Dealer, I=Insurance, G=Game, C=Complete, E=Error)`,
        field: 'status'
      });
    }
  }

  next();
};

/**
 * Comprehensive validation for rounds list endpoint
 * Combines multiple validation checks specific to poker game queries
 */
const validateRoundsQuery = [
  validatePagination,
  validateDateRange([]),
  validateResultType,
  validateMerchantCode,
  validateHall,
  validateTableNo,
  validateShoeId,
  validateBooleans(['hasError'])
];

/**
 * Comprehensive validation for stats endpoint
 * Combines validation checks specific to statistics queries
 */
const validateStatsQuery = [
  validateDateRange([]),
  validateStatsPeriod,
  validateMerchantCode
];

/**
 * Comprehensive validation for states endpoint
 * Combines validation checks specific to game state queries
 */
const validateStatesQuery = [
  validateRoundId,
  validateGameState
];

module.exports = {
  validateRoundId,
  validateDateRange,
  validatePagination,
  validateSearchQuery,
  validateBooleans,
  validateTimeframe,
  validateGranularity,
  sanitizeInputs,
  // Poker-specific validators
  validateResultType,
  validateMerchantCode,
  validateHall,
  validateTableNo,
  validateShoeId,
  validateStatsPeriod,
  validateGameState,
  // Combined validators for specific endpoints
  validateRoundsQuery,
  validateStatsQuery,
  validateStatesQuery
};