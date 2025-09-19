/**
 * ScannerCardShoeDAO
 * Data Access Object for scanner_card_shoe table operations
 * Handles shoe statistics and shoe-level analytics
 */

const BaseDAO = require('./BaseDAO');
const ScannerCardShoe = require('../models/ScannerCardShoe');

class ScannerCardShoeDAO extends BaseDAO {
  constructor() {
    super(new ScannerCardShoe());
  }

  /**
   * Get shoe statistics by shoe ID
   * @param {String} shoeId - Shoe ID
   * @returns {Object|null} Shoe statistics or null
   */
  async getShoeStats(shoeId) {
    try {
      return await this.findById(shoeId);
    } catch (error) {
      throw new Error(`Failed to get shoe stats: ${error.message}`);
    }
  }

  /**
   * Get shoes by merchant with filtering and pagination
   * @param {String} merchantCode - Merchant code
   * @param {Object} filters - Additional filters
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated shoes data
   */
  async getShoesByMerchant(merchantCode, filters = {}, pagination = {}) {
    try {
      const conditions = { ...filters, merchant_code: merchantCode };
      const defaultPagination = {
        ...pagination,
        orderBy: pagination.orderBy || 'created_at',
        orderDirection: pagination.orderDirection || 'DESC'
      };

      return await this.paginate(conditions, defaultPagination);
    } catch (error) {
      throw new Error(`Failed to get shoes by merchant: ${error.message}`);
    }
  }

  /**
   * Get shoe performance analytics
   * @param {Object} filters - Filter conditions
   * @returns {Object} Shoe performance metrics
   */
  async getShoePerformanceAnalytics(filters = {}) {
    try {
      const { merchant_code, min_total_rounds = 10 } = filters;
      let whereConditions = ['total_rounds >= ?'];
      let params = [min_total_rounds];

      if (merchant_code) {
        whereConditions.push('merchant_code = ?');
        params.push(merchant_code);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          COUNT(*) as total_shoes,
          AVG(total_rounds) as avg_rounds_per_shoe,
          AVG(banker_wins) as avg_banker_wins,
          AVG(player_wins) as avg_player_wins,
          AVG(ties) as avg_ties,
          AVG(avg_latency) as overall_avg_latency,
          AVG(error_count) as avg_errors_per_shoe,
          AVG(banker_wins / total_rounds * 100) as avg_banker_win_rate,
          AVG(player_wins / total_rounds * 100) as avg_player_win_rate,
          AVG(ties / total_rounds * 100) as avg_tie_rate,
          MIN(total_rounds) as min_rounds,
          MAX(total_rounds) as max_rounds,
          STDDEV(total_rounds) as rounds_stddev,
          MIN(avg_latency) as min_avg_latency,
          MAX(avg_latency) as max_avg_latency,
          COUNT(CASE WHEN error_count = 0 THEN 1 END) as error_free_shoes
        FROM scanner_card_shoe
        ${whereClause}
      `;

      const result = await this.executeRaw(query, params);
      const stats = result[0];

      return {
        ...stats,
        error_free_rate: stats.total_shoes > 0 ? (stats.error_free_shoes / stats.total_shoes * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new Error(`Failed to get shoe performance analytics: ${error.message}`);
    }
  }

  /**
   * Get top performing shoes
   * @param {Object} options - Options for ranking
   * @returns {Array} Top performing shoes
   */
  async getTopPerformingShoes(options = {}) {
    try {
      const {
        limit = 20,
        metric = 'total_rounds', // total_rounds, avg_latency, banker_win_rate
        order = 'DESC',
        merchant_code,
        min_rounds = 10
      } = options;

      let whereConditions = ['total_rounds >= ?'];
      let params = [min_rounds];

      if (merchant_code) {
        whereConditions.push('merchant_code = ?');
        params.push(merchant_code);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      let orderByClause;
      switch (metric) {
        case 'banker_win_rate':
          orderByClause = `(banker_wins / total_rounds * 100) ${order}`;
          break;
        case 'player_win_rate':
          orderByClause = `(player_wins / total_rounds * 100) ${order}`;
          break;
        case 'tie_rate':
          orderByClause = `(ties / total_rounds * 100) ${order}`;
          break;
        case 'avg_latency':
          orderByClause = `avg_latency ${order}`;
          break;
        case 'error_rate':
          orderByClause = `(error_count / total_rounds * 100) ${order}`;
          break;
        default:
          orderByClause = `${metric} ${order}`;
      }

      const query = `
        SELECT
          *,
          (banker_wins / total_rounds * 100) as banker_win_rate,
          (player_wins / total_rounds * 100) as player_win_rate,
          (ties / total_rounds * 100) as tie_rate,
          (error_count / total_rounds * 100) as error_rate
        FROM scanner_card_shoe
        ${whereClause}
        ORDER BY ${orderByClause}
        LIMIT ?
      `;

      params.push(limit);
      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get top performing shoes: ${error.message}`);
    }
  }

