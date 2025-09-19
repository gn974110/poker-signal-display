/**
 * Models Index
 * Exports all scanner database models
 */

const BaseModel = require('./BaseModel');
const ScannerGameLog = require('./ScannerGameLog');
const ScannerGameResult = require('./ScannerGameResult');
const ScannerGameStateHistory = require('./ScannerGameStateHistory');
const ScannerApiMonitor = require('./ScannerApiMonitor');
const ScannerCardShoe = require('./ScannerCardShoe');

// Create model instances
const models = {
  BaseModel,
  ScannerGameLog: new ScannerGameLog(),
  ScannerGameResult: new ScannerGameResult(),
  ScannerGameStateHistory: new ScannerGameStateHistory(),
  ScannerApiMonitor: new ScannerApiMonitor(),
  ScannerCardShoe: new ScannerCardShoe()
};

/**
 * Model validation utility
 * Validates data against all model schemas
 */
class ModelValidator {
  /**
   * Validate game log data
   * @param {Object} data - Game log data
   * @returns {Object} Validation result
   */
  static validateGameLog(data) {
    return models.ScannerGameLog.validate(data);
  }

  /**
   * Validate game result data
   * @param {Object} data - Game result data
   * @returns {Object} Validation result
   */
  static validateGameResult(data) {
    return models.ScannerGameResult.validate(data);
  }

  /**
   * Validate state history data
   * @param {Object} data - State history data
   * @returns {Object} Validation result
   */
  static validateStateHistory(data) {
    return models.ScannerGameStateHistory.validate(data);
  }

  /**
   * Validate API monitor data
   * @param {Object} data - API monitor data
   * @returns {Object} Validation result
   */
  static validateApiMonitor(data) {
    return models.ScannerApiMonitor.validate(data);
  }

  /**
   * Validate card shoe data
   * @param {Object} data - Card shoe data
   * @returns {Object} Validation result
   */
  static validateCardShoe(data) {
    return models.ScannerCardShoe.validate(data);
  }

  /**
   * Get all available result types
   * @returns {Array} Result types
   */
  static getResultTypes() {
    return ScannerGameResult.getResultTypes();
  }

  /**
   * Get all available status codes
   * @returns {Object} Status codes
   */
  static getStatusCodes() {
    return ScannerGameStateHistory.getStatusCodes();
  }

  /**
   * Get all available API types
   * @returns {Object} API types
   */
  static getApiTypes() {
    return ScannerApiMonitor.getApiTypes();
  }

  /**
   * Get all available shoe statuses
   * @returns {Object} Shoe statuses
   */
  static getShoeStatuses() {
    return ScannerCardShoe.getShoeStatuses();
  }
}

/**
 * Query builder utility for common operations
 */
class QueryBuilder {
  /**
   * Get complete game data by round ID
   * @param {String} roundId - Round ID
   * @returns {Object} Complete game data
   */
  static async getCompleteGameData(roundId) {
    try {
      // Get game log details
      const gameLog = await models.ScannerGameLog.getGameDetails(roundId);
      if (!gameLog) {
        return null;
      }

      // Get game result
      const gameResult = await models.ScannerGameResult.getFullResult(roundId);

      // Get state history
      const stateHistory = await models.ScannerGameStateHistory.getGameStateHistory(roundId);

      // Get API monitor data
      const apiMonitor = await models.ScannerApiMonitor.getApiMonitorData(roundId);

      // Get shoe information
      const shoeInfo = gameLog.shoe_id
        ? await models.ScannerCardShoe.getShoeStats(gameLog.shoe_id)
        : null;

      return {
        game_log: gameLog,
        game_result: gameResult,
        state_history: stateHistory,
        api_monitor: apiMonitor,
        shoe_info: shoeInfo
      };
    } catch (error) {
      throw new Error(`Failed to get complete game data: ${error.message}`);
    }
  }

  /**
   * Get dashboard statistics
   * @param {Object} filters - Filter conditions
   * @returns {Object} Dashboard statistics
   */
  static async getDashboardStats(filters = {}) {
    try {
      const { start_date, end_date, merchant_code, hall } = filters;

      // Get game statistics
      const gameStats = await models.ScannerGameLog.getGameStats(filters);

      // Get result statistics
      const resultStats = await models.ScannerGameResult.getResultStats(filters);

      // Get API performance
      const apiStats = await models.ScannerApiMonitor.getApiPerformanceStats(filters);

      // Get shoe statistics
      const shoeStats = await models.ScannerCardShoe.getAggregateStats(filters);

      // Get active shoes
      const activeShoes = await models.ScannerCardShoe.getActiveShoes({ merchant_code, hall });

      return {
        period: { start_date, end_date },
        games: gameStats,
        results: resultStats,
        api_performance: apiStats,
        shoes: shoeStats,
        active_shoes: activeShoes.length,
        active_shoes_details: activeShoes
      };
    } catch (error) {
      throw new Error(`Failed to get dashboard stats: ${error.message}`);
    }
  }

  /**
   * Get system health status
   * @param {Number} timeWindowMinutes - Time window to check
   * @returns {Object} System health status
   */
  static async getSystemHealth(timeWindowMinutes = 15) {
    try {
      // Get incomplete games
      const incompleteGames = await models.ScannerGameLog.getIncompleteGames(timeWindowMinutes);

      // Get API health
      const apiHealth = await models.ScannerApiMonitor.getApiHealthStatus(timeWindowMinutes);

      // Get incomplete sequences
      const incompleteSequences = await models.ScannerGameStateHistory.getIncompleteSequences(timeWindowMinutes);

      // Get shoes nearing completion
      const shoesNearingCompletion = await models.ScannerCardShoe.getShoesNearingCompletion();

      // Calculate overall health score
      let healthScore = 100;
      if (incompleteGames.length > 5) healthScore -= 20;
      if (incompleteSequences.length > 10) healthScore -= 15;
      if (apiHealth.some(api => api.health_status === 'unhealthy')) healthScore -= 30;
      if (apiHealth.some(api => api.health_status === 'degraded')) healthScore -= 15;

      const overallStatus = healthScore >= 80 ? 'healthy' : healthScore >= 60 ? 'degraded' : 'unhealthy';

      return {
        overall_status: overallStatus,
        health_score: Math.max(0, healthScore),
        incomplete_games: incompleteGames.length,
        incomplete_sequences: incompleteSequences.length,
        api_health: apiHealth,
        shoes_ending_soon: shoesNearingCompletion.length,
        details: {
          incomplete_games: incompleteGames.slice(0, 5), // Show only first 5
          incomplete_sequences: incompleteSequences.slice(0, 5),
          shoes_ending_soon: shoesNearingCompletion
        }
      };
    } catch (error) {
      throw new Error(`Failed to get system health: ${error.message}`);
    }
  }
}

module.exports = {
  // Model classes
  BaseModel,
  ScannerGameLog,
  ScannerGameResult,
  ScannerGameStateHistory,
  ScannerApiMonitor,
  ScannerCardShoe,

  // Model instances
  ...models,

  // Utilities
  ModelValidator,
  QueryBuilder
};