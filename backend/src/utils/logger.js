/**
 * Comprehensive Logging Utility for Database Operations
 * Supports multiple log levels, file rotation, and structured logging
 */

const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const path = require('path');

// Ensure logs directory exists
const fs = require('fs');
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * Custom log format for structured logging
 */
const customFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss.SSS'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf((info) => {
    const { timestamp, level, message, ...meta } = info;

    let logEntry = `${timestamp} [${level.toUpperCase()}]`;

    // Add service context
    if (meta.service) {
      logEntry += ` [${meta.service}]`;
    }

    logEntry += `: ${message}`;

    // Add metadata if present
    if (Object.keys(meta).length > 0) {
      const metaStr = JSON.stringify(meta, null, 2);
      logEntry += `\n${metaStr}`;
    }

    return logEntry;
  })
);

/**
 * Console format for development
 */
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'HH:mm:ss'
  }),
  winston.format.printf((info) => {
    const { timestamp, level, message, ...meta } = info;
    let logEntry = `${timestamp} ${level}: ${message}`;

    if (Object.keys(meta).length > 0) {
      logEntry += ` ${JSON.stringify(meta)}`;
    }

    return logEntry;
  })
);

/**
 * Configure log transports
 */
const transports = [
  // Console transport for development
  new winston.transports.Console({
    level: process.env.NODE_ENV === 'production' ? 'warn' : 'debug',
    format: consoleFormat,
    handleExceptions: true,
    handleRejections: true
  }),

  // General application logs with rotation
  new DailyRotateFile({
    filename: path.join(logsDir, 'application-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    level: 'info',
    format: customFormat,
    maxSize: process.env.LOG_MAX_SIZE || '20m',
    maxFiles: process.env.LOG_MAX_FILES || '14d',
    handleExceptions: true,
    handleRejections: true
  }),

  // Error logs separate file
  new DailyRotateFile({
    filename: path.join(logsDir, 'error-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    level: 'error',
    format: customFormat,
    maxSize: process.env.LOG_MAX_SIZE || '20m',
    maxFiles: process.env.LOG_MAX_FILES || '14d'
  }),

  // Database specific logs
  new DailyRotateFile({
    filename: path.join(logsDir, 'database-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    level: 'debug',
    format: customFormat,
    maxSize: process.env.LOG_MAX_SIZE || '20m',
    maxFiles: process.env.LOG_MAX_FILES || '7d'
  })
];

/**
 * Create winston logger instance
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: customFormat,
  transports,
  exitOnError: false,

  // Default metadata
  defaultMeta: {
    service: 'poker-signal-display-backend'
  }
});

/**
 * Database-specific logging methods
 */
class DatabaseLogger {
  /**
   * Log database connection events
   */
  static connection(action, metadata = {}) {
    logger.info(`Database connection ${action}`, {
      category: 'database',
      subcategory: 'connection',
      action,
      ...metadata
    });
  }

  /**
   * Log database query execution
   */
  static query(sql, params, duration, metadata = {}) {
    logger.debug('Database query executed', {
      category: 'database',
      subcategory: 'query',
      sql: sql.substring(0, 200) + (sql.length > 200 ? '...' : ''),
      paramCount: params ? params.length : 0,
      duration,
      ...metadata
    });
  }

  /**
   * Log database query errors
   */
  static queryError(sql, params, error, duration) {
    logger.error('Database query failed', {
      category: 'database',
      subcategory: 'query_error',
      sql: sql.substring(0, 200) + (sql.length > 200 ? '...' : ''),
      paramCount: params ? params.length : 0,
      error: error.message,
      code: error.code,
      sqlState: error.sqlState,
      duration
    });
  }

  /**
   * Log database transaction events
   */
  static transaction(action, metadata = {}) {
    logger.info(`Database transaction ${action}`, {
      category: 'database',
      subcategory: 'transaction',
      action,
      ...metadata
    });
  }

  /**
   * Log database pool events
   */
  static pool(action, stats = {}) {
    logger.debug(`Database pool ${action}`, {
      category: 'database',
      subcategory: 'pool',
      action,
      poolStats: stats
    });
  }

  /**
   * Log database health check results
   */
  static health(status, details = {}) {
    const logLevel = status === 'healthy' ? 'info' : 'warn';
    logger.log(logLevel, `Database health check: ${status}`, {
      category: 'database',
      subcategory: 'health',
      status,
      ...details
    });
  }
}

/**
 * API-specific logging methods
 */
class APILogger {
  /**
   * Log API request start
   */
  static requestStart(req, metadata = {}) {
    logger.info('API request started', {
      category: 'api',
      subcategory: 'request',
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      requestId: req.requestId,
      ...metadata
    });
  }

  /**
   * Log API request completion
   */
  static requestEnd(req, res, duration, metadata = {}) {
    logger.info('API request completed', {
      category: 'api',
      subcategory: 'response',
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration,
      requestId: req.requestId,
      ...metadata
    });
  }

  /**
   * Log API errors
   */
  static error(req, error, metadata = {}) {
    logger.error('API error occurred', {
      category: 'api',
      subcategory: 'error',
      method: req.method,
      url: req.originalUrl,
      error: error.message,
      stack: error.stack,
      requestId: req.requestId,
      ...metadata
    });
  }

  /**
   * Log validation errors
   */
  static validationError(req, errors, metadata = {}) {
    logger.warn('API validation error', {
      category: 'api',
      subcategory: 'validation',
      method: req.method,
      url: req.originalUrl,
      errors,
      requestId: req.requestId,
      ...metadata
    });
  }
}

/**
 * Performance monitoring logger
 */
class PerformanceLogger {
  /**
   * Log performance metrics
   */
  static metric(name, value, unit = 'ms', metadata = {}) {
    logger.info('Performance metric recorded', {
      category: 'performance',
      metric: name,
      value,
      unit,
      ...metadata
    });
  }

  /**
   * Log slow operations
   */
  static slowOperation(operation, duration, threshold = 1000, metadata = {}) {
    if (duration > threshold) {
      logger.warn('Slow operation detected', {
        category: 'performance',
        subcategory: 'slow_operation',
        operation,
        duration,
        threshold,
        ...metadata
      });
    }
  }
}

/**
 * Security logging methods
 */
class SecurityLogger {
  /**
   * Log security events
   */
  static event(event, severity = 'info', metadata = {}) {
    logger.log(severity, `Security event: ${event}`, {
      category: 'security',
      event,
      severity,
      ...metadata
    });
  }

  /**
   * Log suspicious activity
   */
  static suspicious(activity, req, metadata = {}) {
    logger.warn(`Suspicious activity: ${activity}`, {
      category: 'security',
      subcategory: 'suspicious',
      activity,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      url: req.originalUrl,
      ...metadata
    });
  }
}

// Export logger and specialized loggers
module.exports = {
  // Main winston logger methods
  info: logger.info.bind(logger),
  warn: logger.warn.bind(logger),
  error: logger.error.bind(logger),
  debug: logger.debug.bind(logger),
  log: logger.log.bind(logger),

  // Specialized loggers
  db: DatabaseLogger,
  api: APILogger,
  performance: PerformanceLogger,
  security: SecurityLogger,

  // Utility methods
  child: (metadata) => logger.child(metadata),

  /**
   * Create a timer for measuring execution time
   */
  timer: (name) => {
    const start = Date.now();
    return {
      end: (metadata = {}) => {
        const duration = Date.now() - start;
        PerformanceLogger.metric(name, duration, 'ms', metadata);
        return duration;
      }
    };
  }
};