/**
 * ScannerGameStateHistory Model
 * Represents game state history table for scanner database
 */

const BaseModel = require('./BaseModel');
const Joi = require('joi');

class ScannerGameStateHistory extends BaseModel {
  constructor() {
    super('scanner_game_state_history', ScannerGameStateHistory.getSchema());
  }

  /**
   * Get Joi validation schema
   * @returns {Object} Joi schema
   */
  static getSchema() {
    return Joi.object({
      id: Joi.number().integer().positive().optional(),
      round_id: Joi.string().max(255).required(),
      sequence_no: Joi.number().integer().min(1).required(),
      status: Joi.string().valid('S', 'P', 'G', 'D', 'I', 'C', 'E', 'F').required().description('Status codes: S=Start, P=Playing, G=Gaming, D=Dealing, I=Idle, C=Complete, E=Error, F=Finished'),
      status_message: Joi.string().max(500).allow(null),
      card_info: Joi.object({
        card_position: Joi.string().valid('banker1', 'banker2', 'banker3', 'player1', 'player2', 'player3'),
        suit: Joi.string().valid('Hearts', 'Diamonds', 'Clubs', 'Spades'),
        rank: Joi.string().valid('A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'),
        value: Joi.number().integer().min(0).max(10),
        is_third_card: Joi.boolean()
      }).allow(null),
      push_attempted: Joi.boolean().default(false),
      push_success: Joi.boolean().default(false),
      push_response_code: Joi.number().integer().allow(null),
      push_error_message: Joi.string().max(1000).allow(null),
      latency_ms: Joi.number().integer().min(0).allow(null).description('Processing latency in milliseconds'),
      previous_status: Joi.string().max(10).allow(null),
      transition_duration: Joi.number().integer().min(0).allow(null).description('Duration from previous status in ms'),
      metadata: Joi.object().allow(null).description('Additional metadata as JSON'),
      created_at: Joi.date().default(() => new Date())
    });
  }

  /**
   * Get available status codes
   * @returns {Object} Status codes and descriptions
   */
  static getStatusCodes() {
    return {
      'S': 'Start - Game session started',
      'P': 'Playing - Active playing phase',
      'G': 'Gaming - Game in progress',
      'D': 'Dealing - Cards being dealt',
      'I': 'Idle - Waiting state',
      'C': 'Complete - Game completed',
      'E': 'Error - Error occurred',
      'F': 'Finished - Session finished'
    };
  }

  /**
   * Override JSON fields check
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if JSON field
   */
  _isJsonField(fieldName) {
    const jsonFields = ['card_info', 'metadata'];
    return jsonFields.includes(fieldName);
  }

  /**
   * Override datetime fields check
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if datetime field
   */
  _isDateTimeField(fieldName) {
    const dateTimeFields = ['created_at'];
    return dateTimeFields.includes(fieldName);
  }

  /**
   * Get complete state history for a round
   * @param {String} roundId - Round ID
   * @param {Object} options - Query options
   * @returns {Array} State history ordered by sequence
   */
  async getGameStateHistory(roundId, options = {}) {
    const { includeMetadata = false, statusFilter = null } = options;

    let query = `
      SELECT
        id,
        round_id,
        sequence_no,
        status,
        status_message,
        ${includeMetadata ? 'card_info, metadata,' : ''}
        push_attempted,
        push_success,
        push_response_code,
        latency_ms,
        previous_status,
        transition_duration,
        created_at
      FROM scanner_game_state_history
      WHERE round_id = ?
    `;

    const params = [roundId];

    if (statusFilter) {
      query += ' AND status = ?';
      params.push(statusFilter);
    }

    query += ' ORDER BY sequence_no ASC';

    return await this.executeRaw(query, params);
  }

