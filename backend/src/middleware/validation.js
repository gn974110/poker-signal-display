/**
 * Validation Middleware
 * Request validation and error handling for API endpoints
 */

const Joi = require('joi');
const logger = require('../utils/logger');

/**
 * Schema definitions for API validation
 */
const schemas = {
  // Round ID parameter validation
  roundId: Joi.string()
    .pattern(/^[A-Za-z0-9_-]+$/)
    .min(1)
    .max(50)
    .required()
    .messages({
      'string.pattern.base': '局號格式無效',
      'string.empty': '局號不能為空',
      'string.min': '局號長度過短',
      'string.max': '局號長度過長',
      'any.required': '局號為必填項目'
    }),

  // Games list query parameters
  gamesListQuery: Joi.object({
    page: Joi.number().integer().min(1).default(1).messages({
      'number.base': '頁碼必須為數字',
      'number.integer': '頁碼必須為整數',
      'number.min': '頁碼必須大於0'
    }),
    limit: Joi.number().integer().min(1).max(100).default(20).messages({
      'number.base': '每頁數量必須為數字',
      'number.integer': '每頁數量必須為整數',
      'number.min': '每頁數量必須大於0',
      'number.max': '每頁數量不能超過100'
    }),
    startDate: Joi.date().iso().messages({
      'date.base': '開始日期格式無效',
      'date.format': '開始日期必須為ISO格式'
    }),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).messages({
      'date.base': '結束日期格式無效',
      'date.format': '結束日期必須為ISO格式',
      'date.min': '結束日期不能早於開始日期'
    }),
    result: Joi.string().valid('Banker Win', 'Player Win', 'Tie').messages({
      'any.only': '結果類型必須為 Banker Win, Player Win 或 Tie'
    }),
    merchantCode: Joi.string().pattern(/^[A-Za-z0-9_-]+$/).max(20).messages({
      'string.pattern.base': '商戶代碼格式無效',
      'string.max': '商戶代碼長度不能超過20'
    }),
    hall: Joi.string().max(50).messages({
      'string.max': '廳別名稱長度不能超過50'
    }),
    tableNo: Joi.string().max(20).messages({
      'string.max': '桌號長度不能超過20'
    }),
    hasError: Joi.string().valid('true', 'false').messages({
      'any.only': '錯誤標識必須為 true 或 false'
    })
  }),

  // Stats query parameters
  statsQuery: Joi.object({
    period: Joi.string().valid('today', 'week', 'month').default('today').messages({
      'any.only': '統計週期必須為 today, week 或 month'
    }),
    merchantCode: Joi.string().pattern(/^[A-Za-z0-9_-]+$/).max(20).messages({
      'string.pattern.base': '商戶代碼格式無效',
      'string.max': '商戶代碼長度不能超過20'
    })
  })
};

/**
 * Generic validation middleware factory
 */
function createValidator(schema, target = 'query') {
  return (req, res, next) => {
    try {
      const dataToValidate = req[target];
      const { error, value } = schema.validate(dataToValidate, {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        const errorMessages = error.details.map(detail => detail.message);
        logger.warn('Validation failed:', { errors: errorMessages, data: dataToValidate });

        return res.status(400).json({
          success: false,
          error: {
            type: 'VALIDATION_ERROR',
            message: '請求參數驗證失敗',
            details: errorMessages
          }
        });
      }

      // Replace the validated and sanitized data
      req[target] = value;
      next();
    } catch (validationError) {
      logger.error('Validation middleware error:', validationError);
      return res.status(500).json({
        success: false,
        error: {
          type: 'INTERNAL_ERROR',
          message: '服務器內部錯誤'
        }
      });
    }
  };
}

/**
 * Specific validation middleware for different endpoints
 */
const validators = {
  /**
   * Validate round ID parameter
   */
  validateRoundId: createValidator(schemas.roundId, 'params'),

  /**
   * Validate games list query parameters
   */
  validateGamesListQuery: createValidator(schemas.gamesListQuery, 'query'),

  /**
   * Validate stats query parameters
   */
  validateStatsQuery: createValidator(schemas.statsQuery, 'query'),

  /**
   * Validate round ID in params and extract it
   */
  validateRoundIdParam: (req, res, next) => {
    const roundIdSchema = Joi.object({
      roundId: schemas.roundId
    });

    const { error, value } = roundIdSchema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessages = error.details.map(detail => detail.message);
      logger.warn('Round ID validation failed:', { errors: errorMessages, params: req.params });

      return res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: '局號參數驗證失敗',
          details: errorMessages
        }
      });
    }

    req.params = value;
    next();
  }
};

/**
 * Error response formatter
 */
function formatErrorResponse(error, req) {
  const errorId = Math.random().toString(36).substr(2, 9);

  logger.error('API Error:', {
    errorId,
    error: error.message,
    stack: error.stack,
    request: {
      method: req.method,
      url: req.url,
      params: req.params,
      query: req.query,
      ip: req.ip
    }
  });

  // Don't expose internal error details in production
  const isDevelopment = process.env.NODE_ENV === 'development';

  if (error.name === 'ValidationError') {
    return {
      success: false,
      error: {
        type: 'VALIDATION_ERROR',
        message: '請求參數驗證失敗',
        details: isDevelopment ? error.message : '參數格式錯誤'
      }
    };
  }

  if (error.message.includes('not found') || error.message.includes('No data found')) {
    return {
      success: false,
      error: {
        type: 'NOT_FOUND',
        message: '找不到指定的遊戲資料'
      }
    };
  }

  if (error.message.includes('connection') || error.message.includes('database')) {
    return {
      success: false,
      error: {
        type: 'DATABASE_ERROR',
        message: '資料庫連接異常，請稍後重試',
        errorId: isDevelopment ? errorId : undefined
      }
    };
  }

  // Generic error response
  return {
    success: false,
    error: {
      type: 'INTERNAL_ERROR',
      message: '服務器內部錯誤',
      errorId: isDevelopment ? errorId : undefined,
      details: isDevelopment ? error.message : undefined
    }
  };
}

/**
 * Global error handler middleware
 */
function errorHandler(error, req, res, next) {
  const errorResponse = formatErrorResponse(error, req);
  const statusCode = getStatusCode(errorResponse.error.type);

  res.status(statusCode).json(errorResponse);
}

/**
 * Get appropriate HTTP status code for error type
 */
function getStatusCode(errorType) {
  switch (errorType) {
    case 'VALIDATION_ERROR':
      return 400;
    case 'NOT_FOUND':
      return 404;
    case 'DATABASE_ERROR':
      return 503;
    case 'INTERNAL_ERROR':
    default:
      return 500;
  }
}

/**
 * Success response formatter
 */
function formatSuccessResponse(data, message = null) {
  return {
    success: true,
    data,
    message
  };
}

module.exports = {
  validators,
  errorHandler,
  formatErrorResponse,
  formatSuccessResponse,
  schemas
};