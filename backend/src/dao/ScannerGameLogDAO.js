/**
 * ScannerGameLogDAO
 * Data Access Object for scanner_game_log table operations
 * Provides business logic layer for game log database operations
 */

const BaseDAO = require('./BaseDAO');
const ScannerGameLog = require('../models/ScannerGameLog');

class ScannerGameLogDAO extends BaseDAO {
  constructor() {
    super(new ScannerGameLog());
  }

  /**
   * Get complete game information by round ID
   * Includes related data from game_result and card_shoe tables
   * @param {String} roundId - Round ID
   * @returns {Object|null} Complete game information or null
   */
  async getGameByRoundId(roundId) {
    try {
      return await this.model.getGameDetails(roundId);
    } catch (error) {
      throw new Error(`Failed to get game by round ID: ${error.message}`);
    }
  }

  /**
   * Get games list with advanced filtering and pagination
   * @param {Object} filters - Filter conditions
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated games list with metadata
   */
  async getGamesList(filters = {}, pagination = {}) {
    try {
      return await this.model.getGamesList(filters, pagination);
    } catch (error) {
      throw new Error(`Failed to get games list: ${error.message}`);
    }
  }

  /**
   * Get game statistics for dashboard and reporting
   * @param {Object} dateRange - Date range and additional filters
   * @returns {Object} Game statistics
   */
  async getGameStats(dateRange = {}) {
    try {
      return await this.model.getGameStats(dateRange);
    } catch (error) {
      throw new Error(`Failed to get game stats: ${error.message}`);
    }
  }

  /**
   * Get all distinct result types from database
   * @returns {Array} List of result types
   */
  async getResultTypes() {
    try {
      const query = `
        SELECT DISTINCT gr.result
        FROM scanner_game_result gr
        WHERE gr.result IS NOT NULL
        ORDER BY gr.result
      `;

      const results = await this.executeRaw(query);
      return results.map(row => row.result);
    } catch (error) {
      throw new Error(`Failed to get result types: ${error.message}`);
    }
  }

  /**
   * Get games by shoe ID with optional result details
   * @param {String} shoeId - Shoe ID
   * @param {Object} options - Query options
   * @returns {Array} Games in the shoe
   */
  async getGamesByShoe(shoeId, options = {}) {
    try {
      return await this.model.getGamesByShoe(shoeId, options);
    } catch (error) {
      throw new Error(`Failed to get games by shoe: ${error.message}`);
    }
  }

  /**
   * Get incomplete games for monitoring purposes
   * @param {Number} timeoutMinutes - Minutes after which game is considered stuck
   * @returns {Array} Incomplete games
   */
  async getIncompleteGames(timeoutMinutes = 30) {
    try {
      return await this.model.getIncompleteGames(timeoutMinutes);
    } catch (error) {
      throw new Error(`Failed to get incomplete games: ${error.message}`);
    }
  }

  /**
   * Mark game as completed with optional completion data
   * @param {String} roundId - Round ID
   * @param {Object} completionData - Additional completion data
   * @returns {Object} Updated game record
   */
  async markGameCompleted(roundId, completionData = {}) {
    try {
      return await this.model.markCompleted(roundId, completionData);
    } catch (error) {
      throw new Error(`Failed to mark game completed: ${error.message}`);
    }
  }

  /**
   * Get games with errors for debugging
   * @param {Object} filters - Additional filters
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated error games list
   */
  async getGamesWithErrors(filters = {}, pagination = {}) {
    const errorFilters = { ...filters, has_error: true };
    try {
      return await this.getGamesList(errorFilters, pagination);
    } catch (error) {
      throw new Error(`Failed to get games with errors: ${error.message}`);
    }
  }

  /**
   * Get recent games for dashboard
   * @param {Number} limit - Number of games to return
   * @param {String} merchantCode - Optional merchant code filter
   * @returns {Array} Recent games
   */
  async getRecentGames(limit = 10, merchantCode = null) {
    try {
      const conditions = merchantCode ? { merchant_code: merchantCode } : {};
      const options = {
        orderBy: 'start_time DESC',
        limit,
        fields: [
          'round_id', 'shoe_id', 'merchant_code', 'hall', 'table_no',
          'start_time', 'duration', 'has_error', 'is_completed'
        ]
      };

      return await this.find(conditions, options);
    } catch (error) {
      throw new Error(`Failed to get recent games: ${error.message}`);
    }
  }

  /**
   * Get game count by merchant and hall
   * @param {Object} dateRange - Date range filter
   * @returns {Array} Game count statistics by merchant and hall
   */
  async getGameCountByMerchantHall(dateRange = {}) {
    try {
      const { start_date, end_date } = dateRange;
      let whereConditions = [];
      let params = [];

      if (start_date) {
        whereConditions.push('start_time >= ?');
        params.push(start_date);
      }

      if (end_date) {
        whereConditions.push('start_time <= ?');
        params.push(end_date);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const query = `
        SELECT
          merchant_code,
          hall,
          COUNT(*) as game_count,
          COUNT(CASE WHEN has_error = true THEN 1 END) as error_count,
          COUNT(CASE WHEN is_completed = true THEN 1 END) as completed_count,
          AVG(duration) as avg_duration
        FROM scanner_game_log
        ${whereClause}
        GROUP BY merchant_code, hall
        ORDER BY merchant_code, hall
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get game count by merchant/hall: ${error.message}`);
    }
  }

