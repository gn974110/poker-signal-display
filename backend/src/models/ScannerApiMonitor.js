/**
 * ScannerApiMonitor Model
 * Represents API monitoring table for scanner database
 */

const BaseModel = require('./BaseModel');
const Joi = require('joi');

class ScannerApiMonitor extends BaseModel {
  constructor() {
    super('scanner_api_monitor', ScannerApiMonitor.getSchema());
  }

  /**
   * Get Joi validation schema
   * @returns {Object} Joi schema
   */
  static getSchema() {
    return Joi.object({
      id: Joi.number().integer().positive().optional(),
      round_id: Joi.string().max(255).required(),
      api_type: Joi.string().valid('game_start', 'card_dealt', 'game_result', 'push_notification', 'state_update', 'error_report', 'health_check').required(),
      url: Joi.string().uri().max(500).required(),
      method: Joi.string().valid('GET', 'POST', 'PUT', 'PATCH', 'DELETE').default('POST'),
      request_headers: Joi.object().allow(null),
      request_body: Joi.object().allow(null),
      response_status: Joi.number().integer().min(100).max(599).required(),
      response_headers: Joi.object().allow(null),
      response_body: Joi.object().allow(null),
      latency: Joi.number().integer().min(0).required().description('Latency in milliseconds'),
      is_success: Joi.boolean().required(),
      error_type: Joi.string().valid('timeout', 'connection', 'server_error', 'client_error', 'network', 'unknown').allow(null),
      error_message: Joi.string().max(1000).allow(null),
      retry_count: Joi.number().integer().min(0).default(0),
      retry_after: Joi.number().integer().min(0).allow(null).description('Retry after seconds'),
      request_size: Joi.number().integer().min(0).allow(null).description('Request size in bytes'),
      response_size: Joi.number().integer().min(0).allow(null).description('Response size in bytes'),
      user_agent: Joi.string().max(255).allow(null),
      source_ip: Joi.string().ip().allow(null),
      trace_id: Joi.string().max(100).allow(null),
      created_at: Joi.date().default(() => new Date())
    });
  }

  /**
   * Get available API types
   * @returns {Object} API types and descriptions
   */
  static getApiTypes() {
    return {
      'game_start': 'Game start notification',
      'card_dealt': 'Card dealt notification',
      'game_result': 'Game result notification',
      'push_notification': 'Push notification to clients',
      'state_update': 'Game state update',
      'error_report': 'Error reporting',
      'health_check': 'System health check'
    };
  }

  /**
   * Get error types and descriptions
   * @returns {Object} Error types and descriptions
   */
  static getErrorTypes() {
    return {
      'timeout': 'Request timeout',
      'connection': 'Connection failed',
      'server_error': 'Server error (5xx)',
      'client_error': 'Client error (4xx)',
      'network': 'Network error',
      'unknown': 'Unknown error'
    };
  }

  /**
   * Override JSON fields check
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if JSON field
   */
  _isJsonField(fieldName) {
    const jsonFields = ['request_headers', 'request_body', 'response_headers', 'response_body'];
    return jsonFields.includes(fieldName);
  }

  /**
   * Override datetime fields check
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if datetime field
   */
  _isDateTimeField(fieldName) {
    const dateTimeFields = ['created_at'];
    return dateTimeFields.includes(fieldName);
  }

  /**
   * Get API monitor data for a specific round
   * @param {String} roundId - Round ID
   * @param {Object} options - Query options
   * @returns {Array} API monitor entries for the round
   */
  async getApiMonitorData(roundId, options = {}) {
    const { api_type, include_bodies = false, order_by = 'created_at' } = options;

    let query = `
      SELECT
        id,
        round_id,
        api_type,
        url,
        method,
        ${include_bodies ? 'request_body, response_body,' : ''}
        response_status,
        latency,
        is_success,
        error_type,
        error_message,
        retry_count,
        created_at
      FROM scanner_api_monitor
      WHERE round_id = ?
    `;

    const params = [roundId];

    if (api_type) {
      query += ' AND api_type = ?';
      params.push(api_type);
    }

    query += ` ORDER BY ${order_by} ASC`;

    return await this.executeRaw(query, params);
  }

