/**
 * Game Result Data Access Object
 * Handles scanner_game_result table operations
 */

const BaseDao = require('./BaseDao');
const { ScannerValidator } = require('../utils/validator');
const { tableConfig } = require('../config/database');
const logger = require('../utils/logger');

class GameResultDao extends BaseDao {
  constructor() {
    super(tableConfig.tables.gameResult);
  }

  /**
   * Find result by round ID
   */
  async findByRoundId(roundId) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);
    return this.findOne({ round_id: validatedRoundId });
  }

  /**
   * Find results by outcome type
   */
  async findByResult(result, options = {}) {
    const validResults = ['Banker Win', 'Player Win', 'Tie'];
    if (!validResults.includes(result)) {
      throw new Error(`Invalid result type. Must be one of: ${validResults.join(', ')}`);
    }

    return this.find({ result }, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Get result statistics for a date range
   */
  async getResultStats(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    } else if (validatedDates.startDate) {
      whereClause = 'WHERE created_at >= ?';
      params.push(validatedDates.startDate);
    } else if (validatedDates.endDate) {
      whereClause = 'WHERE created_at <= ?';
      params.push(validatedDates.endDate);
    }

    const query = `
      SELECT
        result,
        COUNT(*) as count,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage,
        AVG(banker_points) as avg_banker_points,
        AVG(player_points) as avg_player_points
      FROM ${this.tableName}
      ${whereClause}
      GROUP BY result
      ORDER BY count DESC
    `;

    return this.executeQuery(query, params);
  }

  /**
   * Get detailed result breakdown
   */
  async getDetailedResultBreakdown(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        result,
        banker_points,
        player_points,
        COUNT(*) as frequency,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
      FROM ${this.tableName}
      ${whereClause}
      GROUP BY result, banker_points, player_points
      ORDER BY result, frequency DESC
    `;

    return this.executeQuery(query, params);
  }

  /**
   * Find results by point range
   */
  async findByPointRange(minBankerPoints = null, maxBankerPoints = null, minPlayerPoints = null, maxPlayerPoints = null, options = {}) {
    const conditions = {};

    if (minBankerPoints !== null) {
      conditions.banker_points = {
        operator: '>=',
        value: minBankerPoints
      };
    }

    if (maxBankerPoints !== null) {
      conditions.banker_points = {
        operator: '<=',
        value: maxBankerPoints
      };
    }

    if (minPlayerPoints !== null) {
      conditions.player_points = {
        operator: '>=',
        value: minPlayerPoints
      };
    }

    if (maxPlayerPoints !== null) {
      conditions.player_points = {
        operator: '<=',
        value: maxPlayerPoints
      };
    }

    return this.find(conditions, options);
  }

  /**
   * Get natural wins (8 or 9 points)
   */
  async findNaturalWins(options = {}) {
    const query = `
      SELECT *
      FROM ${this.tableName}
      WHERE (banker_points = 8 OR banker_points = 9)
         OR (player_points = 8 OR player_points = 9)
      ORDER BY created_at DESC
    `;

    return this.executeQuery(query);
  }

  /**
   * Get card frequency analysis
   */
  async getCardFrequencyAnalysis(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        JSON_EXTRACT(banker_cards, '$') as banker_card_data,
        JSON_EXTRACT(player_cards, '$') as player_card_data,
        result,
        COUNT(*) as frequency
      FROM ${this.tableName}
      ${whereClause}
      GROUP BY banker_cards, player_cards, result
      ORDER BY frequency DESC
      LIMIT 100
    `;

    return this.executeQuery(query, params);
  }

  /**
   * Get win streak analysis
   */
  async getWinStreakAnalysis(limit = 50) {
    const query = `
      WITH numbered_results AS (
        SELECT
          round_id,
          result,
          created_at,
          ROW_NUMBER() OVER (ORDER BY created_at) as rn
        FROM ${this.tableName}
        ORDER BY created_at
      ),
      streaks AS (
        SELECT
          result,
          created_at,
          rn,
          rn - ROW_NUMBER() OVER (PARTITION BY result ORDER BY created_at) as streak_group
        FROM numbered_results
      )
      SELECT
        result as streak_type,
        COUNT(*) as streak_length,
        MIN(created_at) as streak_start,
        MAX(created_at) as streak_end
      FROM streaks
      GROUP BY result, streak_group
      HAVING COUNT(*) >= 3
      ORDER BY streak_length DESC
      LIMIT ?
    `;

    return this.executeQuery(query, [limit]);
  }

  /**
   * Get results by round IDs (batch lookup)
   */
  async findByRoundIds(roundIds, options = {}) {
    if (!Array.isArray(roundIds) || roundIds.length === 0) {
      return [];
    }

    // Validate all round IDs
    const validatedRoundIds = roundIds.map(id => ScannerValidator.validateRoundId(id));

    return this.find({ round_id: validatedRoundIds }, options);
  }

  /**
   * Create new game result
   */
  async createGameResult(resultData) {
    const validatedData = ScannerValidator.validateGameResult(resultData);

    // Add timestamp if not provided
    if (!validatedData.created_at) {
      validatedData.created_at = new Date();
    }

    // Ensure JSON fields are properly formatted
    if (validatedData.banker_cards && typeof validatedData.banker_cards !== 'string') {
      validatedData.banker_cards = JSON.stringify(validatedData.banker_cards);
    }

    if (validatedData.player_cards && typeof validatedData.player_cards !== 'string') {
      validatedData.player_cards = JSON.stringify(validatedData.player_cards);
    }

    return this.insert(validatedData);
  }

  /**
   * Update game result
   */
  async updateGameResult(roundId, updateData) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);
    const validatedData = ScannerValidator.validateGameResult(updateData);

    // Add updated timestamp
    validatedData.updated_at = new Date();

    // Ensure JSON fields are properly formatted
    if (validatedData.banker_cards && typeof validatedData.banker_cards !== 'string') {
      validatedData.banker_cards = JSON.stringify(validatedData.banker_cards);
    }

    if (validatedData.player_cards && typeof validatedData.player_cards !== 'string') {
      validatedData.player_cards = JSON.stringify(validatedData.player_cards);
    }

    return this.update(validatedData, { round_id: validatedRoundId });
  }

  /**
   * Get latest results for monitoring
   */
  async getLatestResults(limit = 20) {
    return this.find({}, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      limit
    });
  }

  /**
   * Get results summary for dashboard
   */
  async getResultsSummary(period = 'today') {
    let whereClause = '';
    const params = [];

    switch (period) {
      case 'today':
        whereClause = 'WHERE DATE(created_at) = CURDATE()';
        break;
      case 'week':
        whereClause = 'WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
        break;
      case 'month':
        whereClause = 'WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
        break;
      default:
        // No filter for 'all'
        break;
    }

    const query = `
      SELECT
        COUNT(*) as total_games,
        SUM(CASE WHEN result = 'Banker Win' THEN 1 ELSE 0 END) as banker_wins,
        SUM(CASE WHEN result = 'Player Win' THEN 1 ELSE 0 END) as player_wins,
        SUM(CASE WHEN result = 'Tie' THEN 1 ELSE 0 END) as ties,
        ROUND(AVG(banker_points), 2) as avg_banker_points,
        ROUND(AVG(player_points), 2) as avg_player_points,
        SUM(CASE WHEN banker_points = 9 OR player_points = 9 THEN 1 ELSE 0 END) as natural_nines,
        SUM(CASE WHEN banker_points = 8 OR player_points = 8 THEN 1 ELSE 0 END) as natural_eights
      FROM ${this.tableName}
      ${whereClause}
    `;

    const result = await this.executeQuery(query, params);
    return result[0];
  }

  /**
   * Get all available result types
   */
  async getResultTypes() {
    const query = `
      SELECT DISTINCT result
      FROM ${this.tableName}
      ORDER BY result
    `;

    const results = await this.executeQuery(query);
    return results.map(row => row.result);
  }
}

module.exports = GameResultDao;