  /**
   * Get game duration statistics
   * @param {Object} filters - Optional filters
   * @returns {Object} Duration statistics
   */
  async getGameDurationStats(filters = {}) {
    try {
      const { merchant_code, hall, start_date, end_date } = filters;
      let whereConditions = ['duration IS NOT NULL'];
      let params = [];

      if (merchant_code) {
        whereConditions.push('merchant_code = ?');
        params.push(merchant_code);
      }

      if (hall) {
        whereConditions.push('hall = ?');
        params.push(hall);
      }

      if (start_date) {
        whereConditions.push('start_time >= ?');
        params.push(start_date);
      }

      if (end_date) {
        whereConditions.push('start_time <= ?');
        params.push(end_date);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          COUNT(*) as total_games,
          AVG(duration) as avg_duration,
          MIN(duration) as min_duration,
          MAX(duration) as max_duration,
          STDDEV(duration) as duration_stddev,
          PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY duration) as median_duration,
          PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY duration) as p95_duration
        FROM scanner_game_log
        ${whereClause}
      `;

      const result = await this.executeRaw(query, params);
      return result[0];
    } catch (error) {
      throw new Error(`Failed to get game duration stats: ${error.message}`);
    }
  }

  /**
   * Get game trends over time
   * @param {Object} options - Options for trend analysis
   * @returns {Array} Game trends data
   */
  async getGameTrends(options = {}) {
    try {
      const {
        groupBy = 'hour', // hour, day, week, month
        start_date,
        end_date,
        merchant_code,
        hall
      } = options;

      let dateFormat;
      switch (groupBy) {
        case 'hour':
          dateFormat = '%Y-%m-%d %H:00:00';
          break;
        case 'day':
          dateFormat = '%Y-%m-%d';
          break;
        case 'week':
          dateFormat = '%Y-%u';
          break;
        case 'month':
          dateFormat = '%Y-%m';
          break;
        default:
          dateFormat = '%Y-%m-%d %H:00:00';
      }

      let whereConditions = [];
      let params = [];

      if (start_date) {
        whereConditions.push('start_time >= ?');
        params.push(start_date);
      }

      if (end_date) {
        whereConditions.push('start_time <= ?');
        params.push(end_date);
      }

      if (merchant_code) {
        whereConditions.push('merchant_code = ?');
        params.push(merchant_code);
      }

      if (hall) {
        whereConditions.push('hall = ?');
        params.push(hall);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const query = `
        SELECT
          DATE_FORMAT(start_time, '${dateFormat}') as time_period,
          COUNT(*) as game_count,
          COUNT(CASE WHEN has_error = true THEN 1 END) as error_count,
          COUNT(CASE WHEN is_completed = true THEN 1 END) as completed_count,
          AVG(duration) as avg_duration
        FROM scanner_game_log
        ${whereClause}
        GROUP BY time_period
        ORDER BY time_period
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get game trends: ${error.message}`);
    }
  }

  /**
   * Search games by text criteria
   * @param {String} searchTerm - Search term
   * @param {Object} options - Search options
   * @returns {Array} Matching games
   */
  async searchGames(searchTerm, options = {}) {
    try {
      const { limit = 50, offset = 0 } = options;

      const query = `
        SELECT
          gl.*,
          gr.result,
          gr.banker_points,
          gr.player_points
        FROM scanner_game_log gl
        LEFT JOIN scanner_game_result gr ON gl.round_id = gr.round_id
        WHERE
          gl.round_id LIKE ? OR
          gl.shoe_id LIKE ? OR
          gl.merchant_code LIKE ? OR
          gl.hall LIKE ? OR
          gl.table_no LIKE ? OR
          gl.error_message LIKE ?
        ORDER BY gl.start_time DESC
        LIMIT ? OFFSET ?
      `;

      const searchPattern = `%${searchTerm}%`;
      const params = [
        searchPattern, searchPattern, searchPattern,
        searchPattern, searchPattern, searchPattern,
        limit, offset
      ];

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to search games: ${error.message}`);
    }
  }

  /**
   * Get performance metrics for monitoring
   * @param {Object} timeRange - Time range for metrics
   * @returns {Object} Performance metrics
   */
  async getPerformanceMetrics(timeRange = {}) {
    try {
      const { hours = 24 } = timeRange;

      const query = `
        SELECT
          COUNT(*) as total_games,
          COUNT(CASE WHEN has_error = true THEN 1 END) as error_games,
          COUNT(CASE WHEN is_completed = false THEN 1 END) as incomplete_games,
          AVG(duration) as avg_duration,
          MAX(duration) as max_duration,
          COUNT(DISTINCT merchant_code) as active_merchants,
          COUNT(DISTINCT table_no) as active_tables,
          COUNT(DISTINCT shoe_id) as active_shoes
        FROM scanner_game_log
        WHERE start_time >= DATE_SUB(NOW(), INTERVAL ? HOUR)
      `;

      const result = await this.executeRaw(query, [hours]);
      const metrics = result[0];

      // Calculate derived metrics
      metrics.error_rate = metrics.total_games > 0 ?
        (metrics.error_games / metrics.total_games * 100).toFixed(2) : 0;
      metrics.completion_rate = metrics.total_games > 0 ?
        ((metrics.total_games - metrics.incomplete_games) / metrics.total_games * 100).toFixed(2) : 0;

      return metrics;
    } catch (error) {
      throw new Error(`Failed to get performance metrics: ${error.message}`);
    }
  }
}

module.exports = ScannerGameLogDAO;