/**
 * ScannerCardShoe Model
 * Represents card shoe status table for scanner database
 */

const BaseModel = require('./BaseModel');
const Joi = require('joi');

class ScannerCardShoe extends BaseModel {
  constructor() {
    super('scanner_card_shoe', ScannerCardShoe.getSchema());
  }

  /**
   * Get Joi validation schema
   * @returns {Object} Joi schema
   */
  static getSchema() {
    return Joi.object({
      shoe_id: Joi.string().max(255).required(),
      merchant_code: Joi.string().max(100).required(),
      hall: Joi.string().max(100).required(),
      table_no: Joi.string().max(50).required(),
      shoe_start_time: Joi.date().required(),
      shoe_end_time: Joi.date().allow(null),
      total_rounds: Joi.number().integer().min(0).default(0),
      completed_rounds: Joi.number().integer().min(0).default(0),
      banker_wins: Joi.number().integer().min(0).default(0),
      player_wins: Joi.number().integer().min(0).default(0),
      ties: Joi.number().integer().min(0).default(0),
      total_cards_used: Joi.number().integer().min(0).default(0),
      estimated_cards_remaining: Joi.number().integer().min(0).allow(null),
      avg_latency: Joi.number().min(0).allow(null).description('Average API latency in ms'),
      max_latency: Joi.number().min(0).allow(null).description('Maximum API latency in ms'),
      error_count: Joi.number().integer().min(0).default(0),
      push_success_rate: Joi.number().min(0).max(100).allow(null).description('Push success rate percentage'),
      last_game_time: Joi.date().allow(null),
      is_active: Joi.boolean().default(true),
      status: Joi.string().valid('active', 'completed', 'error', 'paused').default('active'),
      deck_count: Joi.number().integer().min(1).max(8).default(8).description('Number of decks in shoe'),
      cards_per_deck: Joi.number().integer().default(52),
      cut_card_position: Joi.number().integer().min(1).allow(null).description('Position of cut card'),
      shuffle_type: Joi.string().valid('manual', 'machine', 'automatic').default('machine'),
      dealer_id: Joi.string().max(100).allow(null),
      supervisor_id: Joi.string().max(100).allow(null),
      notes: Joi.string().max(1000).allow(null),
      created_at: Joi.date().default(() => new Date()),
      updated_at: Joi.date().default(() => new Date())
    });
  }

  /**
   * Get available shoe statuses
   * @returns {Object} Status codes and descriptions
   */
  static getShoeStatuses() {
    return {
      'active': 'Shoe is currently active and in use',
      'completed': 'Shoe has been completed normally',
      'error': 'Shoe encountered errors and was stopped',
      'paused': 'Shoe is temporarily paused'
    };
  }

  /**
   * Override primary key
   * @returns {String} Primary key field name
   */
  getPrimaryKey() {
    return 'shoe_id';
  }

  /**
   * Override datetime fields check
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if datetime field
   */
  _isDateTimeField(fieldName) {
    const dateTimeFields = ['shoe_start_time', 'shoe_end_time', 'last_game_time', 'created_at', 'updated_at'];
    return dateTimeFields.includes(fieldName);
  }

  /**
   * Get shoe statistics
   * @param {String} shoeId - Shoe ID
   * @returns {Object|null} Comprehensive shoe statistics
   */
  async getShoeStats(shoeId) {
    const query = `
      SELECT
        cs.*,
        COUNT(gl.round_id) as actual_games_count,
        AVG(gl.duration) as avg_game_duration,
        MIN(gl.start_time) as first_game_time,
        MAX(gl.start_time) as last_actual_game_time,
        COUNT(CASE WHEN gl.has_error = true THEN 1 END) as games_with_errors,
        AVG(am.latency) as actual_avg_latency,
        MAX(am.latency) as actual_max_latency,
        COUNT(CASE WHEN am.is_success = false THEN 1 END) as api_failures
      FROM scanner_card_shoe cs
      LEFT JOIN scanner_game_log gl ON cs.shoe_id = gl.shoe_id
      LEFT JOIN scanner_api_monitor am ON gl.round_id = am.round_id
      WHERE cs.shoe_id = ?
      GROUP BY cs.shoe_id
    `;

    const result = await this.executeRaw(query, [shoeId]);
    if (result.length === 0) return null;

    const stats = result[0];

    // Calculate additional metrics
    const totalGames = stats.total_rounds;
    const winRates = {
      banker_rate: totalGames > 0 ? (stats.banker_wins / totalGames * 100).toFixed(2) : 0,
      player_rate: totalGames > 0 ? (stats.player_wins / totalGames * 100).toFixed(2) : 0,
      tie_rate: totalGames > 0 ? (stats.ties / totalGames * 100).toFixed(2) : 0
    };

    // Calculate shoe duration
    let shoeDuration = null;
    if (stats.shoe_start_time) {
      const endTime = stats.shoe_end_time || new Date();
      shoeDuration = Math.round((new Date(endTime) - new Date(stats.shoe_start_time)) / 60000); // minutes
    }

    return {
      ...stats,
      ...winRates,
      shoe_duration_minutes: shoeDuration,
      completion_rate: stats.total_rounds > 0 ? (stats.completed_rounds / stats.total_rounds * 100).toFixed(2) : 0,
      error_rate: totalGames > 0 ? (stats.games_with_errors / totalGames * 100).toFixed(2) : 0
    };
  }

