/**
 * ScannerGameResultDAO
 * Data Access Object for scanner_game_result table operations
 * Handles game results and card information
 */

const BaseDAO = require('./BaseDAO');
const ScannerGameResult = require('../models/ScannerGameResult');

class ScannerGameResultDAO extends BaseDAO {
  constructor() {
    super(new ScannerGameResult());
  }

  /**
   * Get game result by round ID
   * @param {String} roundId - Round ID
   * @returns {Object|null} Game result or null
   */
  async getResultByRoundId(roundId) {
    try {
      return await this.findById(roundId);
    } catch (error) {
      throw new Error(`Failed to get result by round ID: ${error.message}`);
    }
  }

  /**
   * Get results by result type with optional filters
   * @param {String} resultType - Result type (Banker Win, Player Win, Tie)
   * @param {Object} filters - Additional filters
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated results
   */
  async getResultsByType(resultType, filters = {}, pagination = {}) {
    try {
      const conditions = { ...filters, result: resultType };
      return await this.paginate(conditions, pagination);
    } catch (error) {
      throw new Error(`Failed to get results by type: ${error.message}`);
    }
  }

  /**
   * Get result statistics for analysis
   * @param {Object} filters - Filter conditions
   * @returns {Object} Result statistics
   */
  async getResultStatistics(filters = {}) {
    try {
      const { start_date, end_date, merchant_code, hall } = filters;
      let whereConditions = [];
      let params = [];

      // Join with game log for time filtering
      if (start_date || end_date || merchant_code || hall) {
        if (start_date) {
          whereConditions.push('gl.start_time >= ?');
          params.push(start_date);
        }

        if (end_date) {
          whereConditions.push('gl.start_time <= ?');
          params.push(end_date);
        }

        if (merchant_code) {
          whereConditions.push('gl.merchant_code = ?');
          params.push(merchant_code);
        }

        if (hall) {
          whereConditions.push('gl.hall = ?');
          params.push(hall);
        }
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
      const joinClause = whereConditions.length > 0 ?
        'FROM scanner_game_result gr INNER JOIN scanner_game_log gl ON gr.round_id = gl.round_id' :
        'FROM scanner_game_result gr';

      const query = `
        SELECT
          COUNT(*) as total_results,
          COUNT(CASE WHEN gr.result = 'Banker Win' THEN 1 END) as banker_wins,
          COUNT(CASE WHEN gr.result = 'Player Win' THEN 1 END) as player_wins,
          COUNT(CASE WHEN gr.result = 'Tie' THEN 1 END) as ties,
          AVG(gr.banker_points) as avg_banker_points,
          AVG(gr.player_points) as avg_player_points,
          COUNT(CASE WHEN gr.banker_points = 8 OR gr.banker_points = 9 THEN 1 END) as banker_naturals,
          COUNT(CASE WHEN gr.player_points = 8 OR gr.player_points = 9 THEN 1 END) as player_naturals
        ${joinClause}
        ${whereClause}
      `;

      const result = await this.executeRaw(query, params);
      const stats = result[0];

      // Calculate percentages
      const total = stats.total_results;
      return {
        ...stats,
        banker_win_rate: total > 0 ? (stats.banker_wins / total * 100).toFixed(2) : 0,
        player_win_rate: total > 0 ? (stats.player_wins / total * 100).toFixed(2) : 0,
        tie_rate: total > 0 ? (stats.ties / total * 100).toFixed(2) : 0,
        banker_natural_rate: total > 0 ? (stats.banker_naturals / total * 100).toFixed(2) : 0,
        player_natural_rate: total > 0 ? (stats.player_naturals / total * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new Error(`Failed to get result statistics: ${error.message}`);
    }
  }

  /**
   * Get card distribution analysis
   * @param {Object} filters - Filter conditions
   * @returns {Object} Card distribution statistics
   */
  async getCardDistribution(filters = {}) {
    try {
      const { start_date, end_date, merchant_code } = filters;
      let whereConditions = [];
      let params = [];

      if (start_date || end_date || merchant_code) {
        if (start_date) {
          whereConditions.push('gl.start_time >= ?');
          params.push(start_date);
        }

        if (end_date) {
          whereConditions.push('gl.start_time <= ?');
          params.push(end_date);
        }

        if (merchant_code) {
          whereConditions.push('gl.merchant_code = ?');
          params.push(merchant_code);
        }
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
      const joinClause = whereConditions.length > 0 ?
        'FROM scanner_game_result gr INNER JOIN scanner_game_log gl ON gr.round_id = gl.round_id' :
        'FROM scanner_game_result gr';

      const query = `
        SELECT
          COUNT(*) as total_games,
          AVG(JSON_LENGTH(gr.banker_cards)) as avg_banker_card_count,
          AVG(JSON_LENGTH(gr.player_cards)) as avg_player_card_count,
          COUNT(CASE WHEN JSON_LENGTH(gr.banker_cards) = 2 THEN 1 END) as banker_two_cards,
          COUNT(CASE WHEN JSON_LENGTH(gr.banker_cards) = 3 THEN 1 END) as banker_three_cards,
          COUNT(CASE WHEN JSON_LENGTH(gr.player_cards) = 2 THEN 1 END) as player_two_cards,
          COUNT(CASE WHEN JSON_LENGTH(gr.player_cards) = 3 THEN 1 END) as player_three_cards
        ${joinClause}
        ${whereClause}
      `;

      const result = await this.executeRaw(query, params);
      const stats = result[0];

      // Calculate percentages
      const total = stats.total_games;
      return {
        ...stats,
        banker_two_card_rate: total > 0 ? (stats.banker_two_cards / total * 100).toFixed(2) : 0,
        banker_three_card_rate: total > 0 ? (stats.banker_three_cards / total * 100).toFixed(2) : 0,
        player_two_card_rate: total > 0 ? (stats.player_two_cards / total * 100).toFixed(2) : 0,
        player_three_card_rate: total > 0 ? (stats.player_three_cards / total * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new Error(`Failed to get card distribution: ${error.message}`);
    }
  }

  /**
   * Get winning streaks analysis
   * @param {Object} filters - Filter conditions
   * @returns {Array} Winning streaks data
   */
  async getWinningStreaks(filters = {}) {
    try {
      const { merchant_code, hall, limit = 100 } = filters;
      let whereConditions = [];
      let params = [];

      if (merchant_code) {
        whereConditions.push('gl.merchant_code = ?');
        params.push(merchant_code);
      }

      if (hall) {
        whereConditions.push('gl.hall = ?');
        params.push(hall);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const query = `
        SELECT
          gr.round_id,
          gr.result,
          gl.start_time,
          gl.table_no,
          LAG(gr.result, 1) OVER (PARTITION BY gl.table_no ORDER BY gl.start_time) as prev_result,
          LAG(gr.result, 2) OVER (PARTITION BY gl.table_no ORDER BY gl.start_time) as prev_result_2,
          LAG(gr.result, 3) OVER (PARTITION BY gl.table_no ORDER BY gl.start_time) as prev_result_3,
          LAG(gr.result, 4) OVER (PARTITION BY gl.table_no ORDER BY gl.start_time) as prev_result_4
        FROM scanner_game_result gr
        INNER JOIN scanner_game_log gl ON gr.round_id = gl.round_id
        ${whereClause}
        ORDER BY gl.table_no, gl.start_time DESC
        LIMIT ?
      `;

      params.push(limit);
      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get winning streaks: ${error.message}`);
    }
  }

  /**
   * Get results with specific point combinations
   * @param {Number} bankerPoints - Banker points filter
   * @param {Number} playerPoints - Player points filter
   * @param {Object} options - Additional options
   * @returns {Array} Matching results
   */
  async getResultsByPoints(bankerPoints = null, playerPoints = null, options = {}) {
    try {
      const { limit = 50, includeGameDetails = false } = options;
      let whereConditions = [];
      let params = [];

      if (bankerPoints !== null) {
        whereConditions.push('gr.banker_points = ?');
        params.push(bankerPoints);
      }

      if (playerPoints !== null) {
        whereConditions.push('gr.player_points = ?');
        params.push(playerPoints);
      }

      if (whereConditions.length === 0) {
        throw new Error('At least one point filter must be provided');
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;
      const selectFields = includeGameDetails ?
        'gr.*, gl.start_time, gl.table_no, gl.merchant_code, gl.hall' :
        'gr.*';
      const joinClause = includeGameDetails ?
        'FROM scanner_game_result gr INNER JOIN scanner_game_log gl ON gr.round_id = gl.round_id' :
        'FROM scanner_game_result gr';

      const query = `
        SELECT ${selectFields}
        ${joinClause}
        ${whereClause}
        ORDER BY gr.round_id DESC
        LIMIT ?
      `;

      params.push(limit);
      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get results by points: ${error.message}`);
    }
  }

  /**
   * Get natural wins (8 or 9 points)
   * @param {Object} filters - Filter conditions
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated natural wins
   */
  async getNaturalWins(filters = {}, pagination = {}) {
    try {
      const { start_date, end_date, merchant_code } = filters;
      let whereConditions = ['(gr.banker_points = 8 OR gr.banker_points = 9 OR gr.player_points = 8 OR gr.player_points = 9)'];
      let params = [];

      if (start_date || end_date || merchant_code) {
        if (start_date) {
          whereConditions.push('gl.start_time >= ?');
          params.push(start_date);
        }

        if (end_date) {
          whereConditions.push('gl.start_time <= ?');
          params.push(end_date);
        }

        if (merchant_code) {
          whereConditions.push('gl.merchant_code = ?');
          params.push(merchant_code);
        }
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;
      const joinClause = whereConditions.length > 1 ?
        'FROM scanner_game_result gr INNER JOIN scanner_game_log gl ON gr.round_id = gl.round_id' :
        'FROM scanner_game_result gr';

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        ${joinClause}
        ${whereClause}
      `;

      const countResult = await this.executeRaw(countQuery, params);
      const total = countResult[0].total;

      // Get paginated data
      const {
        page = 1,
        limit = 20,
        orderBy = 'round_id',
        orderDirection = 'DESC'
      } = pagination;

      const offset = (page - 1) * limit;

      const dataQuery = `
        SELECT
          gr.*,
          ${whereConditions.length > 1 ? 'gl.start_time, gl.table_no, gl.merchant_code' : ''}
        ${joinClause}
        ${whereClause}
        ORDER BY gr.${orderBy} ${orderDirection}
        LIMIT ? OFFSET ?
      `;

      const dataParams = [...params, limit, offset];
      const data = await this.executeRaw(dataQuery, dataParams);

      return {
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      throw new Error(`Failed to get natural wins: ${error.message}`);
    }
  }

  /**
   * Get card pattern analysis
   * @param {Object} options - Analysis options
   * @returns {Object} Card pattern statistics
   */
  async getCardPatterns(options = {}) {
    try {
      const { limit = 1000 } = options;

      const query = `
        SELECT
          gr.banker_cards,
          gr.player_cards,
          gr.banker_points,
          gr.player_points,
          gr.result,
          COUNT(*) as frequency
        FROM scanner_game_result gr
        WHERE gr.banker_cards IS NOT NULL AND gr.player_cards IS NOT NULL
        GROUP BY
          JSON_EXTRACT(gr.banker_cards, '$'),
          JSON_EXTRACT(gr.player_cards, '$'),
          gr.banker_points,
          gr.player_points,
          gr.result
        ORDER BY frequency DESC
        LIMIT ?
      `;

      return await this.executeRaw(query, [limit]);
    } catch (error) {
      throw new Error(`Failed to get card patterns: ${error.message}`);
    }
  }

  /**
   * Create result with validation
   * @param {Object} resultData - Result data
   * @returns {Object} Created result
   */
  async createResult(resultData) {
    try {
      // Additional validation for card data
      if (resultData.banker_cards && Array.isArray(resultData.banker_cards)) {
        if (resultData.banker_cards.length < 2 || resultData.banker_cards.length > 3) {
          throw new Error('Banker must have 2 or 3 cards');
        }
      }

      if (resultData.player_cards && Array.isArray(resultData.player_cards)) {
        if (resultData.player_cards.length < 2 || resultData.player_cards.length > 3) {
          throw new Error('Player must have 2 or 3 cards');
        }
      }

      // Validate points are within valid range
      if (resultData.banker_points !== undefined && (resultData.banker_points < 0 || resultData.banker_points > 9)) {
        throw new Error('Banker points must be between 0 and 9');
      }

      if (resultData.player_points !== undefined && (resultData.player_points < 0 || resultData.player_points > 9)) {
        throw new Error('Player points must be between 0 and 9');
      }

      return await this.create(resultData);
    } catch (error) {
      throw new Error(`Failed to create result: ${error.message}`);
    }
  }

  /**
   * Get recent results for live updates
   * @param {Number} minutes - Minutes to look back
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Array} Recent results
   */
  async getRecentResults(minutes = 30, merchantCode = null) {
    try {
      let whereConditions = ['gl.start_time >= DATE_SUB(NOW(), INTERVAL ? MINUTE)'];
      let params = [minutes];

      if (merchantCode) {
        whereConditions.push('gl.merchant_code = ?');
        params.push(merchantCode);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          gr.*,
          gl.start_time,
          gl.table_no,
          gl.merchant_code,
          gl.hall
        FROM scanner_game_result gr
        INNER JOIN scanner_game_log gl ON gr.round_id = gl.round_id
        ${whereClause}
        ORDER BY gl.start_time DESC
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get recent results: ${error.message}`);
    }
  }
}

module.exports = ScannerGameResultDAO;