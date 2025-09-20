/**
 * Card Shoe Data Access Object
 * Handles scanner_card_shoe table operations
 */

const BaseDao = require('./BaseDao');
const { ScannerValidator } = require('../utils/validator');
const { tableConfig } = require('../config/database');
const logger = require('../utils/logger');

class CardShoeDao extends BaseDao {
  constructor() {
    super(tableConfig.tables.cardShoe);
  }

  /**
   * Find card shoe by shoe ID
   */
  async findByShoeId(shoeId) {
    const validatedShoeId = ScannerValidator.validateRoundId(shoeId); // Same validation pattern
    return this.findOne({ shoe_id: validatedShoeId });
  }

  /**
   * Find card shoes by merchant code
   */
  async findByMerchantCode(merchantCode, options = {}) {
    const validatedMerchantCode = ScannerValidator.validateMerchantCode(merchantCode);
    return this.find({ merchant_code: validatedMerchantCode }, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Find active card shoes (recently updated)
   */
  async findActiveShoes(hoursThreshold = 24, options = {}) {
    const thresholdDate = new Date();
    thresholdDate.setHours(thresholdDate.getHours() - hoursThreshold);

    const conditions = {
      updated_at: {
        operator: '>=',
        value: thresholdDate
      }
    };

    return this.find(conditions, {
      orderBy: 'updated_at',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Get shoe statistics summary
   */
  async getShoeStatsSummary(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        COUNT(*) as total_shoes,
        SUM(total_rounds) as total_rounds_all_shoes,
        SUM(banker_wins) as total_banker_wins,
        SUM(player_wins) as total_player_wins,
        SUM(ties) as total_ties,
        AVG(total_rounds) as avg_rounds_per_shoe,
        AVG(banker_wins) as avg_banker_wins_per_shoe,
        AVG(player_wins) as avg_player_wins_per_shoe,
        AVG(ties) as avg_ties_per_shoe,
        AVG(avg_latency) as overall_avg_latency,
        COUNT(DISTINCT merchant_code) as unique_merchants
      FROM ${this.tableName}
      ${whereClause}
    `;

    const result = await this.executeQuery(query, params);
    return result[0];
  }

  /**
   * Get win rate analysis
   */
  async getWinRateAnalysis(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        shoe_id,
        merchant_code,
        total_rounds,
        banker_wins,
        player_wins,
        ties,
        ROUND(
          CASE WHEN total_rounds > 0 THEN (banker_wins * 100.0 / total_rounds) ELSE 0 END,
          2
        ) as banker_win_rate,
        ROUND(
          CASE WHEN total_rounds > 0 THEN (player_wins * 100.0 / total_rounds) ELSE 0 END,
          2
        ) as player_win_rate,
        ROUND(
          CASE WHEN total_rounds > 0 THEN (ties * 100.0 / total_rounds) ELSE 0 END,
          2
        ) as tie_rate,
        avg_latency,
        created_at,
        updated_at
      FROM ${this.tableName}
      ${whereClause}
      ORDER BY total_rounds DESC
    `;

    return this.executeQuery(query, params);
  }

  /**
   * Get performance metrics by merchant
   */
  async getPerformanceByMerchant(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        merchant_code,
        COUNT(*) as total_shoes,
        SUM(total_rounds) as total_rounds,
        SUM(banker_wins) as total_banker_wins,
        SUM(player_wins) as total_player_wins,
        SUM(ties) as total_ties,
        AVG(avg_latency) as avg_latency,
        ROUND(
          CASE WHEN SUM(total_rounds) > 0 THEN (SUM(banker_wins) * 100.0 / SUM(total_rounds)) ELSE 0 END,
          2
        ) as overall_banker_win_rate,
        ROUND(
          CASE WHEN SUM(total_rounds) > 0 THEN (SUM(player_wins) * 100.0 / SUM(total_rounds)) ELSE 0 END,
          2
        ) as overall_player_win_rate,
        ROUND(
          CASE WHEN SUM(total_rounds) > 0 THEN (SUM(ties) * 100.0 / SUM(total_rounds)) ELSE 0 END,
          2
        ) as overall_tie_rate
      FROM ${this.tableName}
      ${whereClause}
      GROUP BY merchant_code
      ORDER BY total_rounds DESC
    `;

    return this.executeQuery(query, params);
  }

  /**
   * Find shoes with unusual win patterns
   */
  async findUnusualWinPatterns(threshold = 0.7) {
    if (threshold < 0 || threshold > 1) {
      throw new Error('Threshold must be between 0 and 1');
    }

    const thresholdPercent = threshold * 100;

    const query = `
      SELECT
        shoe_id,
        merchant_code,
        total_rounds,
        banker_wins,
        player_wins,
        ties,
        ROUND(
          CASE WHEN total_rounds > 0 THEN (banker_wins * 100.0 / total_rounds) ELSE 0 END,
          2
        ) as banker_win_rate,
        ROUND(
          CASE WHEN total_rounds > 0 THEN (player_wins * 100.0 / total_rounds) ELSE 0 END,
          2
        ) as player_win_rate,
        created_at,
        updated_at
      FROM ${this.tableName}
      WHERE total_rounds >= 20
        AND (
          (banker_wins * 100.0 / total_rounds) >= ?
          OR (player_wins * 100.0 / total_rounds) >= ?
        )
      ORDER BY total_rounds DESC
    `;

    return this.executeQuery(query, [thresholdPercent, thresholdPercent]);
  }

  /**
   * Find shoes with high latency
   */
  async findHighLatencyShoes(threshold = 1000, options = {}) {
    const conditions = {
      avg_latency: {
        operator: '>',
        value: threshold
      }
    };

    return this.find(conditions, {
      orderBy: 'avg_latency',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Get most productive shoes
   */
  async getMostProductiveShoes(limit = 20, startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        shoe_id,
        merchant_code,
        total_rounds,
        banker_wins,
        player_wins,
        ties,
        avg_latency,
        created_at,
        updated_at,
        ROUND(
          CASE WHEN total_rounds > 0 THEN (banker_wins * 100.0 / total_rounds) ELSE 0 END,
          2
        ) as banker_win_rate
      FROM ${this.tableName}
      ${whereClause}
      ORDER BY total_rounds DESC
      LIMIT ?
    `;

    params.push(limit);
    return this.executeQuery(query, params);
  }

  /**
   * Create new card shoe entry
   */
  async createCardShoe(shoeData) {
    const validatedData = ScannerValidator.validateCardShoe(shoeData);

    // Add timestamp if not provided
    if (!validatedData.created_at) {
      validatedData.created_at = new Date();
    }

    // Initialize counters if not provided
    if (validatedData.total_rounds === undefined) validatedData.total_rounds = 0;
    if (validatedData.banker_wins === undefined) validatedData.banker_wins = 0;
    if (validatedData.player_wins === undefined) validatedData.player_wins = 0;
    if (validatedData.ties === undefined) validatedData.ties = 0;
    if (validatedData.avg_latency === undefined) validatedData.avg_latency = 0;

    return this.insert(validatedData);
  }

  /**
   * Update card shoe statistics
   */
  async updateShoeStats(shoeId, updateData) {
    const validatedShoeId = ScannerValidator.validateRoundId(shoeId);
    const validatedData = ScannerValidator.validateCardShoe(updateData);

    // Add updated timestamp
    validatedData.updated_at = new Date();

    return this.update(validatedData, { shoe_id: validatedShoeId });
  }

  /**
   * Increment round result for shoe
   */
  async incrementResult(shoeId, result, latency = null) {
    const validatedShoeId = ScannerValidator.validateRoundId(shoeId);

    if (!['Banker Win', 'Player Win', 'Tie'].includes(result)) {
      throw new Error('Invalid result type');
    }

    return this.executeInTransaction(async (connection) => {
      // Get current shoe data
      const shoeQuery = `SELECT * FROM ${this.tableName} WHERE shoe_id = ?`;
      const [shoeRows] = await connection.execute(shoeQuery, [validatedShoeId]);

      if (shoeRows.length === 0) {
        throw new Error(`Shoe with ID ${validatedShoeId} not found`);
      }

      const shoe = shoeRows[0];

      // Prepare update data
      const updateData = {
        total_rounds: shoe.total_rounds + 1,
        banker_wins: shoe.banker_wins,
        player_wins: shoe.player_wins,
        ties: shoe.ties,
        updated_at: new Date()
      };

      // Increment appropriate counter
      switch (result) {
        case 'Banker Win':
          updateData.banker_wins += 1;
          break;
        case 'Player Win':
          updateData.player_wins += 1;
          break;
        case 'Tie':
          updateData.ties += 1;
          break;
      }

      // Update average latency if provided
      if (latency !== null && Number.isInteger(latency) && latency >= 0) {
        const totalLatency = (shoe.avg_latency * shoe.total_rounds) + latency;
        updateData.avg_latency = Math.round(totalLatency / updateData.total_rounds);
      }

      // Update the shoe
      const updateQuery = `
        UPDATE ${this.tableName}
        SET total_rounds = ?, banker_wins = ?, player_wins = ?, ties = ?, avg_latency = ?, updated_at = ?
        WHERE shoe_id = ?
      `;

      await connection.execute(updateQuery, [
        updateData.total_rounds,
        updateData.banker_wins,
        updateData.player_wins,
        updateData.ties,
        updateData.avg_latency,
        updateData.updated_at,
        validatedShoeId
      ]);

      return updateData;
    });
  }

  /**
   * Get shoes by merchant codes (batch lookup)
   */
  async findByMerchantCodes(merchantCodes, options = {}) {
    if (!Array.isArray(merchantCodes) || merchantCodes.length === 0) {
      return [];
    }

    // Validate all merchant codes
    const validatedCodes = merchantCodes.map(code => ScannerValidator.validateMerchantCode(code));

    return this.find({ merchant_code: validatedCodes }, options);
  }

  /**
   * Get recent shoes for monitoring
   */
  async getRecentShoes(limit = 20) {
    return this.find({}, {
      orderBy: 'updated_at',
      orderDirection: 'DESC',
      limit
    });
  }

  /**
   * Get trending shoes (most active in recent period)
   */
  async getTrendingShoes(hoursBack = 24, limit = 10) {
    const thresholdDate = new Date();
    thresholdDate.setHours(thresholdDate.getHours() - hoursBack);

    const conditions = {
      updated_at: {
        operator: '>=',
        value: thresholdDate
      }
    };

    return this.find(conditions, {
      orderBy: 'total_rounds',
      orderDirection: 'DESC',
      limit
    });
  }

  /**
   * Clean up old shoe records
   */
  async cleanupOldShoes(daysToKeep = 90) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const query = `
      DELETE FROM ${this.tableName}
      WHERE updated_at < ? AND total_rounds = 0
    `;

    const result = await this.executeQuery(query, [cutoffDate]);

    logger.info(`Cleaned up ${result.affectedRows} old unused shoe records`, {
      cutoffDate: cutoffDate.toISOString(),
      daysToKeep
    });

    return result.affectedRows;
  }

  /**
   * Get result distribution statistics
   */
  async getResultDistribution(filters = {}) {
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

    let whereClause = 'WHERE updated_at >= ? AND updated_at <= ?';
    const params = [startDate, endDate];

    if (merchantCode) {
      whereClause += ' AND merchant_code = ?';
      params.push(merchantCode);
    }

    const query = `
      SELECT
        SUM(banker_wins) as bankerWins,
        SUM(player_wins) as playerWins,
        SUM(ties) as ties
      FROM ${this.tableName}
      ${whereClause}
    `;

    try {
      const [results] = await this.db.execute(query, params);
      return results[0] || { bankerWins: 0, playerWins: 0, ties: 0 };
    } catch (error) {
      logger.error('Error getting result distribution:', error);
      throw error;
    }
  }

  /**
   * Get shoe health metrics
   */
  async getShoeHealthMetrics() {
    const query = `
      SELECT
        COUNT(*) as total_shoes,
        COUNT(CASE WHEN updated_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR) THEN 1 END) as active_last_hour,
        COUNT(CASE WHEN updated_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR) THEN 1 END) as active_last_24h,
        AVG(total_rounds) as avg_rounds_per_shoe,
        AVG(avg_latency) as overall_avg_latency,
        COUNT(DISTINCT merchant_code) as active_merchants
      FROM ${this.tableName}
    `;

    const result = await this.executeQuery(query);
    return result[0];
  }
}

module.exports = CardShoeDao;