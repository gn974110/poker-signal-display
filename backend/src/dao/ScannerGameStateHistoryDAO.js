/**
 * ScannerGameStateHistoryDAO
 * Data Access Object for scanner_game_state_history table operations
 * Handles game state transitions and status tracking
 */

const BaseDAO = require('./BaseDAO');
const ScannerGameStateHistory = require('../models/ScannerGameStateHistory');

class ScannerGameStateHistoryDAO extends BaseDAO {
  constructor() {
    super(new ScannerGameStateHistory());
  }

  /**
   * Get complete state history for a specific round
   * @param {String} roundId - Round ID
   * @returns {Array} State history ordered by sequence
   */
  async getGameStateHistory(roundId) {
    try {
      const options = {
        orderBy: 'sequence_no ASC',
        fields: ['*']
      };

      return await this.find({ round_id: roundId }, options);
    } catch (error) {
      throw new Error(`Failed to get game state history: ${error.message}`);
    }
  }

  /**
   * Get latest state for a round
   * @param {String} roundId - Round ID
   * @returns {Object|null} Latest state or null
   */
  async getLatestState(roundId) {
    try {
      const options = {
        orderBy: 'sequence_no DESC',
        limit: 1
      };

      const states = await this.find({ round_id: roundId }, options);
      return states.length > 0 ? states[0] : null;
    } catch (error) {
      throw new Error(`Failed to get latest state: ${error.message}`);
    }
  }

  /**
   * Get states by status type
   * @param {String} status - Status code (S, P, G, D, I, C, E, etc.)
   * @param {Object} filters - Additional filters
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated states
   */
  async getStatesByStatus(status, filters = {}, pagination = {}) {
    try {
      const conditions = { ...filters, status };
      return await this.paginate(conditions, pagination);
    } catch (error) {
      throw new Error(`Failed to get states by status: ${error.message}`);
    }
  }

