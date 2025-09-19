/**
 * ScannerGameLog Model
 * Represents the main game log table for scanner database
 */

const BaseModel = require('./BaseModel');
const Joi = require('joi');

class ScannerGameLog extends BaseModel {
  constructor() {
    super('scanner_game_log', ScannerGameLog.getSchema());
  }

  /**
   * Get Joi validation schema
   * @returns {Object} Joi schema
   */
  static getSchema() {
    return Joi.object({
      round_id: Joi.string().max(255).required(),
      shoe_id: Joi.string().max(255).required(),
      merchant_code: Joi.string().max(100).required(),
      hall: Joi.string().max(100).required(),
      table_no: Joi.string().max(50).required(),
      state_sequence: Joi.string().max(255).required().description('State sequence like S->P->D->I->G'),
      start_time: Joi.date().required(),
      end_time: Joi.date().allow(null),
      duration: Joi.number().integer().min(0).allow(null).description('Duration in seconds'),
      push_domain: Joi.string().max(255).allow(null),
      has_error: Joi.boolean().default(false),
      error_message: Joi.string().max(1000).allow(null),
      total_bets: Joi.number().precision(2).min(0).allow(null),
      max_payout: Joi.number().precision(2).min(0).allow(null),
      player_count: Joi.number().integer().min(0).allow(null),
      is_completed: Joi.boolean().default(false),
      created_at: Joi.date().default(() => new Date()),
      updated_at: Joi.date().default(() => new Date())
    });
  }

  /**
   * Override primary key
   * @returns {String} Primary key field name
   */
  getPrimaryKey() {
    return 'round_id';
  }

  /**
   * Override datetime fields check
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if datetime field
   */
  _isDateTimeField(fieldName) {
    const dateTimeFields = ['start_time', 'end_time', 'created_at', 'updated_at'];
    return dateTimeFields.includes(fieldName);
  }

  /**
   * Get game by round ID with additional details
   * @param {String} roundId - Round ID
   * @returns {Object|null} Game details with related data
   */
  async getGameDetails(roundId) {
    const query = `
      SELECT
        gl.*,
        gr.result,
        gr.banker_cards,
        gr.player_cards,
        gr.banker_points,
        gr.player_points,
        cs.total_rounds as shoe_total_rounds,
        cs.banker_wins as shoe_banker_wins,
        cs.player_wins as shoe_player_wins,
        cs.ties as shoe_ties
      FROM scanner_game_log gl
      LEFT JOIN scanner_game_result gr ON gl.round_id = gr.round_id
      LEFT JOIN scanner_card_shoe cs ON gl.shoe_id = cs.shoe_id
      WHERE gl.round_id = ?
      LIMIT 1
    `;

    const result = await this.executeRaw(query, [roundId]);
    return result.length > 0 ? result[0] : null;
  }

