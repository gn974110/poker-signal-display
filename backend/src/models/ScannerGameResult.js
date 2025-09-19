/**
 * ScannerGameResult Model
 * Represents game results table for scanner database
 */

const BaseModel = require('./BaseModel');
const Joi = require('joi');

class ScannerGameResult extends BaseModel {
  constructor() {
    super('scanner_game_result', ScannerGameResult.getSchema());
  }

  /**
   * Get Joi validation schema
   * @returns {Object} Joi schema
   */
  static getSchema() {
    return Joi.object({
      round_id: Joi.string().max(255).required(),
      result: Joi.string().valid('Banker Win', 'Player Win', 'Tie').required(),
      banker_cards: Joi.array().items(
        Joi.object({
          suit: Joi.string().valid('Hearts', 'Diamonds', 'Clubs', 'Spades').required(),
          rank: Joi.string().valid('A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K').required(),
          value: Joi.number().integer().min(0).max(10).required()
        })
      ).min(2).max(3).required(),
      player_cards: Joi.array().items(
        Joi.object({
          suit: Joi.string().valid('Hearts', 'Diamonds', 'Clubs', 'Spades').required(),
          rank: Joi.string().valid('A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K').required(),
          value: Joi.number().integer().min(0).max(10).required()
        })
      ).min(2).max(3).required(),
      banker_points: Joi.number().integer().min(0).max(9).required(),
      player_points: Joi.number().integer().min(0).max(9).required(),
      banker_natural: Joi.boolean().default(false),
      player_natural: Joi.boolean().default(false),
      banker_third_card: Joi.object({
        suit: Joi.string().valid('Hearts', 'Diamonds', 'Clubs', 'Spades'),
        rank: Joi.string().valid('A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'),
        value: Joi.number().integer().min(0).max(10)
      }).allow(null),
      player_third_card: Joi.object({
        suit: Joi.string().valid('Hearts', 'Diamonds', 'Clubs', 'Spades'),
        rank: Joi.string().valid('A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'),
        value: Joi.number().integer().min(0).max(10)
      }).allow(null),
      total_cards_dealt: Joi.number().integer().min(4).max(6).required(),
      game_duration: Joi.number().integer().min(0).allow(null).description('Game duration in seconds'),
      side_bets: Joi.object({
        banker_pair: Joi.boolean(),
        player_pair: Joi.boolean(),
        perfect_pair: Joi.boolean(),
        big: Joi.boolean(),
        small: Joi.boolean()
      }).allow(null),
      commission_rate: Joi.number().precision(4).min(0).max(1).default(0.05),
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
   * Override JSON fields check
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if JSON field
   */
  _isJsonField(fieldName) {
    const jsonFields = ['banker_cards', 'player_cards', 'banker_third_card', 'player_third_card', 'side_bets'];
    return jsonFields.includes(fieldName);
  }

  /**
   * Override datetime fields check
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if datetime field
   */
  _isDateTimeField(fieldName) {
    const dateTimeFields = ['created_at', 'updated_at'];
    return dateTimeFields.includes(fieldName);
  }

  /**
   * Get all result types
   * @returns {Array} Available result types
   */
  static getResultTypes() {
    return ['Banker Win', 'Player Win', 'Tie'];
  }

  /**
   * Calculate points from cards
   * @param {Array} cards - Array of card objects
   * @returns {Number} Total points (0-9)
   */
  static calculatePoints(cards) {
    if (!Array.isArray(cards) || cards.length === 0) {
      return 0;
    }

    const total = cards.reduce((sum, card) => sum + (card.value || 0), 0);
    return total % 10;
  }

  /**
   * Validate card structure
   * @param {Object} card - Card object
   * @returns {Boolean} True if valid card
   */
  static isValidCard(card) {
    const suits = ['Hearts', 'Diamonds', 'Clubs', 'Spades'];
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

    return card &&
           typeof card === 'object' &&
           suits.includes(card.suit) &&
           ranks.includes(card.rank) &&
           typeof card.value === 'number' &&
           card.value >= 0 &&
           card.value <= 10;
  }

  /**
   * Get game result with full details
   * @param {String} roundId - Round ID
   * @returns {Object|null} Full game result
   */
  async getFullResult(roundId) {
    const query = `
      SELECT
        gr.*,
        gl.start_time,
        gl.end_time,
        gl.duration as game_duration,
        gl.merchant_code,
        gl.hall,
        gl.table_no,
        gl.shoe_id
      FROM scanner_game_result gr
      INNER JOIN scanner_game_log gl ON gr.round_id = gl.round_id
      WHERE gr.round_id = ?
      LIMIT 1
    `;

    const result = await this.executeRaw(query, [roundId]);
    return result.length > 0 ? result[0] : null;
  }

  /**
   * Get result statistics for a date range
   * @param {Object} filters - Filter conditions
   * @returns {Object} Result statistics
   */
  async getResultStats(filters = {}) {
    const { start_date, end_date, merchant_code, hall, table_no } = filters;

    let whereConditions = [];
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

    if (table_no) {
      whereConditions.push('gl.table_no = ?');
      params.push(table_no);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT
        COUNT(*) as total_games,
        COUNT(CASE WHEN gr.result = 'Banker Win' THEN 1 END) as banker_wins,
        COUNT(CASE WHEN gr.result = 'Player Win' THEN 1 END) as player_wins,
        COUNT(CASE WHEN gr.result = 'Tie' THEN 1 END) as ties,
        AVG(gr.banker_points) as avg_banker_points,
        AVG(gr.player_points) as avg_player_points,
        COUNT(CASE WHEN gr.banker_natural = true THEN 1 END) as banker_naturals,
        COUNT(CASE WHEN gr.player_natural = true THEN 1 END) as player_naturals,
        AVG(gr.total_cards_dealt) as avg_cards_dealt,
        COUNT(CASE WHEN gr.total_cards_dealt = 4 THEN 1 END) as four_card_games,
        COUNT(CASE WHEN gr.total_cards_dealt = 5 THEN 1 END) as five_card_games,
        COUNT(CASE WHEN gr.total_cards_dealt = 6 THEN 1 END) as six_card_games
      FROM scanner_game_result gr
      INNER JOIN scanner_game_log gl ON gr.round_id = gl.round_id
      ${whereClause}
    `;

    const result = await this.executeRaw(query, params);
    const stats = result[0];

    // Calculate percentages
    const totalGames = stats.total_games;
    return {
      ...stats,
      banker_win_rate: totalGames > 0 ? (stats.banker_wins / totalGames * 100).toFixed(2) : 0,
      player_win_rate: totalGames > 0 ? (stats.player_wins / totalGames * 100).toFixed(2) : 0,
      tie_rate: totalGames > 0 ? (stats.ties / totalGames * 100).toFixed(2) : 0,
      natural_rate: totalGames > 0 ? ((stats.banker_naturals + stats.player_naturals) / totalGames * 100).toFixed(2) : 0
    };
  }

  /**
   * Get recent results for pattern analysis
   * @param {Object} filters - Filter conditions
   * @param {Number} limit - Number of recent results
   * @returns {Array} Recent results
   */
  async getRecentResults(filters = {}, limit = 50) {
    const { merchant_code, hall, table_no, shoe_id } = filters;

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

    if (table_no) {
      whereConditions.push('gl.table_no = ?');
      params.push(table_no);
    }

    if (shoe_id) {
      whereConditions.push('gl.shoe_id = ?');
      params.push(shoe_id);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT
        gr.round_id,
        gr.result,
        gr.banker_points,
        gr.player_points,
        gr.banker_natural,
        gr.player_natural,
        gl.start_time,
        gl.shoe_id,
        gl.table_no
      FROM scanner_game_result gr
      INNER JOIN scanner_game_log gl ON gr.round_id = gl.round_id
      ${whereClause}
      ORDER BY gl.start_time DESC
      LIMIT ?
    `;

    params.push(limit);
    return await this.executeRaw(query, params);
  }

  /**
   * Get results by pattern (for streak analysis)
   * @param {String} pattern - Pattern to search (e.g., 'BBB' for three banker wins)
   * @param {Object} filters - Filter conditions
   * @returns {Array} Matching patterns
   */
  async getResultPattern(pattern, filters = {}) {
    if (!pattern || pattern.length === 0) {
      return [];
    }

    // Convert pattern to SQL LIKE pattern
    const sqlPattern = pattern
      .replace(/B/g, 'Banker Win')
      .replace(/P/g, 'Player Win')
      .replace(/T/g, 'Tie');

    // This is a simplified version - a more complex implementation
    // would use window functions or stored procedures
    const recentResults = await this.getRecentResults(filters, 100);

    // Analyze patterns in JavaScript (could be optimized with SQL)
    const matches = [];
    const patternLength = pattern.length;

    for (let i = 0; i <= recentResults.length - patternLength; i++) {
      const sequence = recentResults.slice(i, i + patternLength);
      const sequencePattern = sequence.map(r => {
        if (r.result === 'Banker Win') return 'B';
        if (r.result === 'Player Win') return 'P';
        return 'T';
      }).join('');

      if (sequencePattern === pattern) {
        matches.push({
          start_round: sequence[0].round_id,
          end_round: sequence[patternLength - 1].round_id,
          start_time: sequence[0].start_time,
          sequence: sequence
        });
      }
    }

    return matches;
  }

  /**
   * Validate and create game result with automatic calculations
   * @param {Object} data - Result data
   * @returns {Object} Created result
   */
  async createWithValidation(data) {
    // Auto-calculate points if not provided
    if (data.banker_cards && !data.banker_points) {
      data.banker_points = ScannerGameResult.calculatePoints(data.banker_cards);
    }

    if (data.player_cards && !data.player_points) {
      data.player_points = ScannerGameResult.calculatePoints(data.player_cards);
    }

    // Auto-detect naturals
    if (data.banker_cards && data.banker_cards.length === 2) {
      data.banker_natural = data.banker_points >= 8;
    }

    if (data.player_cards && data.player_cards.length === 2) {
      data.player_natural = data.player_points >= 8;
    }

    // Count total cards
    data.total_cards_dealt = (data.banker_cards?.length || 0) + (data.player_cards?.length || 0);

    // Determine result if not provided
    if (!data.result) {
      if (data.banker_points > data.player_points) {
        data.result = 'Banker Win';
      } else if (data.player_points > data.banker_points) {
        data.result = 'Player Win';
      } else {
        data.result = 'Tie';
      }
    }

    return await this.create(data);
  }
}

module.exports = ScannerGameResult;