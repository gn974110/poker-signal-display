/**
 * Game Log Data Access Object
 * Handles scanner_game_log table operations
 */

const BaseDao = require('./BaseDao');
const { ScannerValidator } = require('../utils/validator');
const { tableConfig } = require('../config/database');
const logger = require('../utils/logger');

class GameLogDao extends BaseDao {
  constructor() {
    super(tableConfig.tables.gameLog);
  }

  /**
   * Find game by round ID
   */
  async findByRoundId(roundId) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);
    return this.findOne({ round_id: validatedRoundId });
  }

  /**
   * Find games by shoe ID
   */
  async findByShoeId(shoeId, options = {}) {
    const validatedShoeId = ScannerValidator.validateRoundId(shoeId); // Same validation pattern
    return this.find({ shoe_id: validatedShoeId }, options);
  }

  /**
   * Find games by merchant code
   */
  async findByMerchantCode(merchantCode, options = {}) {
    const validatedMerchantCode = ScannerValidator.validateMerchantCode(merchantCode);
    return this.find({ merchant_code: validatedMerchantCode }, options);
  }

  /**
   * Find games with advanced filtering
   */
  async findWithFilters(filters = {}) {
    const validatedFilters = ScannerValidator.validateQueryFilters(filters);
    const conditions = {};
    const options = {
      orderBy: 'start_time',
      orderDirection: 'DESC',
      limit: validatedFilters.limit,
      offset: (validatedFilters.page - 1) * validatedFilters.limit
    };

    // Add date range filter
    if (validatedFilters.startDate) {
      conditions.start_time = {
        operator: '>=',
        value: validatedFilters.startDate
      };
    }

    if (validatedFilters.endDate) {
      conditions.end_time = {
        operator: '<=',
        value: validatedFilters.endDate
      };
    }

    // Add merchant code filter
    if (validatedFilters.merchantCode) {
      conditions.merchant_code = validatedFilters.merchantCode;
    }

    // Add hall filter
    if (validatedFilters.hall) {
      conditions.hall = validatedFilters.hall;
    }

    // Add table number filter
    if (validatedFilters.tableNo) {
      conditions.table_no = validatedFilters.tableNo;
    }

    // Add error filter
    if (typeof validatedFilters.hasError === 'boolean') {
      conditions.has_error = validatedFilters.hasError;
    }

    return this.paginate(conditions, options);
  }

  /**
   * Get games within date range
   */
  async findByDateRange(startDate, endDate, options = {}) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);
    const conditions = {};

    if (validatedDates.startDate) {
      conditions.start_time = {
        operator: '>=',
        value: validatedDates.startDate
      };
    }

    if (validatedDates.endDate) {
      conditions.end_time = {
        operator: '<=',
        value: validatedDates.endDate
      };
    }

    return this.find(conditions, {
      orderBy: 'start_time',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Get games with errors
   */
  async findGamesWithErrors(options = {}) {
    return this.find({ has_error: true }, {
      orderBy: 'start_time',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Get latest games
   */
  async findLatest(limit = 20) {
    return this.find({}, {
      orderBy: 'start_time',
      orderDirection: 'DESC',
      limit
    });
  }

  /**
   * Get games by state sequence pattern
   */
  async findByStateSequence(sequencePattern, options = {}) {
    const conditions = {
      state_sequence: {
        operator: 'LIKE',
        value: `%${sequencePattern}%`
      }
    };

    return this.find(conditions, options);
  }

  /**
   * Get incomplete games (no end time)
   */
  async findIncompleteGames(options = {}) {
    return this.find({ end_time: null }, {
      orderBy: 'start_time',
      orderDirection: 'ASC',
      ...options
    });
  }

  /**
   * Get game statistics with period and merchant filtering
   */
  async getStats(filters = {}) {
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

    let whereClause = 'WHERE start_time >= ? AND start_time <= ?';
    const params = [startDate, endDate];

    if (merchantCode) {
      whereClause += ' AND merchant_code = ?';
      params.push(merchantCode);
    }

    const query = `
      SELECT
        COUNT(*) as totalRounds,
        COUNT(CASE WHEN DATE(start_time) = CURDATE() THEN 1 END) as todayRounds
      FROM ${this.tableName}
      ${whereClause}
    `;

    try {
      const results = await this.executeQuery(query, params);
      return results[0] || { totalRounds: 0, todayRounds: 0 };
    } catch (error) {
      logger.error('Error getting game stats:', error);
      throw error;
    }
  }

  /**
   * Get game statistics by date range
   */
  async getStatsByDateRange(startDate, endDate) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE start_time >= ? AND end_time <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    } else if (validatedDates.startDate) {
      whereClause = 'WHERE start_time >= ?';
      params.push(validatedDates.startDate);
    } else if (validatedDates.endDate) {
      whereClause = 'WHERE end_time <= ?';
      params.push(validatedDates.endDate);
    }

    const query = `
      SELECT
        COUNT(*) as total_games,
        COUNT(CASE WHEN has_error = true THEN 1 END) as error_games,
        AVG(duration) as avg_duration,
        MIN(duration) as min_duration,
        MAX(duration) as max_duration,
        COUNT(DISTINCT merchant_code) as unique_merchants,
        COUNT(DISTINCT hall) as unique_halls,
        COUNT(DISTINCT shoe_id) as unique_shoes
      FROM ${this.tableName}
      ${whereClause}
    `;

    const result = await this.executeQuery(query, params);
    return result[0];
  }

  /**
   * Get most active merchants
   */
  async getMostActiveMerchants(limit = 10, dateRange = {}) {
    const validatedDates = ScannerValidator.validateDateRange(dateRange.startDate, dateRange.endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE start_time >= ? AND end_time <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        merchant_code,
        COUNT(*) as game_count,
        COUNT(CASE WHEN has_error = true THEN 1 END) as error_count,
        AVG(duration) as avg_duration
      FROM ${this.tableName}
      ${whereClause}
      GROUP BY merchant_code
      ORDER BY game_count DESC
      LIMIT ?
    `;

    params.push(limit);
    return this.executeQuery(query, params);
  }

  /**
   * Create new game log entry
   */
  async createGameLog(gameData) {
    const validatedData = ScannerValidator.validateGameLog(gameData);

    // Add timestamp if not provided
    if (!validatedData.created_at) {
      validatedData.created_at = new Date();
    }

    return this.insert(validatedData);
  }

  /**
   * Update game log
   */
  async updateGameLog(roundId, updateData) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);
    const validatedData = ScannerValidator.validateGameLog(updateData);

    // Add updated timestamp
    validatedData.updated_at = new Date();

    return this.update(validatedData, { round_id: validatedRoundId });
  }

  /**
   * Mark game as completed
   */
  async markGameCompleted(roundId, endTime = null, finalStateSequence = null) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);
    const updateData = {
      end_time: endTime || new Date(),
      updated_at: new Date()
    };

    if (finalStateSequence) {
      updateData.state_sequence = finalStateSequence;
    }

    // Calculate duration if start_time exists
    const game = await this.findByRoundId(validatedRoundId);
    if (game && game.start_time) {
      const startTime = new Date(game.start_time);
      const endTimeDate = new Date(updateData.end_time);
      updateData.duration = Math.floor((endTimeDate - startTime) / 1000); // Duration in seconds
    }

    return this.update(updateData, { round_id: validatedRoundId });
  }

  /**
   * Mark game as having error
   */
  async markGameError(roundId, errorFlag = true) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);
    return this.update(
      {
        has_error: errorFlag,
        updated_at: new Date()
      },
      { round_id: validatedRoundId }
    );
  }
}

module.exports = GameLogDao;