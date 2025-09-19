/**
 * ScannerApiMonitorDAO
 * Data Access Object for scanner_api_monitor table operations
 * Handles API interaction monitoring and performance tracking
 */

const BaseDAO = require('./BaseDAO');
const ScannerApiMonitor = require('../models/ScannerApiMonitor');

class ScannerApiMonitorDAO extends BaseDAO {
  constructor() {
    super(new ScannerApiMonitor());
  }

  /**
   * Get API monitor data for a specific round
   * @param {String} roundId - Round ID
   * @returns {Array} API monitor records for the round
   */
  async getApiMonitorData(roundId) {
    try {
      const options = {
        orderBy: 'created_at ASC',
        fields: ['*']
      };

      return await this.find({ round_id: roundId }, options);
    } catch (error) {
      throw new Error(`Failed to get API monitor data: ${error.message}`);
    }
  }

  /**
   * Get API performance statistics
   * @param {Object} filters - Filter conditions
   * @returns {Object} API performance metrics
   */
  async getApiPerformanceStats(filters = {}) {
    try {
      const { start_date, end_date, api_type, merchant_code, is_success } = filters;
      let whereConditions = [];
      let params = [];

      if (start_date) {
        whereConditions.push('am.created_at >= ?');
        params.push(start_date);
      }

      if (end_date) {
        whereConditions.push('am.created_at <= ?');
        params.push(end_date);
      }

      if (api_type) {
        whereConditions.push('am.api_type = ?');
        params.push(api_type);
      }

      if (merchant_code) {
        whereConditions.push('gl.merchant_code = ?');
        params.push(merchant_code);
      }

      if (typeof is_success === 'boolean') {
        whereConditions.push('am.is_success = ?');
        params.push(is_success);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
      const joinClause = merchant_code ?
        'FROM scanner_api_monitor am INNER JOIN scanner_game_log gl ON am.round_id = gl.round_id' :
        'FROM scanner_api_monitor am';

      const query = `
        SELECT
          COUNT(*) as total_requests,
          COUNT(CASE WHEN am.is_success = true THEN 1 END) as successful_requests,
          COUNT(CASE WHEN am.is_success = false THEN 1 END) as failed_requests,
          AVG(am.latency) as avg_latency,
          MIN(am.latency) as min_latency,
          MAX(am.latency) as max_latency,
          STDDEV(am.latency) as latency_stddev,
          COUNT(CASE WHEN am.response_status >= 200 AND am.response_status < 300 THEN 1 END) as http_2xx_count,
          COUNT(CASE WHEN am.response_status >= 400 AND am.response_status < 500 THEN 1 END) as http_4xx_count,
          COUNT(CASE WHEN am.response_status >= 500 THEN 1 END) as http_5xx_count,
          COUNT(DISTINCT am.round_id) as unique_rounds,
          COUNT(DISTINCT am.api_type) as unique_api_types
        ${joinClause}
        ${whereClause}
      `;

      const result = await this.executeRaw(query, params);
      const stats = result[0];

      // Calculate derived metrics
      return {
        ...stats,
        success_rate: stats.total_requests > 0 ? (stats.successful_requests / stats.total_requests * 100).toFixed(2) : 0,
        failure_rate: stats.total_requests > 0 ? (stats.failed_requests / stats.total_requests * 100).toFixed(2) : 0,
        http_2xx_rate: stats.total_requests > 0 ? (stats.http_2xx_count / stats.total_requests * 100).toFixed(2) : 0,
        http_4xx_rate: stats.total_requests > 0 ? (stats.http_4xx_count / stats.total_requests * 100).toFixed(2) : 0,
        http_5xx_rate: stats.total_requests > 0 ? (stats.http_5xx_count / stats.total_requests * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new Error(`Failed to get API performance stats: ${error.message}`);
    }
  }

  /**
   * Get API monitoring data by type
   * @param {String} apiType - API type
   * @param {Object} filters - Additional filters
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated API monitor data
   */
  async getApiDataByType(apiType, filters = {}, pagination = {}) {
    try {
      const conditions = { ...filters, api_type: apiType };
      const defaultPagination = {
        ...pagination,
        orderBy: pagination.orderBy || 'created_at',
        orderDirection: pagination.orderDirection || 'DESC'
      };

      return await this.paginate(conditions, defaultPagination);
    } catch (error) {
      throw new Error(`Failed to get API data by type: ${error.message}`);
    }
  }

  /**
   * Get API error analysis
   * @param {Object} filters - Filter conditions
   * @returns {Array} Error analysis data
   */
  async getApiErrorAnalysis(filters = {}) {
    try {
      const { start_date, end_date, api_type } = filters;
      let whereConditions = ['am.is_success = false'];
      let params = [];

      if (start_date) {
        whereConditions.push('am.created_at >= ?');
        params.push(start_date);
      }

      if (end_date) {
        whereConditions.push('am.created_at <= ?');
        params.push(end_date);
      }

      if (api_type) {
        whereConditions.push('am.api_type = ?');
        params.push(api_type);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          am.api_type,
          am.error_type,
          am.response_status,
          COUNT(*) as error_count,
          AVG(am.latency) as avg_latency,
          COUNT(DISTINCT am.round_id) as affected_rounds,
          MIN(am.created_at) as first_occurrence,
          MAX(am.created_at) as last_occurrence
        FROM scanner_api_monitor am
        ${whereClause}
        GROUP BY am.api_type, am.error_type, am.response_status
        ORDER BY error_count DESC, am.api_type
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get API error analysis: ${error.message}`);
    }
  }

  /**
   * Get API latency trends over time
   * @param {Object} options - Options for trend analysis
   * @returns {Array} Latency trends data
   */
  async getApiLatencyTrends(options = {}) {
    try {
      const {
        groupBy = 'hour', // hour, day
        start_date,
        end_date,
        api_type
      } = options;

      let dateFormat;
      switch (groupBy) {
        case 'hour':
          dateFormat = '%Y-%m-%d %H:00:00';
          break;
        case 'day':
          dateFormat = '%Y-%m-%d';
          break;
        default:
          dateFormat = '%Y-%m-%d %H:00:00';
      }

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

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const query = `
        SELECT
          DATE_FORMAT(created_at, '${dateFormat}') as time_period,
          api_type,
          COUNT(*) as request_count,
          COUNT(CASE WHEN is_success = true THEN 1 END) as success_count,
          AVG(latency) as avg_latency,
          MIN(latency) as min_latency,
          MAX(latency) as max_latency,
          PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY latency) as p95_latency
        FROM scanner_api_monitor
        ${whereClause}
        GROUP BY time_period, api_type
        ORDER BY time_period, api_type
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get API latency trends: ${error.message}`);
    }
  }

  /**
   * Get slow API requests
   * @param {Object} options - Options for slow request analysis
   * @returns {Array} Slow requests data
   */
  async getSlowApiRequests(options = {}) {
    try {
      const {
        latency_threshold = 5000, // 5 seconds
        limit = 100,
        api_type,
        start_date,
        end_date
      } = options;

      let whereConditions = ['latency >= ?'];
      let params = [latency_threshold];

      if (api_type) {
        whereConditions.push('api_type = ?');
        params.push(api_type);
      }

      if (start_date) {
        whereConditions.push('created_at >= ?');
        params.push(start_date);
      }

      if (end_date) {
        whereConditions.push('created_at <= ?');
        params.push(end_date);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          round_id,
          api_type,
          url,
          latency,
          response_status,
          is_success,
          error_type,
          created_at
        FROM scanner_api_monitor
        ${whereClause}
        ORDER BY latency DESC
        LIMIT ?
      `;

      params.push(limit);
      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get slow API requests: ${error.message}`);
    }
  }

  /**
   * Get API usage by URL patterns
   * @param {Object} filters - Filter conditions
   * @returns {Array} URL usage statistics
   */
  async getApiUsageByUrl(filters = {}) {
    try {
      const { start_date, end_date, api_type } = filters;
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

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const query = `
        SELECT
          url,
          api_type,
          COUNT(*) as request_count,
          COUNT(CASE WHEN is_success = true THEN 1 END) as success_count,
          AVG(latency) as avg_latency,
          MIN(latency) as min_latency,
          MAX(latency) as max_latency,
          COUNT(DISTINCT round_id) as unique_rounds,
          MIN(created_at) as first_used,
          MAX(created_at) as last_used
        FROM scanner_api_monitor
        ${whereClause}
        GROUP BY url, api_type
        ORDER BY request_count DESC
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get API usage by URL: ${error.message}`);
    }
  }

  /**
   * Create API monitor entry with validation
   * @param {Object} monitorData - Monitor data
   * @returns {Object} Created monitor entry
   */
  async createApiMonitor(monitorData) {
    try {
      // Validate latency is positive
      if (monitorData.latency !== undefined && monitorData.latency < 0) {
        throw new Error('Latency must be a positive number');
      }

      // Validate response status is valid HTTP code
      if (monitorData.response_status !== undefined) {
        if (monitorData.response_status < 100 || monitorData.response_status > 599) {
          throw new Error('Response status must be a valid HTTP status code (100-599)');
        }
      }

      // Validate URL format
      if (monitorData.url) {
        try {
          new URL(monitorData.url);
        } catch (e) {
          throw new Error('Invalid URL format');
        }
      }

      return await this.create(monitorData);
    } catch (error) {
      throw new Error(`Failed to create API monitor entry: ${error.message}`);
    }
  }

  /**
   * Get API health status
   * @param {Object} options - Health check options
   * @returns {Object} API health metrics
   */
  async getApiHealthStatus(options = {}) {
    try {
      const { minutes = 30 } = options;

      const query = `
        SELECT
          api_type,
          COUNT(*) as total_requests,
          COUNT(CASE WHEN is_success = true THEN 1 END) as successful_requests,
          AVG(latency) as avg_latency,
          MAX(latency) as max_latency,
          COUNT(CASE WHEN latency > 5000 THEN 1 END) as slow_requests,
          COUNT(DISTINCT round_id) as affected_rounds,
          MIN(created_at) as oldest_request,
          MAX(created_at) as newest_request
        FROM scanner_api_monitor
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? MINUTE)
        GROUP BY api_type
        ORDER BY api_type
      `;

      const results = await this.executeRaw(query, [minutes]);

      // Calculate health scores for each API type
      return results.map(api => {
        const successRate = api.total_requests > 0 ? (api.successful_requests / api.total_requests) : 0;
        const slowRequestRate = api.total_requests > 0 ? (api.slow_requests / api.total_requests) : 0;
        const latencyScore = api.avg_latency < 1000 ? 1 : (api.avg_latency < 3000 ? 0.5 : 0);

        const healthScore = (successRate * 0.6 + (1 - slowRequestRate) * 0.2 + latencyScore * 0.2) * 100;

        return {
          ...api,
          success_rate: (successRate * 100).toFixed(2),
          slow_request_rate: (slowRequestRate * 100).toFixed(2),
          health_score: healthScore.toFixed(2),
          health_status: healthScore >= 80 ? 'healthy' : healthScore >= 60 ? 'warning' : 'critical'
        };
      });
    } catch (error) {
      throw new Error(`Failed to get API health status: ${error.message}`);
    }
  }

  /**
   * Get API request distribution by status code
   * @param {Object} filters - Filter conditions
   * @returns {Array} Status code distribution
   */
  async getStatusCodeDistribution(filters = {}) {
    try {
      const { start_date, end_date, api_type } = filters;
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

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const query = `
        SELECT
          response_status,
          api_type,
          COUNT(*) as request_count,
          AVG(latency) as avg_latency,
          COUNT(DISTINCT round_id) as unique_rounds,
          CASE
            WHEN response_status >= 200 AND response_status < 300 THEN 'Success'
            WHEN response_status >= 300 AND response_status < 400 THEN 'Redirect'
            WHEN response_status >= 400 AND response_status < 500 THEN 'Client Error'
            WHEN response_status >= 500 THEN 'Server Error'
            ELSE 'Unknown'
          END as status_category
        FROM scanner_api_monitor
        ${whereClause}
        GROUP BY response_status, api_type
        ORDER BY response_status, api_type
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get status code distribution: ${error.message}`);
    }
  }

  /**
   * Get recent API monitoring data for live updates
   * @param {Number} minutes - Minutes to look back
   * @param {String} apiType - Optional API type filter
   * @returns {Array} Recent API monitor data
   */
  async getRecentApiData(minutes = 10, apiType = null) {
    try {
      let whereConditions = ['created_at >= DATE_SUB(NOW(), INTERVAL ? MINUTE)'];
      let params = [minutes];

      if (apiType) {
        whereConditions.push('api_type = ?');
        params.push(apiType);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          round_id,
          api_type,
          url,
          response_status,
          latency,
          is_success,
          error_type,
          created_at
        FROM scanner_api_monitor
        ${whereClause}
        ORDER BY created_at DESC
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get recent API data: ${error.message}`);
    }
  }
}

module.exports = ScannerApiMonitorDAO;