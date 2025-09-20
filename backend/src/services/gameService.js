/**
 * Game Service
 * Business logic for game round queries and operations
 */

const {
  GameLogDao,
  GameResultDao,
  GameStateHistoryDao,
  ApiMonitorDao,
  CardShoeDao
} = require('../dao');
const logger = require('../utils/logger');

class GameService {
  constructor() {
    this.gameLogDao = new GameLogDao();
    this.gameResultDao = new GameResultDao();
    this.gameStateHistoryDao = new GameStateHistoryDao();
    this.apiMonitorDao = new ApiMonitorDao();
    this.cardShoeDao = new CardShoeDao();
  }

  /**
   * Get detailed game information by round ID
   */
  async getGameByRoundId(roundId) {
    try {
      logger.info(`Fetching game details for round ID: ${roundId}`);

      // Get main game log
      const gameLog = await this.gameLogDao.findByRoundId(roundId);
      if (!gameLog) {
        return null;
      }

      // Get game result
      const gameResult = await this.gameResultDao.findByRoundId(roundId);

      // Combine data
      const gameDetail = {
        roundId: gameLog.round_id,
        shoeId: gameLog.shoe_id,
        merchantCode: gameLog.merchant_code,
        hall: gameLog.hall,
        tableNo: gameLog.table_no,
        stateSequence: gameLog.state_sequence,
        startTime: gameLog.start_time,
        endTime: gameLog.end_time,
        duration: gameLog.duration,
        pushDomain: gameLog.push_domain,
        hasError: gameLog.has_error,
        result: gameResult ? {
          outcome: gameResult.result,
          bankerCards: this._parseCards(gameResult.banker_cards),
          playerCards: this._parseCards(gameResult.player_cards),
          bankerPoints: gameResult.banker_points,
          playerPoints: gameResult.player_points
        } : null
      };

      logger.info(`Successfully fetched game details for round ID: ${roundId}`);
      return gameDetail;
    } catch (error) {
      logger.error(`Error fetching game by round ID ${roundId}:`, error);
      throw error;
    }
  }

  /**
   * Get games list with filtering and pagination
   */
  async getGamesList(filters = {}) {
    try {
      logger.info('Fetching games list with filters:', filters);

      const {
        page = 1,
        limit = 20,
        startDate,
        endDate,
        result,
        merchantCode,
        hall,
        tableNo,
        hasError
      } = filters;

      // Build filter conditions
      const queryFilters = {
        page: parseInt(page),
        limit: parseInt(limit)
      };

      if (startDate) queryFilters.startDate = startDate;
      if (endDate) queryFilters.endDate = endDate;
      if (merchantCode) queryFilters.merchantCode = merchantCode;
      if (hall) queryFilters.hall = hall;
      if (tableNo) queryFilters.tableNo = tableNo;
      if (hasError !== undefined) queryFilters.hasError = hasError === 'true';

      // Get games from game log
      const gamesData = await this.gameLogDao.findWithFilters(queryFilters);

      if (!gamesData || !gamesData.data) {
        return {
          data: [],
          pagination: {
            page: queryFilters.page,
            limit: queryFilters.limit,
            total: 0,
            totalPages: 0
          }
        };
      }

      // If result filter is specified, get and filter by results
      let filteredGames = gamesData.data;
      if (result) {
        const roundIds = filteredGames.map(game => game.round_id);
        const results = await this.gameResultDao.findByRoundIds(roundIds);
        const resultMap = new Map(results.map(r => [r.round_id, r.result]));

        filteredGames = filteredGames.filter(game =>
          resultMap.get(game.round_id) === result
        );
      }

      // Format response
      const formattedGames = filteredGames.map(game => ({
        roundId: game.round_id,
        shoeId: game.shoe_id,
        merchantCode: game.merchant_code,
        hall: game.hall,
        tableNo: game.table_no,
        startTime: game.start_time,
        duration: game.duration,
        result: game.result || null,
        hasError: game.has_error
      }));

      const response = {
        data: formattedGames,
        pagination: {
          page: gamesData.pagination.page,
          limit: gamesData.pagination.limit,
          total: result ? filteredGames.length : gamesData.pagination.total,
          totalPages: result ? Math.ceil(filteredGames.length / gamesData.pagination.limit) : gamesData.pagination.totalPages
        }
      };

      logger.info(`Successfully fetched ${formattedGames.length} games`);
      return response;
    } catch (error) {
      logger.error('Error fetching games list:', error);
      throw error;
    }
  }

