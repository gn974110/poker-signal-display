/**
 * Data Validation Utility for Database Operations
 * Provides SQL injection prevention, input validation, and sanitization
 */

const Joi = require('joi');
const { validationRules } = require('../config/database');
const logger = require('./logger');

/**
 * Base validator class with common validation methods
 */
class BaseValidator {
  /**
   * Validate data against Joi schema
   */
  static validate(data, schema, options = {}) {
    const defaultOptions = {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true
    };

    const validationOptions = { ...defaultOptions, ...options };
    const { error, value } = schema.validate(data, validationOptions);

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context.value
      }));

      logger.api.validationError({ body: data }, errors);
      throw new ValidationError('Validation failed', errors);
    }

    return value;
  }

  /**
   * Sanitize string input to prevent SQL injection
   */
  static sanitizeString(input) {
    if (typeof input !== 'string') {
      return input;
    }

    // Remove or escape potentially dangerous characters
    return input
      .replace(/[^\w\s\-_.@]/g, '') // Only allow alphanumeric, spaces, hyphens, underscores, dots, @
      .trim()
      .substring(0, 255); // Limit length
  }

  /**
   * Validate and sanitize round ID
   */
  static validateRoundId(roundId) {
    if (!roundId) {
      throw new ValidationError('Round ID is required');
    }

    if (typeof roundId !== 'string') {
      throw new ValidationError('Round ID must be a string');
    }

    if (!validationRules.roundId.pattern.test(roundId)) {
      throw new ValidationError('Round ID contains invalid characters');
    }

    if (roundId.length < validationRules.roundId.minLength ||
        roundId.length > validationRules.roundId.maxLength) {
      throw new ValidationError(`Round ID must be between ${validationRules.roundId.minLength} and ${validationRules.roundId.maxLength} characters`);
    }

    return roundId;
  }

  /**
   * Validate and sanitize merchant code
   */
  static validateMerchantCode(merchantCode) {
    if (!merchantCode) {
      throw new ValidationError('Merchant code is required');
    }

    if (typeof merchantCode !== 'string') {
      throw new ValidationError('Merchant code must be a string');
    }

    if (!validationRules.merchantCode.pattern.test(merchantCode)) {
      throw new ValidationError('Merchant code contains invalid characters');
    }

    if (merchantCode.length < validationRules.merchantCode.minLength ||
        merchantCode.length > validationRules.merchantCode.maxLength) {
      throw new ValidationError(`Merchant code must be between ${validationRules.merchantCode.minLength} and ${validationRules.merchantCode.maxLength} characters`);
    }

    return merchantCode;
  }

  /**
   * Validate pagination parameters
   */
  static validatePagination(page, limit) {
    const paginationSchema = Joi.object({
      page: Joi.number()
        .integer()
        .min(validationRules.pagination.page.min)
        .max(validationRules.pagination.page.max)
        .default(1),
      limit: Joi.number()
        .integer()
        .min(validationRules.pagination.limit.min)
        .max(validationRules.pagination.limit.max)
        .default(20)
    });

    return this.validate({ page, limit }, paginationSchema);
  }

  /**
   * Validate date range
   */
  static validateDateRange(startDate, endDate) {
    const dateSchema = Joi.object({
      startDate: Joi.date().iso().optional(),
      endDate: Joi.date().iso().min(Joi.ref('startDate')).optional()
    });

    return this.validate({ startDate, endDate }, dateSchema);
  }

  /**
   * Validate SQL query parameters to prevent injection
   */
  static validateSqlParams(params) {
    if (!Array.isArray(params)) {
      throw new ValidationError('SQL parameters must be an array');
    }

    const sanitizedParams = params.map(param => {
      if (param === null || param === undefined) {
        return param;
      }

      if (typeof param === 'string') {
        // Check for SQL injection patterns
        const suspiciousPatterns = [
          /('|(\\')|(;)|(--)|(\s(OR|AND)\s)|(UNION)|(SELECT)|(INSERT)|(UPDATE)|(DELETE)|(DROP)|(CREATE)|(ALTER)|(EXEC)|(EXECUTE))/i
        ];

        for (const pattern of suspiciousPatterns) {
          if (pattern.test(param)) {
            logger.security.suspicious('SQL injection attempt detected', { param });
            throw new ValidationError('Potentially malicious input detected');
          }
        }

        return this.sanitizeString(param);
      }

      return param;
    });

    return sanitizedParams;
  }
}

/**
 * Specific validators for scanner database entities
 */
class ScannerValidator extends BaseValidator {
  /**
   * Game log validation schema
   */
  static gameLogSchema = Joi.object({
    round_id: Joi.string().required().pattern(validationRules.roundId.pattern),
    shoe_id: Joi.string().required().pattern(validationRules.shoeId.pattern),
    merchant_code: Joi.string().required().pattern(validationRules.merchantCode.pattern),
    hall: Joi.string().required().max(50),
    table_no: Joi.string().required().max(20),
    state_sequence: Joi.string().optional().max(100),
    start_time: Joi.date().optional(),
    end_time: Joi.date().optional(),
    duration: Joi.number().integer().min(0).optional(),
    push_domain: Joi.string().optional().max(255),
    has_error: Joi.boolean().optional()
  });