  /**
   * Get API performance statistics
   * @param {Object} filters - Filter conditions
   * @returns {Object} Performance statistics
   */
  async getApiPerformanceStats(filters = {}) {
    const {
      start_date,
      end_date,
      api_type,
      url_pattern,
      min_latency,
      max_latency
    } = filters;

    let whereConditions = [];
    let params = [];

    if (start_date) {
      whereConditions.push('created_at >= ?');
      params.push(start_date);
    }

    if (end_date) {
      whereConditions.push('created_at <= ?');
      params.push(end_date);
    }

    if (api_type) {
      whereConditions.push('api_type = ?');
      params.push(api_type);
    }

    if (url_pattern) {
      whereConditions.push('url LIKE ?');
      params.push(`%${url_pattern}%`);
    }

    if (min_latency) {
      whereConditions.push('latency >= ?');
      params.push(min_latency);
    }

    if (max_latency) {
      whereConditions.push('latency <= ?');
      params.push(max_latency);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT
        COUNT(*) as total_requests,
        COUNT(CASE WHEN is_success = true THEN 1 END) as successful_requests,
        COUNT(CASE WHEN is_success = false THEN 1 END) as failed_requests,
        AVG(latency) as avg_latency,
        MIN(latency) as min_latency,
        MAX(latency) as max_latency,
        PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY latency) as median_latency,
        PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY latency) as p95_latency,
        PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY latency) as p99_latency,
        COUNT(CASE WHEN response_status >= 200 AND response_status < 300 THEN 1 END) as status_2xx,
        COUNT(CASE WHEN response_status >= 300 AND response_status < 400 THEN 1 END) as status_3xx,
        COUNT(CASE WHEN response_status >= 400 AND response_status < 500 THEN 1 END) as status_4xx,
        COUNT(CASE WHEN response_status >= 500 THEN 1 END) as status_5xx,
        AVG(request_size) as avg_request_size,
        AVG(response_size) as avg_response_size,
        SUM(retry_count) as total_retries
      FROM scanner_api_monitor
      ${whereClause}
    `;

    const result = await this.executeRaw(query, params);
    const stats = result[0];

    // Calculate rates
    const totalRequests = stats.total_requests;
    return {
      ...stats,
      success_rate: totalRequests > 0 ? (stats.successful_requests / totalRequests * 100).toFixed(2) : 0,
      error_rate: totalRequests > 0 ? (stats.failed_requests / totalRequests * 100).toFixed(2) : 0,
      retry_rate: totalRequests > 0 ? (stats.total_retries / totalRequests * 100).toFixed(2) : 0
    };
  }

  /**
   * Get API performance by type
   * @param {Object} filters - Filter conditions
   * @returns {Array} Performance stats grouped by API type
   */
  async getPerformanceByApiType(filters = {}) {
    const { start_date, end_date } = filters;

    let whereConditions = [];
    let params = [];

    if (start_date) {
      whereConditions.push('created_at >= ?');
      params.push(start_date);
    }

    if (end_date) {
      whereConditions.push('created_at <= ?');
      params.push(end_date);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT
        api_type,
        COUNT(*) as total_requests,
        COUNT(CASE WHEN is_success = true THEN 1 END) as successful_requests,
        AVG(latency) as avg_latency,
        MIN(latency) as min_latency,
        MAX(latency) as max_latency,
        COUNT(CASE WHEN response_status >= 400 THEN 1 END) as error_count,
        SUM(retry_count) as total_retries
      FROM scanner_api_monitor
      ${whereClause}
      GROUP BY api_type
      ORDER BY total_requests DESC
    `;

    const result = await this.executeRaw(query, params);

    // Add descriptions and calculate rates
    const apiTypes = ScannerApiMonitor.getApiTypes();
    return result.map(row => ({
      ...row,
      api_description: apiTypes[row.api_type] || 'Unknown API type',
      success_rate: row.total_requests > 0 ? (row.successful_requests / row.total_requests * 100).toFixed(2) : 0,
      error_rate: row.total_requests > 0 ? (row.error_count / row.total_requests * 100).toFixed(2) : 0
    }));
  }

  /**
   * Get error analysis
   * @param {Object} filters - Filter conditions
   * @returns {Array} Error analysis data
   */
  async getErrorAnalysis(filters = {}) {
    const { start_date, end_date, api_type } = filters;

    let whereConditions = ['is_success = false'];
    let params = [];

    if (start_date) {
      whereConditions.push('created_at >= ?');
      params.push(start_date);
    }

    if (end_date) {
      whereConditions.push('created_at <= ?');
      params.push(end_date);
    }

    if (api_type) {
      whereConditions.push('api_type = ?');
      params.push(api_type);
    }

    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    const query = `
      SELECT
        error_type,
        response_status,
        COUNT(*) as error_count,
        COUNT(DISTINCT round_id) as affected_rounds,
        AVG(latency) as avg_latency,
        COUNT(DISTINCT url) as affected_endpoints,
        MIN(created_at) as first_occurrence,
        MAX(created_at) as last_occurrence
      FROM scanner_api_monitor
      ${whereClause}
      GROUP BY error_type, response_status
      ORDER BY error_count DESC
    `;

    const result = await this.executeRaw(query, params);

    // Add error type descriptions
    const errorTypes = ScannerApiMonitor.getErrorTypes();
    return result.map(row => ({
      ...row,
      error_description: errorTypes[row.error_type] || 'Unknown error type'
    }));
  }

  /**
   * Get slow API calls
   * @param {Object} options - Query options
   * @returns {Array} Slow API calls
   */
  async getSlowApiCalls(options = {}) {
    const {
      min_latency = 5000, // 5 seconds
      limit = 50,
      include_bodies = false
    } = options;

    const query = `
      SELECT
        round_id,
        api_type,
        url,
        method,
        response_status,
        latency,
        ${include_bodies ? 'request_body, response_body,' : ''}
        error_message,
        retry_count,
        created_at
      FROM scanner_api_monitor
      WHERE latency >= ?
      ORDER BY latency DESC
      LIMIT ?
    `;

    return await this.executeRaw(query, [min_latency, limit]);
  }

  /**
   * Get API health status
   * @param {Number} timeWindowMinutes - Time window to check
   * @returns {Object} Health status
   */
  async getApiHealthStatus(timeWindowMinutes = 15) {
    const query = `
      SELECT
        api_type,
        COUNT(*) as total_calls,
        COUNT(CASE WHEN is_success = true THEN 1 END) as successful_calls,
        AVG(latency) as avg_latency,
        MAX(latency) as max_latency,
        COUNT(CASE WHEN latency > 5000 THEN 1 END) as slow_calls,
        COUNT(CASE WHEN retry_count > 0 THEN 1 END) as calls_with_retries
      FROM scanner_api_monitor
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? MINUTE)
      GROUP BY api_type
    `;

    const result = await this.executeRaw(query, [timeWindowMinutes]);

    return result.map(row => {
      const successRate = row.total_calls > 0 ? (row.successful_calls / row.total_calls * 100) : 0;
      const slowCallRate = row.total_calls > 0 ? (row.slow_calls / row.total_calls * 100) : 0;

      // Determine health status
      let healthStatus = 'healthy';
      if (successRate < 95 || slowCallRate > 20) {
        healthStatus = 'degraded';
      }
      if (successRate < 90 || slowCallRate > 50) {
        healthStatus = 'unhealthy';
      }

      return {
        ...row,
        success_rate: successRate.toFixed(2),
        slow_call_rate: slowCallRate.toFixed(2),
        health_status: healthStatus
      };
    });
  }

  /**
   * Log API call with automatic error classification
   * @param {Object} data - API call data
   * @returns {Object} Created monitor entry
   */
  async logApiCall(data) {
    // Auto-classify error type based on response status
    if (!data.is_success && !data.error_type) {
      const status = data.response_status;
      if (status >= 500) {
        data.error_type = 'server_error';
      } else if (status >= 400) {
        data.error_type = 'client_error';
      } else if (data.latency > 30000) {
        data.error_type = 'timeout';
      } else {
        data.error_type = 'unknown';
      }
    }

    // Calculate request/response sizes if bodies are provided
    if (data.request_body && !data.request_size) {
      data.request_size = JSON.stringify(data.request_body).length;
    }

    if (data.response_body && !data.response_size) {
      data.response_size = JSON.stringify(data.response_body).length;
    }

    return await this.create(data);
  }

  /**
   * Get API call timeline for a round
   * @param {String} roundId - Round ID
   * @returns {Array} Timeline of API calls
   */
  async getApiCallTimeline(roundId) {
    const query = `
      SELECT
        api_type,
        url,
        method,
        response_status,
        latency,
        is_success,
        error_type,
        created_at
      FROM scanner_api_monitor
      WHERE round_id = ?
      ORDER BY created_at ASC
    `;

    const result = await this.executeRaw(query, [roundId]);

    // Calculate time differences between calls
    return result.map((call, index) => {
      if (index > 0) {
        const prevTime = new Date(result[index - 1].created_at);
        const currentTime = new Date(call.created_at);
        call.time_since_prev = currentTime - prevTime;
      }
      return call;
    });
  }
}

module.exports = ScannerApiMonitor;