  /**
   * Get shoe win pattern analysis
   * @param {Object} filters - Filter conditions
   * @returns {Array} Win pattern analysis
   */
  async getShoeWinPatterns(filters = {}) {
    try {
      const { merchant_code, min_rounds = 20 } = filters;
      let whereConditions = ['total_rounds >= ?'];
      let params = [min_rounds];

      if (merchant_code) {
        whereConditions.push('merchant_code = ?');
        params.push(merchant_code);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          shoe_id,
          merchant_code,
          total_rounds,
          banker_wins,
          player_wins,
          ties,
          (banker_wins / total_rounds * 100) as banker_win_rate,
          (player_wins / total_rounds * 100) as player_win_rate,
          (ties / total_rounds * 100) as tie_rate,
          CASE
            WHEN (banker_wins / total_rounds) > 0.55 THEN 'Banker Favored'
            WHEN (player_wins / total_rounds) > 0.55 THEN 'Player Favored'
            WHEN (ties / total_rounds) > 0.15 THEN 'High Ties'
            ELSE 'Balanced'
          END as pattern_type,
          avg_latency,
          error_count,
          created_at,
          updated_at
        FROM scanner_card_shoe
        ${whereClause}
        ORDER BY created_at DESC
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get shoe win patterns: ${error.message}`);
    }
  }

  /**
   * Get shoe latency distribution
   * @param {Object} filters - Filter conditions
   * @returns {Object} Latency distribution statistics
   */
  async getShoeLatencyDistribution(filters = {}) {
    try {
      const { merchant_code } = filters;
      let whereConditions = [];
      let params = [];

      if (merchant_code) {
        whereConditions.push('merchant_code = ?');
        params.push(merchant_code);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const query = `
        SELECT
          COUNT(*) as total_shoes,
          AVG(avg_latency) as overall_avg_latency,
          MIN(avg_latency) as min_latency,
          MAX(avg_latency) as max_latency,
          STDDEV(avg_latency) as latency_stddev,
          COUNT(CASE WHEN avg_latency < 1000 THEN 1 END) as fast_shoes,
          COUNT(CASE WHEN avg_latency BETWEEN 1000 AND 3000 THEN 1 END) as medium_shoes,
          COUNT(CASE WHEN avg_latency > 3000 THEN 1 END) as slow_shoes,
          PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY avg_latency) as median_latency,
          PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY avg_latency) as p95_latency
        FROM scanner_card_shoe
        ${whereClause}
      `;

      const result = await this.executeRaw(query, params);
      const stats = result[0];

      return {
        ...stats,
        fast_shoes_rate: stats.total_shoes > 0 ? (stats.fast_shoes / stats.total_shoes * 100).toFixed(2) : 0,
        medium_shoes_rate: stats.total_shoes > 0 ? (stats.medium_shoes / stats.total_shoes * 100).toFixed(2) : 0,
        slow_shoes_rate: stats.total_shoes > 0 ? (stats.slow_shoes / stats.total_shoes * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new Error(`Failed to get shoe latency distribution: ${error.message}`);
    }
  }

  /**
   * Update shoe statistics incrementally
   * @param {String} shoeId - Shoe ID
   * @param {Object} gameData - Game data to add to shoe stats
   * @returns {Object} Updated shoe record
   */
  async updateShoeStats(shoeId, gameData) {
    try {
      const {
        result,
        latency,
        has_error = false,
        duration
      } = gameData;

      // Get current shoe stats
      let shoe = await this.findById(shoeId);

      if (!shoe) {
        // Create new shoe if it doesn't exist
        shoe = {
          shoe_id: shoeId,
          merchant_code: gameData.merchant_code || 'unknown',
          total_rounds: 0,
          banker_wins: 0,
          player_wins: 0,
          ties: 0,
          avg_latency: 0,
          total_latency: 0,
          error_count: 0,
          avg_duration: 0,
          total_duration: 0,
          created_at: new Date(),
          updated_at: new Date()
        };
      }

      // Update counters
      shoe.total_rounds += 1;

      if (result === 'Banker Win') {
        shoe.banker_wins += 1;
      } else if (result === 'Player Win') {
        shoe.player_wins += 1;
      } else if (result === 'Tie') {
        shoe.ties += 1;
      }

      if (has_error) {
        shoe.error_count += 1;
      }

      // Update latency average
      if (latency !== undefined && latency !== null) {
        shoe.total_latency = (shoe.total_latency || 0) + latency;
        shoe.avg_latency = Math.round(shoe.total_latency / shoe.total_rounds);
      }

      // Update duration average
      if (duration !== undefined && duration !== null) {
        shoe.total_duration = (shoe.total_duration || 0) + duration;
        shoe.avg_duration = Math.round(shoe.total_duration / shoe.total_rounds);
      }

      shoe.updated_at = new Date();

      // Save or update the shoe record
      if (await this.exists(shoeId)) {
        return await this.update(shoeId, shoe);
      } else {
        return await this.create(shoe);
      }
    } catch (error) {
      throw new Error(`Failed to update shoe stats: ${error.message}`);
    }
  }

  /**
   * Get active shoes (shoes with recent games)
   * @param {Object} options - Query options
   * @returns {Array} Active shoes
   */
  async getActiveShoes(options = {}) {
    try {
      const {
        hours = 24,
        merchant_code,
        limit = 50
      } = options;

      let whereConditions = ['updated_at >= DATE_SUB(NOW(), INTERVAL ? HOUR)'];
      let params = [hours];

      if (merchant_code) {
        whereConditions.push('merchant_code = ?');
        params.push(merchant_code);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          *,
          (banker_wins / total_rounds * 100) as banker_win_rate,
          (player_wins / total_rounds * 100) as player_win_rate,
          (ties / total_rounds * 100) as tie_rate,
          TIMESTAMPDIFF(MINUTE, updated_at, NOW()) as minutes_since_update
        FROM scanner_card_shoe
        ${whereClause}
        ORDER BY updated_at DESC
        LIMIT ?
      `;

      params.push(limit);
      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get active shoes: ${error.message}`);
    }
  }

  /**
   * Get shoe comparison data
   * @param {Array} shoeIds - Array of shoe IDs to compare
   * @returns {Array} Comparison data for shoes
   */
  async compareShoes(shoeIds) {
    try {
      if (!Array.isArray(shoeIds) || shoeIds.length === 0) {
        throw new Error('Shoe IDs must be a non-empty array');
      }

      if (shoeIds.length > 10) {
        throw new Error('Cannot compare more than 10 shoes at once');
      }

      const placeholders = shoeIds.map(() => '?').join(', ');
      const query = `
        SELECT
          *,
          (banker_wins / total_rounds * 100) as banker_win_rate,
          (player_wins / total_rounds * 100) as player_win_rate,
          (ties / total_rounds * 100) as tie_rate,
          (error_count / total_rounds * 100) as error_rate
        FROM scanner_card_shoe
        WHERE shoe_id IN (${placeholders})
        ORDER BY total_rounds DESC
      `;

      return await this.executeRaw(query, shoeIds);
    } catch (error) {
      throw new Error(`Failed to compare shoes: ${error.message}`);
    }
  }

  /**
   * Get shoe trend analysis over time
   * @param {Object} options - Analysis options
   * @returns {Array} Shoe trends data
   */
  async getShoeTrends(options = {}) {
    try {
      const {
        groupBy = 'day', // day, week, month
        start_date,
        end_date,
        merchant_code
      } = options;

      let dateFormat;
      switch (groupBy) {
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
          dateFormat = '%Y-%m-%d';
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

      if (merchant_code) {
        whereConditions.push('merchant_code = ?');
        params.push(merchant_code);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const query = `
        SELECT
          DATE_FORMAT(created_at, '${dateFormat}') as time_period,
          COUNT(*) as new_shoes,
          AVG(total_rounds) as avg_rounds,
          AVG(avg_latency) as avg_latency,
          AVG(banker_wins / total_rounds * 100) as avg_banker_win_rate,
          AVG(player_wins / total_rounds * 100) as avg_player_win_rate,
          AVG(ties / total_rounds * 100) as avg_tie_rate,
          SUM(total_rounds) as total_games,
          COUNT(CASE WHEN error_count = 0 THEN 1 END) as error_free_shoes
        FROM scanner_card_shoe
        ${whereClause}
        GROUP BY time_period
        ORDER BY time_period
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get shoe trends: ${error.message}`);
    }
  }

  /**
   * Get merchant shoe performance summary
   * @param {String} merchantCode - Merchant code
   * @param {Object} options - Query options
   * @returns {Object} Merchant performance summary
   */
  async getMerchantShoeSummary(merchantCode, options = {}) {
    try {
      const { days = 30 } = options;

      const query = `
        SELECT
          merchant_code,
          COUNT(*) as total_shoes,
          SUM(total_rounds) as total_games,
          AVG(total_rounds) as avg_rounds_per_shoe,
          SUM(banker_wins) as total_banker_wins,
          SUM(player_wins) as total_player_wins,
          SUM(ties) as total_ties,
          AVG(avg_latency) as overall_avg_latency,
          SUM(error_count) as total_errors,
          COUNT(CASE WHEN error_count = 0 THEN 1 END) as error_free_shoes,
          MIN(created_at) as oldest_shoe,
          MAX(updated_at) as newest_update
        FROM scanner_card_shoe
        WHERE merchant_code = ?
          AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY merchant_code
      `;

      const result = await this.executeRaw(query, [merchantCode, days]);
      if (result.length === 0) {
        return null;
      }

      const summary = result[0];
      return {
        ...summary,
        banker_win_rate: summary.total_games > 0 ? (summary.total_banker_wins / summary.total_games * 100).toFixed(2) : 0,
        player_win_rate: summary.total_games > 0 ? (summary.total_player_wins / summary.total_games * 100).toFixed(2) : 0,
        tie_rate: summary.total_games > 0 ? (summary.total_ties / summary.total_games * 100).toFixed(2) : 0,
        error_rate: summary.total_games > 0 ? (summary.total_errors / summary.total_games * 100).toFixed(2) : 0,
        error_free_rate: summary.total_shoes > 0 ? (summary.error_free_shoes / summary.total_shoes * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new Error(`Failed to get merchant shoe summary: ${error.message}`);
    }
  }
}

module.exports = ScannerCardShoeDAO;