/**
 * Game Controller
 * Handles HTTP requests for game-related API endpoints
 */

const GameService = require('../services/gameService');
const { formatSuccessResponse, formatErrorResponse } = require('../middleware/validation');
const logger = require('../utils/logger');

class GameController {
  constructor() {
    this.gameService = new GameService();
  }

  /**
   * GET /api/rounds/:roundId
   * Get detailed game information by round ID
   */
  async getGameByRoundId(req, res, next) {
    try {
      const { roundId } = req.params;
      const startTime = Date.now();

      logger.info(`[GET /api/rounds/${roundId}] Request received`);

      const gameDetail = await this.gameService.getGameByRoundId(roundId);

      if (!gameDetail) {
        logger.warn(`[GET /api/rounds/${roundId}] Game not found`);
        return res.status(404).json({
          success: false,
          error: {
            type: 'NOT_FOUND',
            message: '找不到指定的遊戲局號'
          }
        });
      }

      const responseTime = Date.now() - startTime;
      logger.info(`[GET /api/rounds/${roundId}] Success (${responseTime}ms)`);

      res.json(formatSuccessResponse(gameDetail));
    } catch (error) {
      logger.error(`[GET /api/rounds/${req.params.roundId}] Error:`, error);
      next(error);
    }
  }

  /**
   * GET /api/rounds
   * Get games list with filtering and pagination
   */
  async getGamesList(req, res, next) {
    try {
      const startTime = Date.now();
      const filters = req.query;

      logger.info('[GET /api/rounds] Request received with filters:', filters);

      const gamesData = await this.gameService.getGamesList(filters);

      const responseTime = Date.now() - startTime;
      logger.info(`[GET /api/rounds] Success - ${gamesData.data.length} games returned (${responseTime}ms)`);

      res.json(formatSuccessResponse(gamesData));
    } catch (error) {
      logger.error('[GET /api/rounds] Error:', error);
      next(error);
    }
  }

  /**
   * GET /api/rounds/:roundId/states
   * Get game state history by round ID
   */
  async getGameStateHistory(req, res, next) {
    try {
      const { roundId } = req.params;
      const startTime = Date.now();

      logger.info(`[GET /api/rounds/${roundId}/states] Request received`);

      const stateHistory = await this.gameService.getGameStateHistory(roundId);

      if (!stateHistory.states || stateHistory.states.length === 0) {
        logger.warn(`[GET /api/rounds/${roundId}/states] No state history found`);
        return res.status(404).json({
          success: false,
          error: {
            type: 'NOT_FOUND',
            message: '找不到指定局號的狀態歷程'
          }
        });
      }

      const responseTime = Date.now() - startTime;
      logger.info(`[GET /api/rounds/${roundId}/states] Success - ${stateHistory.states.length} states (${responseTime}ms)`);

      res.json(formatSuccessResponse(stateHistory));
    } catch (error) {
      logger.error(`[GET /api/rounds/${req.params.roundId}/states] Error:`, error);
      next(error);
    }
  }

  /**
   * GET /api/rounds/:roundId/monitor
   * Get API monitor data by round ID
   */
  async getApiMonitorData(req, res, next) {
    try {
      const { roundId } = req.params;
      const startTime = Date.now();

      logger.info(`[GET /api/rounds/${roundId}/monitor] Request received`);

      const monitorData = await this.gameService.getApiMonitorData(roundId);

      const responseTime = Date.now() - startTime;
      logger.info(`[GET /api/rounds/${roundId}/monitor] Success - ${monitorData.apiCalls.length} API calls (${responseTime}ms)`);

      res.json(formatSuccessResponse(monitorData));
    } catch (error) {
      logger.error(`[GET /api/rounds/${req.params.roundId}/monitor] Error:`, error);
      next(error);
    }
  }

  /**
   * GET /api/stats
   * Get statistics overview
   */
  async getGameStats(req, res, next) {
    try {
      const startTime = Date.now();
      const { period, merchantCode } = req.query;

      logger.info('[GET /api/stats] Request received with params:', { period, merchantCode });

      const stats = await this.gameService.getGameStats(period, merchantCode);

      const responseTime = Date.now() - startTime;
      logger.info(`[GET /api/stats] Success (${responseTime}ms)`);

      res.json(formatSuccessResponse(stats));
    } catch (error) {
      logger.error('[GET /api/stats] Error:', error);
      next(error);
    }
  }

