/**
 * Game State History Data Access Object
 * Handles scanner_game_state_history table operations
 */

const BaseDao = require('./BaseDao');
const { ScannerValidator } = require('../utils/validator');
const { tableConfig } = require('../config/database');
const logger = require('../utils/logger');

class GameStateHistoryDao extends BaseDao {
  constructor() {
    super(tableConfig.tables.gameStateHistory);
  }

  /**
   * Find state history by round ID
   */
  async findByRoundId(roundId, options = {}) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);
    return this.find({ round_id: validatedRoundId }, {
      orderBy: 'sequence_no',
      orderDirection: 'ASC',
      ...options
    });
  }

  /**
   * Find specific state by round ID and sequence number
   */
  async findByRoundIdAndSequence(roundId, sequenceNo) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);

    if (!Number.isInteger(sequenceNo) || sequenceNo < 1) {
      throw new Error('Sequence number must be a positive integer');
    }

    return this.findOne({
      round_id: validatedRoundId,
      sequence_no: sequenceNo
    });
  }

  /**
   * Find latest state for a round
   */
  async findLatestStateByRoundId(roundId) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);

    return this.findOne({ round_id: validatedRoundId }, {
      orderBy: 'sequence_no',
      orderDirection: 'DESC'
    });
  }

  /**
   * Find states by status
   */
  async findByStatus(status, options = {}) {
    if (!status || typeof status !== 'string') {
      throw new Error('Status is required and must be a string');
    }

    return this.find({ status }, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Find states with push failures
   */
  async findPushFailures(options = {}) {
    return this.find({
      push_attempted: true,
      push_success: false
    }, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Find states with high push latency
   */
  async findHighLatencyStates(threshold = 1000, options = {}) {
    const conditions = {
      push_latency: {
        operator: '>',
        value: threshold
      }
    };

    return this.find(conditions, {
      orderBy: 'push_latency',
      orderDirection: 'DESC',
      ...options
    });
  }

  /**
   * Get state progression for a round
   */
  async getStateProgression(roundId) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);

    const query = `
      SELECT
        sequence_no,
        status,
        status_message,
        push_attempted,
        push_success,
        push_latency,
        created_at,
        TIMESTAMPDIFF(MICROSECOND, LAG(created_at) OVER (ORDER BY sequence_no), created_at) / 1000 as time_since_previous_ms
      FROM ${this.tableName}
      WHERE round_id = ?
      ORDER BY sequence_no ASC
    `;

    return this.executeQuery(query, [validatedRoundId]);
  }

  /**
   * Get state statistics
   */
  async getStateStats(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = '';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause = 'WHERE created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        status,
        COUNT(*) as count,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage,
        AVG(push_latency) as avg_push_latency,
        SUM(CASE WHEN push_attempted = true THEN 1 ELSE 0 END) as push_attempts,
        SUM(CASE WHEN push_success = true THEN 1 ELSE 0 END) as push_successes,
        ROUND(
          SUM(CASE WHEN push_success = true THEN 1 ELSE 0 END) * 100.0 /
          NULLIF(SUM(CASE WHEN push_attempted = true THEN 1 ELSE 0 END), 0),
          2
        ) as push_success_rate
      FROM ${this.tableName}
      ${whereClause}
      GROUP BY status
      ORDER BY count DESC
    `;

    return this.executeQuery(query, params);
  }

  /**
   * Get push performance metrics
   */
  async getPushPerformanceMetrics(startDate = null, endDate = null) {
    const validatedDates = ScannerValidator.validateDateRange(startDate, endDate);

    let whereClause = 'WHERE push_attempted = true';
    const params = [];

    if (validatedDates.startDate && validatedDates.endDate) {
      whereClause += ' AND created_at >= ? AND created_at <= ?';
      params.push(validatedDates.startDate, validatedDates.endDate);
    }

    const query = `
      SELECT
        COUNT(*) as total_push_attempts,
        SUM(CASE WHEN push_success = true THEN 1 ELSE 0 END) as successful_pushes,
        ROUND(
          SUM(CASE WHEN push_success = true THEN 1 ELSE 0 END) * 100.0 / COUNT(*),
          2
        ) as success_rate,
        AVG(push_latency) as avg_latency,
        MIN(push_latency) as min_latency,
        MAX(push_latency) as max_latency,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY push_latency) as median_latency,
        PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY push_latency) as p95_latency,
        PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY push_latency) as p99_latency
      FROM ${this.tableName}
      ${whereClause}
    `;

    const result = await this.executeQuery(query, params);
    return result[0];
  }

  /**
   * Find rounds with specific state sequences
   */
  async findRoundsWithStatePattern(statePattern, options = {}) {
    if (!Array.isArray(statePattern) || statePattern.length === 0) {
      throw new Error('State pattern must be a non-empty array');
    }

    // Build a query to find rounds that have all states in the pattern
    const statusConditions = statePattern.map(() => '?').join(',');

    const query = `
      SELECT round_id, GROUP_CONCAT(status ORDER BY sequence_no) as state_sequence
      FROM ${this.tableName}
      WHERE status IN (${statusConditions})
      GROUP BY round_id
      HAVING COUNT(DISTINCT status) = ?
      ORDER BY MIN(created_at) DESC
    `;

    const params = [...statePattern, statePattern.length];
    return this.executeQuery(query, params);
  }

  /**
   * Get incomplete rounds (rounds with no final state)
   */
  async findIncompleteRounds(finalStates = ['G', 'E', 'C'], options = {}) {
    const statusConditions = finalStates.map(() => '?').join(',');

    const query = `
      SELECT DISTINCT h1.round_id, MAX(h1.sequence_no) as last_sequence
      FROM ${this.tableName} h1
      LEFT JOIN ${this.tableName} h2 ON h1.round_id = h2.round_id AND h2.status IN (${statusConditions})
      WHERE h2.round_id IS NULL
      GROUP BY h1.round_id
      HAVING MAX(h1.created_at) < DATE_SUB(NOW(), INTERVAL 10 MINUTE)
      ORDER BY MAX(h1.created_at) DESC
    `;

    return this.executeQuery(query, finalStates);
  }

  /**
   * Create new state history entry
   */
  async createStateHistory(stateData) {
    const validatedData = ScannerValidator.validateGameStateHistory(stateData);

    // Add timestamp if not provided
    if (!validatedData.created_at) {
      validatedData.created_at = new Date();
    }

    // Ensure JSON fields are properly formatted
    if (validatedData.card_info && typeof validatedData.card_info !== 'string') {
      validatedData.card_info = JSON.stringify(validatedData.card_info);
    }

    return this.insert(validatedData);
  }

  /**
   * Update state history entry
   */
  async updateStateHistory(roundId, sequenceNo, updateData) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);

    if (!Number.isInteger(sequenceNo) || sequenceNo < 1) {
      throw new Error('Sequence number must be a positive integer');
    }

    const validatedData = ScannerValidator.validateGameStateHistory(updateData);
    validatedData.updated_at = new Date();

    // Ensure JSON fields are properly formatted
    if (validatedData.card_info && typeof validatedData.card_info !== 'string') {
      validatedData.card_info = JSON.stringify(validatedData.card_info);
    }

    return this.update(validatedData, {
      round_id: validatedRoundId,
      sequence_no: sequenceNo
    });
  }

  /**
   * Mark push attempt for state
   */
  async markPushAttempt(roundId, sequenceNo, success = false, latency = null) {
    const validatedRoundId = ScannerValidator.validateRoundId(roundId);

    if (!Number.isInteger(sequenceNo) || sequenceNo < 1) {
      throw new Error('Sequence number must be a positive integer');
    }

    const updateData = {
      push_attempted: true,
      push_success: success,
      updated_at: new Date()
    };

    if (latency !== null && Number.isInteger(latency) && latency >= 0) {
      updateData.push_latency = latency;
    }

    return this.update(updateData, {
      round_id: validatedRoundId,
      sequence_no: sequenceNo
    });
  }

  /**
   * Get recent states for monitoring
   */
  async getRecentStates(limit = 50) {
    return this.find({}, {
      orderBy: 'created_at',
      orderDirection: 'DESC',
      limit
    });
  }

  /**
   * Get states by round IDs (batch lookup)
   */
  async findByRoundIds(roundIds, options = {}) {
    if (!Array.isArray(roundIds) || roundIds.length === 0) {
      return [];
    }

    // Validate all round IDs
    const validatedRoundIds = roundIds.map(id => ScannerValidator.validateRoundId(id));

    return this.find({ round_id: validatedRoundIds }, {
      orderBy: 'round_id, sequence_no',
      orderDirection: 'ASC',
      ...options
    });
  }

  /**
   * Clean up old state history records
   */
  async cleanupOldRecords(daysToKeep = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const query = `
      DELETE FROM ${this.tableName}
      WHERE created_at < ?
    `;

    const result = await this.executeQuery(query, [cutoffDate]);

    logger.info(`Cleaned up ${result.affectedRows} old state history records`, {
      cutoffDate: cutoffDate.toISOString(),
      daysToKeep
    });

    return result.affectedRows;
  }
}

module.exports = GameStateHistoryDao;