  /**
   * Game result validation schema
   */
  static gameResultSchema = Joi.object({
    round_id: Joi.string().required().pattern(validationRules.roundId.pattern),
    result: Joi.string().valid('Banker Win', 'Player Win', 'Tie').required(),
    banker_cards: Joi.array().optional(),
    player_cards: Joi.array().optional(),
    banker_points: Joi.number().integer().min(0).max(9).optional(),
    player_points: Joi.number().integer().min(0).max(9).optional()
  });

  /**
   * Game state history validation schema
   */
  static gameStateHistorySchema = Joi.object({
    round_id: Joi.string().required().pattern(validationRules.roundId.pattern),
    sequence_no: Joi.number().integer().min(1).required(),
    status: Joi.string().required().max(10),
    status_message: Joi.string().optional().max(255),
    card_info: Joi.object().optional(),
    push_attempted: Joi.boolean().optional(),
    push_success: Joi.boolean().optional(),
    push_latency: Joi.number().integer().min(0).optional()
  });

  /**
   * API monitor validation schema
   */
  static apiMonitorSchema = Joi.object({
    round_id: Joi.string().required().pattern(validationRules.roundId.pattern),
    api_type: Joi.string().required().max(50),
    url: Joi.string().uri().required(),
    response_status: Joi.number().integer().min(100).max(599).required(),
    latency: Joi.number().integer().min(0).required(),
    is_success: Joi.boolean().required(),
    error_type: Joi.string().optional().max(100)
  });

  /**
   * Card shoe validation schema
   */
  static cardShoeSchema = Joi.object({
    shoe_id: Joi.string().required().pattern(validationRules.shoeId.pattern),
    merchant_code: Joi.string().required().pattern(validationRules.merchantCode.pattern),
    total_rounds: Joi.number().integer().min(0).optional(),
    banker_wins: Joi.number().integer().min(0).optional(),
    player_wins: Joi.number().integer().min(0).optional(),
    ties: Joi.number().integer().min(0).optional(),
    avg_latency: Joi.number().min(0).optional()
  });

  /**
   * Query filters validation schema
   */
  static queryFiltersSchema = Joi.object({
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional(),
    result: Joi.string().valid('Banker Win', 'Player Win', 'Tie').optional(),
    merchantCode: Joi.string().pattern(validationRules.merchantCode.pattern).optional(),
    hall: Joi.string().max(50).optional(),
    tableNo: Joi.string().max(20).optional(),
    hasError: Joi.boolean().optional(),
    page: Joi.number().integer().min(1).max(10000).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20)
  });

  /**
   * Validate game log data
   */
  static validateGameLog(data) {
    return this.validate(data, this.gameLogSchema);
  }

  /**
   * Validate game result data
   */
  static validateGameResult(data) {
    return this.validate(data, this.gameResultSchema);
  }

  /**
   * Validate game state history data
   */
  static validateGameStateHistory(data) {
    return this.validate(data, this.gameStateHistorySchema);
  }

  /**
   * Validate API monitor data
   */
  static validateApiMonitor(data) {
    return this.validate(data, this.apiMonitorSchema);
  }

  /**
   * Validate card shoe data
   */
  static validateCardShoe(data) {
    return this.validate(data, this.cardShoeSchema);
  }

  /**
   * Validate query filters
   */
  static validateQueryFilters(data) {
    return this.validate(data, this.queryFiltersSchema);
  }
}

/**
 * Custom validation error class
 */
class ValidationError extends Error {
  constructor(message, details = null) {
    super(message);
    this.name = 'ValidationError';
    this.details = details;
    this.statusCode = 400;
  }
}

/**
 * Middleware for Express.js request validation
 */
const createValidationMiddleware = (schema, source = 'body') => {
  return (req, res, next) => {
    try {
      const data = req[source];
      const validated = BaseValidator.validate(data, schema);
      req[source] = validated;
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * SQL injection detection utility
 */
class SqlInjectionDetector {
  static suspiciousPatterns = [
    /(\b(UNION|SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE)\b)/i,
    /(\b(OR|AND)\s+\d+\s*=\s*\d+)/i,
    /('|"|;|--|\/\*|\*\/)/,
    /(\b(TRUE|FALSE)\b|\d+\s*=\s*\d+)/i,
    /(\bSLEEP\s*\(|\bBENCHMARK\s*\()/i,
    /(\b(LOAD_FILE|INTO\s+OUTFILE|INTO\s+DUMPFILE)\b)/i
  ];

  /**
   * Check if input contains SQL injection patterns
   */
  static detect(input) {
    if (typeof input !== 'string') {
      return false;
    }

    for (const pattern of this.suspiciousPatterns) {
      if (pattern.test(input)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Sanitize potentially dangerous SQL input
   */
  static sanitize(input) {
    if (typeof input !== 'string') {
      return input;
    }

    if (this.detect(input)) {
      logger.warn('SQL injection pattern detected', {
        category: 'security',
        subcategory: 'suspicious',
        input
      });
      throw new ValidationError('Potentially malicious input detected');
    }

    return input;
  }
}

module.exports = {
  BaseValidator,
  ScannerValidator,
  ValidationError,
  SqlInjectionDetector,
  createValidationMiddleware
};