  /**
   * Get latest status for a round
   * @param {String} roundId - Round ID
   * @returns {Object|null} Latest status entry
   */
  async getLatestStatus(roundId) {
    const query = `
      SELECT *
      FROM scanner_game_state_history
      WHERE round_id = ?
      ORDER BY sequence_no DESC
      LIMIT 1
    `;

    const result = await this.executeRaw(query, [roundId]);
    return result.length > 0 ? result[0] : null;
  }

  /**
   * Get status transition summary for a round
   * @param {String} roundId - Round ID
   * @returns {Object} Transition summary
   */
  async getStatusTransitionSummary(roundId) {
    const query = `
      SELECT
        COUNT(*) as total_transitions,
        COUNT(DISTINCT status) as unique_statuses,
        MIN(created_at) as first_transition,
        MAX(created_at) as last_transition,
        AVG(transition_duration) as avg_transition_time,
        COUNT(CASE WHEN push_attempted = true THEN 1 END) as push_attempts,
        COUNT(CASE WHEN push_success = true THEN 1 END) as successful_pushes,
        COUNT(CASE WHEN status = 'E' THEN 1 END) as error_count,
        AVG(latency_ms) as avg_latency
      FROM scanner_game_state_history
      WHERE round_id = ?
    `;

    const result = await this.executeRaw(query, [roundId]);
    const summary = result[0];

    // Calculate total duration
    if (summary.first_transition && summary.last_transition) {
      const firstTime = new Date(summary.first_transition);
      const lastTime = new Date(summary.last_transition);
      summary.total_duration_ms = lastTime - firstTime;
    }

    // Calculate push success rate
    summary.push_success_rate = summary.push_attempts > 0
      ? (summary.successful_pushes / summary.push_attempts * 100).toFixed(2)
      : 0;

    return summary;
  }

  /**
   * Get push performance statistics
   * @param {Object} filters - Filter conditions
   * @returns {Object} Push performance stats
   */
  async getPushPerformanceStats(filters = {}) {
    const { start_date, end_date, status_filter } = filters;

    let whereConditions = ['push_attempted = true'];
    let params = [];

    if (start_date) {
      whereConditions.push('created_at >= ?');
      params.push(start_date);
    }

    if (end_date) {
      whereConditions.push('created_at <= ?');
      params.push(end_date);
    }

    if (status_filter) {
      whereConditions.push('status = ?');
      params.push(status_filter);
    }

    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    const query = `
      SELECT
        COUNT(*) as total_push_attempts,
        COUNT(CASE WHEN push_success = true THEN 1 END) as successful_pushes,
        COUNT(CASE WHEN push_success = false THEN 1 END) as failed_pushes,
        AVG(latency_ms) as avg_latency,
        MIN(latency_ms) as min_latency,
        MAX(latency_ms) as max_latency,
        COUNT(CASE WHEN push_response_code = 200 THEN 1 END) as http_200_count,
        COUNT(CASE WHEN push_response_code >= 400 THEN 1 END) as http_error_count,
        COUNT(DISTINCT round_id) as unique_rounds
      FROM scanner_game_state_history
      ${whereClause}
    `;

    const result = await this.executeRaw(query, params);
    const stats = result[0];

    // Calculate success rate
    stats.success_rate = stats.total_push_attempts > 0
      ? (stats.successful_pushes / stats.total_push_attempts * 100).toFixed(2)
      : 0;

    // Calculate error rate
    stats.error_rate = stats.total_push_attempts > 0
      ? (stats.failed_pushes / stats.total_push_attempts * 100).toFixed(2)
      : 0;

    return stats;
  }