  /**
   * Get game state history by round ID
   */
  async getGameStateHistory(roundId) {
    try {
      logger.info(`Fetching state history for round ID: ${roundId}`);

      const states = await this.gameStateHistoryDao.findByRoundId(roundId);

      const formattedStates = {
        roundId,
        states: states.map(state => ({
          sequenceNo: state.sequence_no,
          status: state.status,
          statusMessage: state.status_message,
          cardInfo: this._parseCardInfo(state.card_info),
          pushAttempted: state.push_attempted,
          pushSuccess: state.push_success,
          pushLatency: state.push_latency,
          createdAt: state.created_at
        }))
      };

      logger.info(`Successfully fetched ${states.length} states for round ID: ${roundId}`);
      return formattedStates;
    } catch (error) {
      logger.error(`Error fetching state history for round ID ${roundId}:`, error);
      throw error;
    }
  }

  /**
   * Get API monitor data by round ID
   */
  async getApiMonitorData(roundId) {
    try {
      logger.info(`Fetching API monitor data for round ID: ${roundId}`);

      const apiCalls = await this.apiMonitorDao.findByRoundId(roundId);

      const formattedData = {
        roundId,
        apiCalls: apiCalls.map(call => ({
          apiType: call.api_type,
          url: call.url,
          responseStatus: call.response_status,
          latency: call.latency,
          isSuccess: call.is_success,
          errorType: call.error_type,
          createdAt: call.created_at
        }))
      };

      logger.info(`Successfully fetched ${apiCalls.length} API calls for round ID: ${roundId}`);
      return formattedData;
    } catch (error) {
      logger.error(`Error fetching API monitor data for round ID ${roundId}:`, error);
      throw error;
    }
  }

  /**
   * Get statistics overview
   */
  async getGameStats(period = 'today', merchantCode = null) {
    try {
      logger.info(`Fetching game statistics for period: ${period}, merchant: ${merchantCode}`);

      const statsFilters = { period };
      if (merchantCode) {
        statsFilters.merchantCode = merchantCode;
      }

      // Get basic stats from game log
      const gameStats = await this.gameLogDao.getStats(statsFilters);

      // Get result distribution from card shoe
      const resultStats = await this.cardShoeDao.getResultDistribution(statsFilters);

      // Get API performance stats
      const apiStats = await this.apiMonitorDao.getPerformanceStats(statsFilters);

      const stats = {
        totalRounds: gameStats.totalRounds || 0,
        todayRounds: gameStats.todayRounds || 0,
        resultDistribution: {
          bankerWins: resultStats.bankerWins || 0,
          playerWins: resultStats.playerWins || 0,
          ties: resultStats.ties || 0
        },
        avgLatency: apiStats.avgLatency || 0,
        successRate: apiStats.successRate || 100,
        errorStats: {
          totalErrors: apiStats.totalErrors || 0,
          errorTypes: apiStats.errorTypes || {}
        }
      };

      logger.info('Successfully fetched game statistics');
      return stats;
    } catch (error) {
      logger.error('Error fetching game statistics:', error);
      throw error;
    }
  }

  /**
   * Get available result types
   */
  async getResultTypes() {
    try {
      const types = ['Banker Win', 'Player Win', 'Tie'];
      logger.info('Fetched result types');
      return { types };
    } catch (error) {
      logger.error('Error fetching result types:', error);
      throw error;
    }
  }

  /**
   * Helper method to parse card data
   */
  _parseCards(cardsData) {
    if (!cardsData) return [];
    try {
      return typeof cardsData === 'string' ? JSON.parse(cardsData) : cardsData;
    } catch (error) {
      logger.warn('Failed to parse card data:', cardsData);
      return [];
    }
  }

  /**
   * Helper method to parse card info
   */
  _parseCardInfo(cardInfo) {
    if (!cardInfo) return null;
    try {
      return typeof cardInfo === 'string' ? JSON.parse(cardInfo) : cardInfo;
    } catch (error) {
      logger.warn('Failed to parse card info:', cardInfo);
      return null;
    }
  }
}

module.exports = GameService;