  /**
   * Get games list with filters and pagination
   * @param {Object} filters - Filter conditions
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated games list with metadata
   */
  async getGamesList(filters = {}, pagination = {}) {
    const {
      merchant_code,
      hall,
      table_no,
      shoe_id,
      result_type,
      start_date,
      end_date,
      has_error
    } = filters;

    const {
      page = 1,
      limit = 20,
      orderBy = 'start_time',
      orderDirection = 'DESC'
    } = pagination;

    const offset = (page - 1) * limit;
    let whereConditions = [];
    let params = [];

    // Build WHERE conditions
    if (merchant_code) {
      whereConditions.push('gl.merchant_code = ?');
      params.push(merchant_code);
    }

    if (hall) {
      whereConditions.push('gl.hall = ?');
      params.push(hall);
    }

    if (table_no) {
      whereConditions.push('gl.table_no = ?');
      params.push(table_no);
    }

    if (shoe_id) {
      whereConditions.push('gl.shoe_id = ?');
      params.push(shoe_id);
    }

    if (result_type) {
      whereConditions.push('gr.result = ?');
      params.push(result_type);
    }

    if (start_date) {
      whereConditions.push('gl.start_time >= ?');
      params.push(start_date);
    }

    if (end_date) {
      whereConditions.push('gl.start_time <= ?');
      params.push(end_date);
    }

    if (typeof has_error === 'boolean') {
      whereConditions.push('gl.has_error = ?');
      params.push(has_error);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM scanner_game_log gl
      LEFT JOIN scanner_game_result gr ON gl.round_id = gr.round_id
      ${whereClause}
    `;

    const countResult = await this.executeRaw(countQuery, params);
    const total = countResult[0].total;

    // Get paginated data
    const dataQuery = `
      SELECT
        gl.*,
        gr.result,
        gr.banker_points,
        gr.player_points
      FROM scanner_game_log gl
      LEFT JOIN scanner_game_result gr ON gl.round_id = gr.round_id
      ${whereClause}
      ORDER BY gl.${orderBy} ${orderDirection}
      LIMIT ? OFFSET ?
    `;

    const dataParams = [...params, limit, offset];
    const games = await this.executeRaw(dataQuery, dataParams);

    return {
      data: games,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    };
  }

  /**
   * Get game statistics for a date range
   * @param {Object} dateRange - Date range filters
   * @returns {Object} Game statistics
   */
  async getGameStats(dateRange = {}) {
    const { start_date, end_date, merchant_code, hall } = dateRange;

    let whereConditions = ['gl.is_completed = true'];
    let params = [];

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

    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    const query = `
      SELECT
        COUNT(*) as total_games,
        COUNT(CASE WHEN gl.has_error = true THEN 1 END) as games_with_errors,
        COUNT(CASE WHEN gr.result = 'Banker Win' THEN 1 END) as banker_wins,
        COUNT(CASE WHEN gr.result = 'Player Win' THEN 1 END) as player_wins,
        COUNT(CASE WHEN gr.result = 'Tie' THEN 1 END) as ties,
        AVG(gl.duration) as avg_duration,
        MIN(gl.start_time) as earliest_game,
        MAX(gl.start_time) as latest_game,
        COUNT(DISTINCT gl.shoe_id) as unique_shoes,
        COUNT(DISTINCT gl.table_no) as unique_tables
      FROM scanner_game_log gl
      LEFT JOIN scanner_game_result gr ON gl.round_id = gr.round_id
      ${whereClause}
    `;

    const result = await this.executeRaw(query, params);
    const stats = result[0];

    // Calculate percentages
    const totalGames = stats.total_games;
    return {
      ...stats,
      error_rate: totalGames > 0 ? (stats.games_with_errors / totalGames * 100).toFixed(2) : 0,
      banker_win_rate: totalGames > 0 ? (stats.banker_wins / totalGames * 100).toFixed(2) : 0,
      player_win_rate: totalGames > 0 ? (stats.player_wins / totalGames * 100).toFixed(2) : 0,
      tie_rate: totalGames > 0 ? (stats.ties / totalGames * 100).toFixed(2) : 0
    };
  }

  /**
   * Get games by shoe ID
   * @param {String} shoeId - Shoe ID
   * @param {Object} options - Query options
   * @returns {Array} Games in the shoe
   */
  async getGamesByShoe(shoeId, options = {}) {
    const { includeResults = false, orderBy = 'start_time', orderDirection = 'ASC' } = options;

    let query = `
      SELECT gl.*
      ${includeResults ? ', gr.result, gr.banker_points, gr.player_points' : ''}
      FROM scanner_game_log gl
      ${includeResults ? 'LEFT JOIN scanner_game_result gr ON gl.round_id = gr.round_id' : ''}
      WHERE gl.shoe_id = ?
      ORDER BY gl.${orderBy} ${orderDirection}
    `;

    return await this.executeRaw(query, [shoeId]);
  }

  /**
   * Get incomplete games (for monitoring)
   * @param {Number} timeoutMinutes - Minutes after which a game is considered stuck
   * @returns {Array} Incomplete games
   */
  async getIncompleteGames(timeoutMinutes = 30) {
    const query = `
      SELECT *
      FROM scanner_game_log
      WHERE is_completed = false
        AND start_time < DATE_SUB(NOW(), INTERVAL ? MINUTE)
      ORDER BY start_time ASC
    `;

    return await this.executeRaw(query, [timeoutMinutes]);
  }

  /**
   * Mark game as completed
   * @param {String} roundId - Round ID
   * @param {Object} completionData - Completion data
   * @returns {Object} Updated game
   */
  async markCompleted(roundId, completionData = {}) {
    const updateData = {
      is_completed: true,
      end_time: completionData.end_time || new Date(),
      updated_at: new Date(),
      ...completionData
    };

    // Calculate duration if both start and end times are available
    const game = await this.findById(roundId);
    if (game && updateData.end_time) {
      const startTime = new Date(game.start_time);
      const endTime = new Date(updateData.end_time);
      updateData.duration = Math.round((endTime - startTime) / 1000);
    }

    return await this.update(roundId, updateData);
  }
}

module.exports = ScannerGameLog;