  /**
   * Get status frequency statistics
   * @param {Object} filters - Filter conditions
   * @returns {Array} Status frequency data
   */
  async getStatusFrequency(filters = {}) {
    const { start_date, end_date } = filters;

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

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT
        status,
        COUNT(*) as frequency,
        COUNT(DISTINCT round_id) as unique_rounds,
        AVG(latency_ms) as avg_latency,
        AVG(transition_duration) as avg_transition_duration
      FROM scanner_game_state_history
      ${whereClause}
      GROUP BY status
      ORDER BY frequency DESC
    `;

    const result = await this.executeRaw(query, params);

    // Add status descriptions
    const statusCodes = ScannerGameStateHistory.getStatusCodes();
    return result.map(row => ({
      ...row,
      status_description: statusCodes[row.status] || 'Unknown status'
    }));
  }

  /**
   * Get problematic state transitions (long durations or errors)
   * @param {Object} thresholds - Threshold values
   * @returns {Array} Problematic transitions
   */
  async getProblematicTransitions(thresholds = {}) {
    const {
      max_transition_duration = 30000, // 30 seconds
      max_latency = 5000, // 5 seconds
      include_errors = true
    } = thresholds;

    let whereConditions = [];
    let params = [];

    const conditions = [];
    if (max_transition_duration) {
      conditions.push('transition_duration > ?');
      params.push(max_transition_duration);
    }

    if (max_latency) {
      conditions.push('latency_ms > ?');
      params.push(max_latency);
    }

    if (include_errors) {
      conditions.push("status = 'E'");
    }

    if (conditions.length > 0) {
      whereConditions.push(`(${conditions.join(' OR ')})`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT
        round_id,
        sequence_no,
        status,
        status_message,
        transition_duration,
        latency_ms,
        push_success,
        push_error_message,
        created_at
      FROM scanner_game_state_history
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT 100
    `;

    return await this.executeRaw(query, params);
  }

  /**
   * Add state transition with automatic sequence numbering
   * @param {String} roundId - Round ID
   * @param {Object} stateData - State data
   * @returns {Object} Created state history entry
   */
  async addStateTransition(roundId, stateData) {
    // Get next sequence number
    const latestEntry = await this.getLatestStatus(roundId);
    const nextSequence = latestEntry ? latestEntry.sequence_no + 1 : 1;

    // Calculate transition duration if there's a previous entry
    let transitionDuration = null;
    if (latestEntry) {
      const now = new Date();
      const prevTime = new Date(latestEntry.created_at);
      transitionDuration = now - prevTime;
    }

    const data = {
      round_id: roundId,
      sequence_no: nextSequence,
      previous_status: latestEntry ? latestEntry.status : null,
      transition_duration: transitionDuration,
      created_at: new Date(),
      ...stateData
    };

    return await this.create(data);
  }

  /**
   * Get card dealing sequence for a round
   * @param {String} roundId - Round ID
   * @returns {Array} Card dealing history
   */
  async getCardDealingSequence(roundId) {
    const query = `
      SELECT
        sequence_no,
        status,
        card_info,
        created_at
      FROM scanner_game_state_history
      WHERE round_id = ?
        AND card_info IS NOT NULL
        AND JSON_EXTRACT(card_info, '$.suit') IS NOT NULL
      ORDER BY sequence_no ASC
    `;

    return await this.executeRaw(query, [roundId]);
  }

  /**
   * Get rounds with incomplete state sequences
   * @param {Number} timeoutMinutes - Minutes to consider a sequence incomplete
   * @returns {Array} Incomplete sequences
   */
  async getIncompleteSequences(timeoutMinutes = 30) {
    const query = `
      SELECT DISTINCT
        round_id,
        MAX(sequence_no) as last_sequence,
        MAX(status) as last_status,
        MAX(created_at) as last_update,
        COUNT(*) as total_transitions
      FROM scanner_game_state_history
      WHERE round_id IN (
        SELECT round_id
        FROM scanner_game_state_history
        WHERE created_at > DATE_SUB(NOW(), INTERVAL ? MINUTE)
        GROUP BY round_id
        HAVING MAX(status) NOT IN ('C', 'F')
      )
      GROUP BY round_id
      ORDER BY last_update DESC
    `;

    return await this.executeRaw(query, [timeoutMinutes]);
  }
}

module.exports = ScannerGameStateHistory;