  /**
   * GET /api/result-types
   * Get available result types
   */
  async getResultTypes(req, res, next) {
    try {
      const startTime = Date.now();

      logger.info('[GET /api/result-types] Request received');

      const resultTypes = await this.gameService.getResultTypes();

      const responseTime = Date.now() - startTime;
      logger.info(`[GET /api/result-types] Success (${responseTime}ms)`);

      res.json(formatSuccessResponse(resultTypes));
    } catch (error) {
      logger.error('[GET /api/result-types] Error:', error);
      next(error);
    }
  }

  /**
   * GET /api/rounds/search
   * Search games by round ID (for autocomplete/search functionality)
   */
  async searchRounds(req, res, next) {
    try {
      const startTime = Date.now();
      const { q: query, limit = 10 } = req.query;

      if (!query || query.length < 2) {
        return res.status(400).json({
          success: false,
          error: {
            type: 'VALIDATION_ERROR',
            message: '搜尋關鍵字至少需要2個字元'
          }
        });
      }

      logger.info('[GET /api/rounds/search] Request received with query:', query);

      // Use the games list method with search filter
      const searchFilters = {
        limit: parseInt(limit),
        roundIdPattern: query // Add pattern matching in service if needed
      };

      const searchResults = await this.gameService.getGamesList(searchFilters);

      const responseTime = Date.now() - startTime;
      logger.info(`[GET /api/rounds/search] Success - ${searchResults.data.length} results (${responseTime}ms)`);

      res.json(formatSuccessResponse(searchResults.data));
    } catch (error) {
      logger.error('[GET /api/rounds/search] Error:', error);
      next(error);
    }
  }

  /**
   * GET /api/rounds/:roundId/result
   * Get game result only (lightweight endpoint)
   */
  async getGameResult(req, res, next) {
    try {
      const { roundId } = req.params;
      const startTime = Date.now();

      logger.info(`[GET /api/rounds/${roundId}/result] Request received`);

      const gameDetail = await this.gameService.getGameByRoundId(roundId);

      if (!gameDetail) {
        logger.warn(`[GET /api/rounds/${roundId}/result] Game not found`);
        return res.status(404).json({
          success: false,
          error: {
            type: 'NOT_FOUND',
            message: '找不到指定的遊戲局號'
          }
        });
      }

      // Return only result data
      const resultData = {
        roundId: gameDetail.roundId,
        result: gameDetail.result
      };

      const responseTime = Date.now() - startTime;
      logger.info(`[GET /api/rounds/${roundId}/result] Success (${responseTime}ms)`);

      res.json(formatSuccessResponse(resultData));
    } catch (error) {
      logger.error(`[GET /api/rounds/${req.params.roundId}/result] Error:`, error);
      next(error);
    }
  }

  /**
   * GET /api/rounds/:roundId/full
   * Get complete game information (game + result + states + monitor)
   */
  async getFullGameInfo(req, res, next) {
    try {
      const { roundId } = req.params;
      const startTime = Date.now();

      logger.info(`[GET /api/rounds/${roundId}/full] Request received`);

      // Get all data in parallel for better performance
      const [gameDetail, stateHistory, monitorData] = await Promise.all([
        this.gameService.getGameByRoundId(roundId),
        this.gameService.getGameStateHistory(roundId),
        this.gameService.getApiMonitorData(roundId)
      ]);

      if (!gameDetail) {
        logger.warn(`[GET /api/rounds/${roundId}/full] Game not found`);
        return res.status(404).json({
          success: false,
          error: {
            type: 'NOT_FOUND',
            message: '找不到指定的遊戲局號'
          }
        });
      }

      const fullGameInfo = {
        ...gameDetail,
        states: stateHistory.states || [],
        apiCalls: monitorData.apiCalls || []
      };

      const responseTime = Date.now() - startTime;
      logger.info(`[GET /api/rounds/${roundId}/full] Success (${responseTime}ms)`);

      res.json(formatSuccessResponse(fullGameInfo));
    } catch (error) {
      logger.error(`[GET /api/rounds/${req.params.roundId}/full] Error:`, error);
      next(error);
    }
  }
}

module.exports = GameController;