  /**
   * Get push success statistics
   * @param {Object} filters - Filter conditions
   * @returns {Object} Push statistics
   */
  async getPushStatistics(filters = {}) {
    try {
      const { start_date, end_date, merchant_code, status } = filters;
      let whereConditions = [];
      let params = [];

      // Join with game log for additional filtering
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

      if (status) {
        whereConditions.push('sh.status = ?');
        params.push(status);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
      const joinClause = (start_date || end_date || merchant_code) ?
        'FROM scanner_game_state_history sh INNER JOIN scanner_game_log gl ON sh.round_id = gl.round_id' :
        'FROM scanner_game_state_history sh';

      const query = `
        SELECT
          COUNT(*) as total_states,
          COUNT(CASE WHEN sh.push_attempted = true THEN 1 END) as push_attempts,
          COUNT(CASE WHEN sh.push_success = true THEN 1 END) as push_successes,
          COUNT(CASE WHEN sh.push_attempted = true AND sh.push_success = false THEN 1 END) as push_failures,
          COUNT(DISTINCT sh.round_id) as unique_rounds,
          AVG(sh.sequence_no) as avg_sequence_length
        ${joinClause}
        ${whereClause}
      `;

      const result = await this.executeRaw(query, params);
      const stats = result[0];

      // Calculate rates
      return {
        ...stats,
        push_attempt_rate: stats.total_states > 0 ? (stats.push_attempts / stats.total_states * 100).toFixed(2) : 0,
        push_success_rate: stats.push_attempts > 0 ? (stats.push_successes / stats.push_attempts * 100).toFixed(2) : 0,
        push_failure_rate: stats.push_attempts > 0 ? (stats.push_failures / stats.push_attempts * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new Error(`Failed to get push statistics: ${error.message}`);
    }
  }

  /**
   * Get state transition patterns
   * @param {Object} options - Analysis options
   * @returns {Array} State transition data
   */
  async getStateTransitions(options = {}) {
    try {
      const { limit = 1000, merchant_code } = options;
      let whereConditions = [];
      let params = [];

      if (merchant_code) {
        whereConditions.push('gl.merchant_code = ?');
        params.push(merchant_code);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
      const joinClause = merchant_code ?
        'FROM scanner_game_state_history sh INNER JOIN scanner_game_log gl ON sh.round_id = gl.round_id' :
        'FROM scanner_game_state_history sh';

      const query = `
        SELECT
          sh.round_id,
          sh.status as current_status,
          sh.sequence_no,
          LAG(sh.status) OVER (PARTITION BY sh.round_id ORDER BY sh.sequence_no) as previous_status,
          sh.created_at,
          TIMESTAMPDIFF(SECOND,
            LAG(sh.created_at) OVER (PARTITION BY sh.round_id ORDER BY sh.sequence_no),
            sh.created_at
          ) as transition_time_seconds
        ${joinClause}
        ${whereClause}
        ORDER BY sh.round_id, sh.sequence_no
        LIMIT ?
      `;

      params.push(limit);
      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get state transitions: ${error.message}`);
    }
  }

  /**
   * Get rounds with problematic state sequences
   * @param {Object} options - Detection options
   * @returns {Array} Problematic rounds
   */
  async getProblematicStates(options = {}) {
    try {
      const {
        min_duration_seconds = 300, // 5 minutes
        max_states = 20,
        include_incomplete = true
      } = options;

      const query = `
        SELECT
          sh.round_id,
          COUNT(*) as state_count,
          MIN(sh.created_at) as first_state_time,
          MAX(sh.created_at) as last_state_time,
          TIMESTAMPDIFF(SECOND, MIN(sh.created_at), MAX(sh.created_at)) as duration_seconds,
          GROUP_CONCAT(sh.status ORDER BY sh.sequence_no) as state_sequence,
          COUNT(CASE WHEN sh.push_attempted = true AND sh.push_success = false THEN 1 END) as failed_pushes,
          gl.merchant_code,
          gl.hall,
          gl.table_no,
          gl.has_error
        FROM scanner_game_state_history sh
        INNER JOIN scanner_game_log gl ON sh.round_id = gl.round_id
        GROUP BY sh.round_id, gl.merchant_code, gl.hall, gl.table_no, gl.has_error
        HAVING
          (duration_seconds > ? OR state_count > ?)
          ${include_incomplete ? 'OR MAX(sh.status) NOT IN ("C", "E")' : ''}
        ORDER BY duration_seconds DESC, state_count DESC
      `;

      const params = [min_duration_seconds, max_states];
      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get problematic states: ${error.message}`);
    }
  }

  /**
   * Get state timing analysis
   * @param {Object} filters - Filter conditions
   * @returns {Object} Timing statistics by state
   */
  async getStateTimingAnalysis(filters = {}) {
    try {
      const { start_date, end_date, merchant_code } = filters;
      let whereConditions = [];
      let params = [];

      if (start_date) {
        whereConditions.push('sh.created_at >= ?');
        params.push(start_date);
      }

      if (end_date) {
        whereConditions.push('sh.created_at <= ?');
        params.push(end_date);
      }

      if (merchant_code) {
        whereConditions.push('gl.merchant_code = ?');
        params.push(merchant_code);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const query = `
        SELECT
          sh.status,
          COUNT(*) as occurrence_count,
          AVG(TIMESTAMPDIFF(SECOND,
            LAG(sh.created_at) OVER (PARTITION BY sh.round_id ORDER BY sh.sequence_no),
            sh.created_at
          )) as avg_time_from_previous,
          MIN(TIMESTAMPDIFF(SECOND,
            LAG(sh.created_at) OVER (PARTITION BY sh.round_id ORDER BY sh.sequence_no),
            sh.created_at
          )) as min_time_from_previous,
          MAX(TIMESTAMPDIFF(SECOND,
            LAG(sh.created_at) OVER (PARTITION BY sh.round_id ORDER BY sh.sequence_no),
            sh.created_at
          )) as max_time_from_previous,
          COUNT(CASE WHEN sh.push_attempted = true THEN 1 END) as with_push_attempts,
          COUNT(CASE WHEN sh.push_success = true THEN 1 END) as successful_pushes
        FROM scanner_game_state_history sh
        INNER JOIN scanner_game_log gl ON sh.round_id = gl.round_id
        ${whereClause}
        GROUP BY sh.status
        ORDER BY sh.status
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get state timing analysis: ${error.message}`);
    }
  }

  /**
   * Get card information from state history
   * @param {String} roundId - Round ID
   * @param {Object} options - Query options
   * @returns {Array} Card information timeline
   */
  async getCardInfoHistory(roundId, options = {}) {
    try {
      const { include_only_with_cards = false } = options;

      let whereConditions = ['round_id = ?'];
      let params = [roundId];

      if (include_only_with_cards) {
        whereConditions.push('card_info IS NOT NULL');
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          sequence_no,
          status,
          status_message,
          card_info,
          created_at
        FROM scanner_game_state_history
        ${whereClause}
        ORDER BY sequence_no ASC
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get card info history: ${error.message}`);
    }
  }

  /**
   * Create state entry with sequence validation
   * @param {Object} stateData - State data
   * @returns {Object} Created state
   */
  async createState(stateData) {
    try {
      // Validate sequence number is correct for this round
      if (stateData.round_id && stateData.sequence_no) {
        const latestState = await this.getLatestState(stateData.round_id);
        if (latestState && stateData.sequence_no <= latestState.sequence_no) {
          throw new Error(`Sequence number ${stateData.sequence_no} is not greater than latest sequence ${latestState.sequence_no}`);
        }
      }

      // Validate status code
      const validStatuses = ['S', 'P', 'G', 'D', 'I', 'C', 'E', 'F', 'R'];
      if (stateData.status && !validStatuses.includes(stateData.status)) {
        throw new Error(`Invalid status code: ${stateData.status}. Valid codes: ${validStatuses.join(', ')}`);
      }

      return await this.create(stateData);
    } catch (error) {
      throw new Error(`Failed to create state: ${error.message}`);
    }
  }

  /**
   * Get state history with push failures
   * @param {Object} filters - Filter conditions
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated push failures
   */
  async getPushFailures(filters = {}, pagination = {}) {
    try {
      const conditions = {
        ...filters,
        push_attempted: true,
        push_success: false
      };

      return await this.paginate(conditions, pagination);
    } catch (error) {
      throw new Error(`Failed to get push failures: ${error.message}`);
    }
  }

  /**
   * Get average state count per game
   * @param {Object} filters - Filter conditions
   * @returns {Object} State count statistics
   */
  async getStateCountStats(filters = {}) {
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
        'FROM scanner_game_state_history sh INNER JOIN scanner_game_log gl ON sh.round_id = gl.round_id' :
        'FROM scanner_game_state_history sh';

      const query = `
        SELECT
          COUNT(DISTINCT sh.round_id) as total_games,
          COUNT(*) as total_states,
          AVG(state_counts.state_count) as avg_states_per_game,
          MIN(state_counts.state_count) as min_states_per_game,
          MAX(state_counts.state_count) as max_states_per_game,
          STDDEV(state_counts.state_count) as stddev_states_per_game
        FROM (
          SELECT sh.round_id, COUNT(*) as state_count
          ${joinClause}
          ${whereClause}
          GROUP BY sh.round_id
        ) state_counts
      `;

      const result = await this.executeRaw(query, params);
      return result[0];
    } catch (error) {
      throw new Error(`Failed to get state count stats: ${error.message}`);
    }
  }

  /**
   * Get recent state changes for live monitoring
   * @param {Number} minutes - Minutes to look back
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Array} Recent state changes
   */
  async getRecentStateChanges(minutes = 10, merchantCode = null) {
    try {
      let whereConditions = ['sh.created_at >= DATE_SUB(NOW(), INTERVAL ? MINUTE)'];
      let params = [minutes];

      if (merchantCode) {
        whereConditions.push('gl.merchant_code = ?');
        params.push(merchantCode);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      const query = `
        SELECT
          sh.*,
          gl.table_no,
          gl.merchant_code,
          gl.hall
        FROM scanner_game_state_history sh
        INNER JOIN scanner_game_log gl ON sh.round_id = gl.round_id
        ${whereClause}
        ORDER BY sh.created_at DESC
      `;

      return await this.executeRaw(query, params);
    } catch (error) {
      throw new Error(`Failed to get recent state changes: ${error.message}`);
    }
  }
}

module.exports = ScannerGameStateHistoryDAO;