  /**
   * Get active shoes
   * @param {Object} filters - Filter conditions
   * @returns {Array} Active shoes
   */
  async getActiveShoes(filters = {}) {
    const { merchant_code, hall, table_no } = filters;

    let whereConditions = ['is_active = true', 'status = "active"'];
    let params = [];

    if (merchant_code) {
      whereConditions.push('merchant_code = ?');
      params.push(merchant_code);
    }

    if (hall) {
      whereConditions.push('hall = ?');
      params.push(hall);
    }

    if (table_no) {
      whereConditions.push('table_no = ?');
      params.push(table_no);
    }

    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    const query = `
      SELECT
        *,
        TIMESTAMPDIFF(MINUTE, shoe_start_time, NOW()) as active_duration_minutes,
        CASE
          WHEN estimated_cards_remaining IS NOT NULL AND estimated_cards_remaining < 50 THEN 'ending_soon'
          WHEN total_rounds > 50 THEN 'mature'
          ELSE 'fresh'
        END as shoe_phase
      FROM scanner_card_shoe
      ${whereClause}
      ORDER BY shoe_start_time DESC
    `;

    return await this.executeRaw(query, params);
  }

  /**
   * Get shoe performance metrics
   * @param {Object} filters - Filter conditions
   * @returns {Array} Performance metrics by shoe
   */
  async getShoePerformanceMetrics(filters = {}) {
    const { start_date, end_date, merchant_code, hall } = filters;

    let whereConditions = [];
    let params = [];

    if (start_date) {
      whereConditions.push('shoe_start_time >= ?');
      params.push(start_date);
    }

    if (end_date) {
      whereConditions.push('shoe_start_time <= ?');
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
        shoe_id,
        merchant_code,
        hall,
        table_no,
        total_rounds,
        banker_wins,
        player_wins,
        ties,
        avg_latency,
        error_count,
        push_success_rate,
        TIMESTAMPDIFF(MINUTE, shoe_start_time, COALESCE(shoe_end_time, NOW())) as duration_minutes,
        total_rounds / NULLIF(TIMESTAMPDIFF(HOUR, shoe_start_time, COALESCE(shoe_end_time, NOW())), 0) as games_per_hour,
        status,
        shoe_start_time,
        shoe_end_time
      FROM scanner_card_shoe
      ${whereClause}
      ORDER BY shoe_start_time DESC
    `;

    const result = await this.executeRaw(query, params);

    return result.map(shoe => {
      const totalGames = shoe.total_rounds;
      return {
        ...shoe,
        banker_win_rate: totalGames > 0 ? (shoe.banker_wins / totalGames * 100).toFixed(2) : 0,
        player_win_rate: totalGames > 0 ? (shoe.player_wins / totalGames * 100).toFixed(2) : 0,
        tie_rate: totalGames > 0 ? (shoe.ties / totalGames * 100).toFixed(2) : 0,
        error_rate: totalGames > 0 ? (shoe.error_count / totalGames * 100).toFixed(2) : 0
      };
    });
  }

  /**
   * Get aggregate statistics for multiple shoes
   * @param {Object} filters - Filter conditions
   * @returns {Object} Aggregate statistics
   */
  async getAggregateStats(filters = {}) {
    const { start_date, end_date, merchant_code, hall, status } = filters;

    let whereConditions = [];
    let params = [];

    if (start_date) {
      whereConditions.push('shoe_start_time >= ?');
      params.push(start_date);
    }

    if (end_date) {
      whereConditions.push('shoe_start_time <= ?');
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

    if (status) {
      whereConditions.push('status = ?');
      params.push(status);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT
        COUNT(*) as total_shoes,
        SUM(total_rounds) as total_games,
        SUM(banker_wins) as total_banker_wins,
        SUM(player_wins) as total_player_wins,
        SUM(ties) as total_ties,
        AVG(avg_latency) as overall_avg_latency,
        AVG(push_success_rate) as overall_push_success_rate,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_shoes,
        COUNT(CASE WHEN status = 'error' THEN 1 END) as error_shoes,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active_shoes,
        AVG(total_rounds) as avg_games_per_shoe,
        MIN(shoe_start_time) as earliest_shoe,
        MAX(shoe_start_time) as latest_shoe
      FROM scanner_card_shoe
      ${whereClause}
    `;

    const result = await this.executeRaw(query, params);
    const stats = result[0];

    // Calculate percentages
    const totalGames = stats.total_games;
    const totalShoes = stats.total_shoes;

    return {
      ...stats,
      overall_banker_rate: totalGames > 0 ? (stats.total_banker_wins / totalGames * 100).toFixed(2) : 0,
      overall_player_rate: totalGames > 0 ? (stats.total_player_wins / totalGames * 100).toFixed(2) : 0,
      overall_tie_rate: totalGames > 0 ? (stats.total_ties / totalGames * 100).toFixed(2) : 0,
      completion_rate: totalShoes > 0 ? (stats.completed_shoes / totalShoes * 100).toFixed(2) : 0,
      error_rate: totalShoes > 0 ? (stats.error_shoes / totalShoes * 100).toFixed(2) : 0
    };
  }

  /**
   * Update shoe statistics after a game
   * @param {String} shoeId - Shoe ID
   * @param {Object} gameData - Game data to update
   * @returns {Object} Updated shoe
   */
  async updateAfterGame(shoeId, gameData) {
    const {
      result,
      cards_used = 0,
      game_latency = null,
      had_error = false,
      push_success = true
    } = gameData;

    // Get current shoe data
    const currentShoe = await this.findById(shoeId);
    if (!currentShoe) {
      throw new Error(`Shoe ${shoeId} not found`);
    }

    // Calculate new statistics
    const updateData = {
      total_rounds: currentShoe.total_rounds + 1,
      completed_rounds: currentShoe.completed_rounds + (result ? 1 : 0),
      total_cards_used: currentShoe.total_cards_used + cards_used,
      last_game_time: new Date(),
      updated_at: new Date()
    };

    // Update win counts
    if (result === 'Banker Win') {
      updateData.banker_wins = currentShoe.banker_wins + 1;
    } else if (result === 'Player Win') {
      updateData.player_wins = currentShoe.player_wins + 1;
    } else if (result === 'Tie') {
      updateData.ties = currentShoe.ties + 1;
    }

    // Update error count
    if (had_error) {
      updateData.error_count = currentShoe.error_count + 1;
    }

    // Update latency statistics
    if (game_latency !== null) {
      if (currentShoe.avg_latency === null) {
        updateData.avg_latency = game_latency;
      } else {
        updateData.avg_latency = (currentShoe.avg_latency + game_latency) / 2;
      }

      if (currentShoe.max_latency === null || game_latency > currentShoe.max_latency) {
        updateData.max_latency = game_latency;
      }
    }

    // Update push success rate (simple moving average)
    if (currentShoe.push_success_rate === null) {
      updateData.push_success_rate = push_success ? 100 : 0;
    } else {
      const totalGames = currentShoe.total_rounds + 1;
      const successCount = Math.round(currentShoe.push_success_rate * currentShoe.total_rounds / 100) + (push_success ? 1 : 0);
      updateData.push_success_rate = (successCount / totalGames * 100).toFixed(2);
    }

    // Estimate remaining cards
    const totalCards = currentShoe.deck_count * currentShoe.cards_per_deck;
    updateData.estimated_cards_remaining = totalCards - updateData.total_cards_used;

    // Check if shoe should be marked as completed
    if (updateData.estimated_cards_remaining <= (currentShoe.cut_card_position || 50)) {
      updateData.status = 'completed';
      updateData.is_active = false;
      updateData.shoe_end_time = new Date();
    }

    return await this.update(shoeId, updateData);
  }

  /**
   * Get shoes nearing completion
   * @param {Number} cardThreshold - Number of cards remaining threshold
   * @returns {Array} Shoes nearing completion
   */
  async getShoesNearingCompletion(cardThreshold = 50) {
    const query = `
      SELECT
        *,
        TIMESTAMPDIFF(MINUTE, shoe_start_time, NOW()) as active_duration_minutes
      FROM scanner_card_shoe
      WHERE is_active = true
        AND status = 'active'
        AND estimated_cards_remaining IS NOT NULL
        AND estimated_cards_remaining <= ?
      ORDER BY estimated_cards_remaining ASC
    `;

    return await this.executeRaw(query, [cardThreshold]);
  }

  /**
   * Create new shoe with default settings
   * @param {Object} shoeData - Shoe creation data
   * @returns {Object} Created shoe
   */
  async createNewShoe(shoeData) {
    const defaultData = {
      deck_count: 8,
      cards_per_deck: 52,
      cut_card_position: 52, // One deck from the end
      shuffle_type: 'machine',
      status: 'active',
      is_active: true,
      shoe_start_time: new Date(),
      total_rounds: 0,
      completed_rounds: 0,
      banker_wins: 0,
      player_wins: 0,
      ties: 0,
      total_cards_used: 0,
      error_count: 0,
      ...shoeData
    };

    // Calculate initial estimated cards
    defaultData.estimated_cards_remaining = defaultData.deck_count * defaultData.cards_per_deck;

    return await this.create(defaultData);
  }

  /**
   * Complete a shoe
   * @param {String} shoeId - Shoe ID
   * @param {Object} completionData - Completion data
   * @returns {Object} Updated shoe
   */
  async completeShoe(shoeId, completionData = {}) {
    const updateData = {
      status: 'completed',
      is_active: false,
      shoe_end_time: new Date(),
      updated_at: new Date(),
      ...completionData
    };

    return await this.update(shoeId, updateData);
  }
}

module.exports = ScannerCardShoe;