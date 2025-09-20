/**
 * API Monitor Data Access Object
 * Handles scanner_api_monitor table operations
 */

const BaseDao = require('./BaseDao');
const { ScannerValidator } = require('../utils/validator');
const { tableConfig } = require('../config/database');
const logger = require('../utils/logger');

class ApiMonitorDao extends BaseDao {
  constructor() {
    super(tableConfig.tables.apiMonitor);
  }

  /**
   * Find API monitor data by round ID
   */
  async findByRoundId(roundId, options = {}) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);
    return this.find({ round_id: validatedRoundId }, {
      orderBy: 'created_at',
      orderDirection: 'ASC',
      ...options
    });
  }

  /**
   * Find API monitor data by API type
   */
  async findByApiType(apiType, options = {}) {
    if (!apiType || typeof apiType !== 'string') {
      throw new Error('API type is required and must be a string');
    }

    return this.find({ api_type: apiType }, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Find failed API calls
   */
  async findFailedCalls(options = {}) {
    return this.find({ is_success: false }, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Find API calls with high latency
   */
  async findHighLatencyCalls(threshold = 1000, options = {}) {
    const conditions = {
      latency: {
        operator: '>',
        value: threshold
      }
    };

    return this.find(conditions, {
      orderBy: 'latency',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Find API calls by response status
   */
  async findByResponseStatus(status, options = {}) {
    if (!Number.isInteger(status) || status < 100 || status > 599) {
      throw new Error('Response status must be a valid HTTP status code (100-599)');
    }

    return this.find({ response_status: status }, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Get API performance metrics
   */
  async getPerformanceMetrics(startDate = null, endDate = null, apiType = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    const conditions = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      conditions.push('created_at >= ? AND created_at <= ?');
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    if (apiType) {
      conditions.push('api_type = ?');
      params.push(apiType);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const query = `
      SELECT
        COUNT(*) as total_calls,
        SUM(CASE WHEN is_success = true THEN 1 ELSE 0 END) as successful_calls,
        ROUND(
          SUM(CASE WHEN is_success = true THEN 1 ELSE 0 END) * 100.0 / COUNT(*),
          2
        ) as success_rate,
        AVG(latency) as avg_latency,
        MIN(latency) as min_latency,
        MAX(latency) as max_latency,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY latency) as median_latency,
        PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY latency) as p95_latency,
        PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY latency) as p99_latency,
        COUNT(DISTINCT api_type) as unique_api_types,
        COUNT(DISTINCT round_id) as unique_rounds
      FROM ${this.tableName}
      ${whereClause}
    `;

    const result = await this.executeQuery(query, params);
    return result[0];
  }

  /**
   * Get API statistics by type
   */
  async getStatsByApiType(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        api_type,
        COUNT(*) as total_calls,
        SUM(CASE WHEN is_success = true THEN 1 ELSE 0 END) as successful_calls,
        ROUND(
          SUM(CASE WHEN is_success = true THEN 1 ELSE 0 END) * 100.0 / COUNT(*),
          2
        ) as success_rate,
        AVG(latency) as avg_latency,
        MIN(latency) as min_latency,
        MAX(latency) as max_latency,
        COUNT(DISTINCT round_id) as unique_rounds
      FROM ${this.tableName}
      ${whereClause}
      GROUP BY api_type
      ORDER BY total_calls DESC
    `;

    return this.executeQuery(query, params);
  }

  /**
   * Get error statistics
   */
  async getErrorStats(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = 'WHERE is_success = false';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause += ' AND created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        error_type,
        response_status,
        COUNT(*) as error_count,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage,
        AVG(latency) as avg_error_latency
      FROM ${this.tableName}
      ${whereClause}
      GROUP BY error_type, response_status
      ORDER BY error_count DESC
    `;

    return this.executeQuery(query, params);
  }

  /**
   * Get response status distribution
   */
  async getResponseStatusDistribution(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        response_status,
        COUNT(*) as count,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage,
        AVG(latency) as avg_latency,
        CASE
          WHEN response_status BETWEEN 200 AND 299 THEN 'Success'
          WHEN response_status BETWEEN 300 AND 399 THEN 'Redirect'
          WHEN response_status BETWEEN 400 AND 499 THEN 'Client Error'
          WHEN response_status BETWEEN 500 AND 599 THEN 'Server Error'
          ELSE 'Unknown'
        END as status_category
      FROM ${this.tableName}
      ${whereClause}
      GROUP BY response_status
      ORDER BY count DESC
    `;

    return this.executeQuery(query, params);
  }

  /**
   * Get latency trends over time
   */
  async getLatencyTrends(startDate, endDate, interval = 'hour') {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    if (!validatedDates.startDate || !validatedDates.endDate) {
      throw new Error('Start date and end date are required for trend analysis');
    }

    let dateFormat;
    switch (interval) {
      case 'minute':
        dateFormat = '%Y-%m-%d %H:%i:00';
        break;
      case 'hour':
        dateFormat = '%Y-%m-%d %H:00:00';
        break;
      case 'day':
        dateFormat = '%Y-%m-%d 00:00:00';
        break;
      default:
        throw new Error('Invalid interval. Must be minute, hour, or day');
    }

    const query = `
      SELECT
        DATE_FORMAT(created_at, '${dateFormat}') as time_period,
        COUNT(*) as total_calls,
        AVG(latency) as avg_latency,
        MIN(latency) as min_latency,
        MAX(latency) as max_latency,
        SUM(CASE WHEN is_success = true THEN 1 ELSE 0 END) as successful_calls,
        ROUND(
          SUM(CASE WHEN is_success = true THEN 1 ELSE 0 END) * 100.0 / COUNT(*),
          2
        ) as success_rate
      FROM ${this.tableName}
      WHERE created_at >= ? AND created_at <= ?
      GROUP BY time_period
      ORDER BY time_period ASC
    `;

    return this.executeQuery(query, [validatedDates.startDate, validatedDates.endDate]);
  }

  /**
   * Find slowest API calls
   */
  async findSlowestCalls(limit = 20, startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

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
      FROM ${this.tableName}
      ${whereClause}
      ORDER BY latency DESC
      LIMIT ?
    `;

    params.push(limit);
    return this.executeQuery(query, params);
  }

  /**
   * Create new API monitor entry
   */
  async createApiMonitor(monitorData) {
    const validatedData = ScannerValidator.validateApiMonitor(monitorData);

    // Add timestamp if not provided
    if (!validatedData.created_at) {
      validatedData.created_at = new Date();
    }

    return this.insert(validatedData);
  }

  /**
   * Batch create API monitor entries
   */
  async batchCreateApiMonitor(monitorDataArray) {
    if (!Array.isArray(monitorDataArray) || monitorDataArray.length === 0) {
      throw new Error('Monitor data array is required and must not be empty');
    }

    return this.executeInTransaction(async (connection) => {
      const results = [];

      for (const monitorData of monitorDataArray) {
        const validatedData = ScannerValidator.validateApiMonitor(monitorData);

        if (!validatedData.created_at) {
          validatedData.created_at = new Date();
        }

        const fields = Object.keys(validatedData);
        const values = Object.values(validatedData);
        const placeholders = values.map(() => '?').join(', ');

        const query = `INSERT INTO ${this.tableName} (${fields.join(', ')}) VALUES (${placeholders})`;
        const result = await connection.execute(query, values);
        results.push(result[0].insertId);
      }

      return results;
    });
  }

  /**
   * Get recent API calls for monitoring
   */
  async getRecentCalls(limit = 50) {
    return this.find({}, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      limit
    });
  }

  /**
   * Get API calls by round IDs (batch lookup)
   */
  async findByRoundIds(roundIds, options = {}) {
    if (!Array.isArray(roundIds) || roundIds.length === 0) {
      return [];
    }

    // Validate all round IDs
    const validatedRoundIds = roundIds.map(id => ScannerValidator.validateRoundId(id));

    return this.find({ round_id: validatedRoundIds }, {
      orderBy: 'round_id, created_at',
      orderDirection: 'ASC',
      ...options
    });
  }

  /**
   * Get health check data for monitoring dashboard
   */
  async getHealthCheckData() {
    const query = `
      SELECT
        COUNT(*) as total_calls_last_hour,
        SUM(CASE WHEN is_success = true THEN 1 ELSE 0 END) as successful_calls_last_hour,
        AVG(latency) as avg_latency_last_hour,
        COUNT(DISTINCT api_type) as active_api_types,
        COUNT(DISTINCT round_id) as active_rounds
      FROM ${this.tableName}
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
    `;

    const result = await this.executeQuery(query);
    return result[0];
  }

  /**
   * Clean up old API monitor records
   */
  async cleanupOldRecords(daysToKeep = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const query = `
      DELETE FROM ${this.tableName}
      WHERE created_at < ?
    `;

    const result = await this.executeQuery(query, [cutoffDate]);

    logger.info(`Cleaned up ${result.affectedRows} old API monitor records`, {
      cutoffDate: cutoffDate.toISOString(),
      daysToKeep
    });

    return result.affectedRows;
  }

  /**
   * Get performance statistics
   */
  async getPerformanceStats(filters = {}) {
    const { period = 'today', merchantCode } = filters;

    // Calculate date range based on period
    const now = new Date();
    let startDate, endDate = now;

    switch (period) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }

    let whereClause = 'WHERE created_at >= ? AND created_at <= ?';
    const params = [startDate, endDate];

    const query = `
      SELECT
        AVG(latency) as avgLatency,
        (SUM(CASE WHEN is_success = true THEN 1 ELSE 0 END) * 100.0 / COUNT(*)) as successRate,
        COUNT(CASE WHEN is_success = false THEN 1 END) as totalErrors,
        JSON_OBJECT() as errorTypes
      FROM ${this.tableName}
      ${whereClause}
    `;

    try {
      const [results] = await this.db.execute(query, params);
      const result = results[0] || { avgLatency: 0, successRate: 100, totalErrors: 0, errorTypes: {} };

      // Convert success rate to proper number and handle null case
      result.successRate = result.successRate ? parseFloat(result.successRate) : 100;
      result.avgLatency = result.avgLatency ? parseFloat(result.avgLatency) : 0;

      return result;
    } catch (error) {
      logger.error('Error getting performance stats:', error);
      throw error;
    }
  }

  /**
   * Get API call volume by hour for the last 24 hours
   */
  async getCallVolumeByHour() {
    const query = `
      SELECT
        HOUR(created_at) as hour,
        COUNT(*) as call_count,
        AVG(latency) as avg_latency,
        SUM(CASE WHEN is_success = true THEN 1 ELSE 0 END) as successful_calls
      FROM ${this.tableName}
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
      GROUP BY HOUR(created_at)
      ORDER BY hour ASC
    `;

    return this.executeQuery(query);
  }
}

module.exports = ApiMonitorDao;