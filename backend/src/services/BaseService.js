/**
 * Base Service Class
 * Provides common business logic patterns and error handling for all services
 * Acts as the service layer between controllers and DAOs
 */

const { getDAOFactory } = require('../dao');

class BaseService {
  constructor() {
    this.daoFactory = null;
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes default cache
  }

  /**
   * Initialize service with DAO factory
   * @returns {Promise<void>}
   */
  async initialize() {
    if (!this.daoFactory) {
      this.daoFactory = await getDAOFactory();
    }
  }

  /**
   * Get DAO instance by type
   * @param {String} daoType - DAO type name
   * @returns {Object} DAO instance
   */
  getDAO(daoType) {
    if (!this.daoFactory) {
      throw new Error('Service not initialized. Call initialize() first.');
    }
    return this.daoFactory.getDAO(daoType);
  }

  /**
   * Execute with automatic error handling and logging
   * @param {Function} operation - Operation to execute
   * @param {String} operationName - Operation name for logging
   * @param {Object} context - Additional context for logging
   * @returns {*} Operation result
   */
  async executeOperation(operation, operationName, context = {}) {
    const startTime = Date.now();

    try {
      await this.initialize();
      const result = await operation();

      const duration = Date.now() - startTime;
      this.logOperation(operationName, 'success', duration, context);

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logOperation(operationName, 'error', duration, { ...context, error: error.message });

      // Re-throw with enhanced error information
      throw new Error(`${operationName} failed: ${error.message}`);
    }
  }

  /**
   * Log operation for monitoring and debugging
   * @param {String} operation - Operation name
   * @param {String} status - success/error
   * @param {Number} duration - Duration in ms
   * @param {Object} context - Additional context
   */
  logOperation(operation, status, duration, context = {}) {
    const logData = {
      timestamp: new Date().toISOString(),
      service: this.constructor.name,
      operation,
      status,
      duration_ms: duration,
      ...context
    };

    if (status === 'error') {
      console.error('Service Operation Error:', logData);
    } else if (duration > 1000) {
      console.warn('Service Operation Slow:', logData);
    } else {
      console.log('Service Operation:', logData);
    }
  }

  /**
   * Get cached result or execute operation
   * @param {String} key - Cache key
   * @param {Function} operation - Operation to execute if cache miss
   * @param {Number} ttl - Time to live in ms (optional)
   * @returns {*} Cached or fresh result
   */
  async getCached(key, operation, ttl = this.cacheTimeout) {
    const cached = this.cache.get(key);

    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data;
    }

    const result = await operation();

    this.cache.set(key, {
      data: result,
      timestamp: Date.now()
    });

    return result;
  }

  /**
   * Clear cache by key or pattern
   * @param {String|RegExp} keyPattern - Key or pattern to clear
   */
  clearCache(keyPattern = null) {
    if (!keyPattern) {
      this.cache.clear();
      return;
    }

    if (typeof keyPattern === 'string') {
      this.cache.delete(keyPattern);
      return;
    }

    // Pattern matching for RegExp
    for (const key of this.cache.keys()) {
      if (keyPattern.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Validate required parameters
   * @param {Object} params - Parameters to validate
   * @param {Array} required - Required parameter names
   * @throws {Error} If validation fails
   */
  validateRequired(params, required) {
    const missing = required.filter(param => params[param] === undefined || params[param] === null);

    if (missing.length > 0) {
      throw new Error(`Missing required parameters: ${missing.join(', ')}`);
    }
  }

  /**
   * Validate date range parameters
   * @param {Object} dateRange - Date range object
   * @returns {Object} Validated and normalized date range
   */
  validateDateRange(dateRange) {
    const { startDate, endDate } = dateRange;

    if (!startDate || !endDate) {
      throw new Error('Both startDate and endDate are required');
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new Error('Invalid date format. Use ISO string format.');
    }

    if (start >= end) {
      throw new Error('startDate must be before endDate');
    }

    // Limit to reasonable range (max 1 year)
    const maxRange = 365 * 24 * 60 * 60 * 1000; // 1 year in ms
    if (end - start > maxRange) {
      throw new Error('Date range cannot exceed 1 year');
    }

    return {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      start,
      end
    };
  }

  /**
   * Validate pagination parameters
   * @param {Object} pagination - Pagination object
   * @returns {Object} Validated pagination parameters
   */
  validatePagination(pagination) {
    const {
      page = 1,
      limit = 20,
      orderBy = 'created_at',
      orderDirection = 'DESC'
    } = pagination;

    const validatedPage = Math.max(1, parseInt(page) || 1);
    const validatedLimit = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const validatedOrderDirection = ['ASC', 'DESC'].includes(orderDirection?.toUpperCase())
      ? orderDirection.toUpperCase()
      : 'DESC';

    return {
      page: validatedPage,
      limit: validatedLimit,
      orderBy,
      orderDirection: validatedOrderDirection,
      offset: (validatedPage - 1) * validatedLimit
    };
  }

  /**
   * Format response with consistent structure
   * @param {*} data - Response data
   * @param {Object} meta - Metadata (optional)
   * @returns {Object} Formatted response
   */
  formatResponse(data, meta = {}) {
    return {
      success: true,
      data,
      meta: {
        timestamp: new Date().toISOString(),
        service: this.constructor.name,
        ...meta
      }
    };
  }

  /**
   * Format error response
   * @param {String} message - Error message
   * @param {String} code - Error code (optional)
   * @param {Object} details - Error details (optional)
   * @returns {Object} Formatted error response
   */
  formatError(message, code = 'INTERNAL_ERROR', details = {}) {
    return {
      success: false,
      error: {
        message,
        code,
        details,
        timestamp: new Date().toISOString(),
        service: this.constructor.name
      }
    };
  }

  /**
   * Execute multiple operations in parallel with error handling
   * @param {Array} operations - Array of {name, operation} objects
   * @returns {Object} Results with success/error status for each operation
   */
  async executeParallel(operations) {
    const results = {};

    const promises = operations.map(async ({ name, operation }) => {
      try {
        const result = await this.executeOperation(operation, name);
        results[name] = { success: true, data: result };
      } catch (error) {
        results[name] = { success: false, error: error.message };
      }
    });

    await Promise.all(promises);
    return results;
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.clearCache();
    this.daoFactory = null;
  }
}

module.exports = BaseService;