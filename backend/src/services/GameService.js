/**
 * GameService
 * Business logic for game queries, statistics, and data analysis
 * Coordinates between multiple DAOs to provide comprehensive game information
 */

const BaseService = require('./BaseService');

class GameService extends BaseService {
  constructor() {
    super();
    this.cacheTimeout = 2 * 60 * 1000; // 2 minutes for game data
  }

  /**
   * Get complete game information by round ID
   * Includes game log, result, state history, and related data
   * @param {String} roundId - Round ID
   * @returns {Object} Complete game information
   */
  async getGameByRoundId(roundId) {
    return this.executeOperation(async () => {
      this.validateRequired({ roundId }, ['roundId']);

      return this.getCached(`game:${roundId}`, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const gameResultDAO = this.getDAO('ScannerGameResult');
        const stateHistoryDAO = this.getDAO('ScannerGameStateHistory');
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        // Get main game information
        const gameLog = await gameLogDAO.getGameByRoundId(roundId);
        if (!gameLog) {
          throw new Error(`Game not found for round ID: ${roundId}`);
        }

        // Get parallel data
        const [gameResult, stateHistory, apiMonitorData] = await Promise.all([
          gameResultDAO.findById(roundId),
          stateHistoryDAO.getStateHistory(roundId),
          apiMonitorDAO.findByRoundId(roundId)
        ]);

        return {
          gameLog,
          gameResult,
          stateHistory: stateHistory || [],
          apiMonitorData: apiMonitorData || [],
          performance: {
            totalStates: stateHistory?.length || 0,
            totalApiCalls: apiMonitorData?.length || 0,
            avgApiLatency: this.calculateAvgLatency(apiMonitorData),
            hasErrors: gameLog.has_error || this.hasApiErrors(apiMonitorData)
          }
        };
      });
    }, 'getGameByRoundId', { roundId });
  }

  /**
   * Get games list with advanced filtering and pagination
   * @param {Object} filters - Filter conditions
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated games list with metadata
   */
  async getGamesList(filters = {}, pagination = {}) {
    return this.executeOperation(async () => {
      const validatedPagination = this.validatePagination(pagination);
      const validatedFilters = this.validateFilters(filters);

      const cacheKey = `games:${JSON.stringify({ filters: validatedFilters, pagination: validatedPagination })}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const result = await gameLogDAO.getGamesList(validatedFilters, validatedPagination);

        // Enrich with summary statistics
        if (result.data && result.data.length > 0) {
          const stats = this.calculateListStats(result.data);
          result.meta = {
            ...result.meta,
            stats
          };
        }

        return result;
      }, 60000); // 1 minute cache for lists
    }, 'getGamesList', { filtersCount: Object.keys(filters).length, page: pagination.page });
  }

  /**
   * Get game state history for a specific round
   * @param {String} roundId - Round ID
   * @param {Object} options - Additional options
   * @returns {Array} State history with analysis
   */
  async getGameStateHistory(roundId, options = {}) {
    return this.executeOperation(async () => {
      this.validateRequired({ roundId }, ['roundId']);

      return this.getCached(`states:${roundId}`, async () => {
        const stateHistoryDAO = this.getDAO('ScannerGameStateHistory');
        const states = await stateHistoryDAO.getStateHistory(roundId);

        if (!states || states.length === 0) {
          return [];
        }

        // Analyze state flow
        const analysis = this.analyzeStateFlow(states);

        return {
          states,
          analysis,
          summary: {
            totalStates: states.length,
            duration: this.calculateStateDuration(states),
            stateSequence: states.map(s => s.status).join('->'),
            hasErrors: states.some(s => s.status === 'E'),
            pushSuccessRate: this.calculatePushSuccessRate(states)
          }
        };
      });
    }, 'getGameStateHistory', { roundId });
  }

  /**
   * Get game statistics for dashboard and reporting
   * @param {Object} dateRange - Date range and additional filters
   * @returns {Object} Comprehensive game statistics
   */
  async getGameStats(dateRange = {}) {
    return this.executeOperation(async () => {
      const validatedDateRange = dateRange.startDate && dateRange.endDate
        ? this.validateDateRange(dateRange)
        : this.getDefaultDateRange();

      const cacheKey = `stats:${validatedDateRange.startDate}:${validatedDateRange.endDate}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const gameResultDAO = this.getDAO('ScannerGameResult');
        const cardShoeDAO = this.getDAO('ScannerCardShoe');

        // Get parallel statistics
        const [gameStats, resultStats, shoeStats] = await Promise.all([
          gameLogDAO.getGameStats(validatedDateRange),
          gameResultDAO.getResultStats(validatedDateRange),
          cardShoeDAO.getShoeStats(validatedDateRange)
        ]);

        // Calculate derived metrics
        const derivedStats = this.calculateDerivedStats(gameStats, resultStats, shoeStats);

        return {
          period: {
            startDate: validatedDateRange.startDate,
            endDate: validatedDateRange.endDate,
            days: Math.ceil((validatedDateRange.end - validatedDateRange.start) / (24 * 60 * 60 * 1000))
          },
          games: gameStats,
          results: resultStats,
          shoes: shoeStats,
          derived: derivedStats,
          performance: {
            avgGameDuration: gameStats.avgDuration,
            errorRate: gameStats.errorRate,
            avgLatency: gameStats.avgLatency,
            completionRate: derivedStats.completionRate
          }
        };
      }, 5 * 60 * 1000); // 5 minutes cache for stats
    }, 'getGameStats', {
      startDate: dateRange.startDate,
      endDate: dateRange.endDate
    });
  }

  /**
   * Get result types with counts
   * @param {Object} filters - Optional filters
   * @returns {Array} Result types with statistics
   */
  async getResultTypes(filters = {}) {
    return this.executeOperation(async () => {
      const cacheKey = `result-types:${JSON.stringify(filters)}`;

      return this.getCached(cacheKey, async () => {
        const gameResultDAO = this.getDAO('ScannerGameResult');
        const results = await gameResultDAO.getResultTypes(filters);

        // Calculate percentages and trends
        const total = results.reduce((sum, result) => sum + result.count, 0);

        return results.map(result => ({
          ...result,
          percentage: total > 0 ? ((result.count / total) * 100).toFixed(2) : 0,
          expectedPercentage: this.getExpectedPercentage(result.result)
        }));
      }, 60000); // 1 minute cache
    }, 'getResultTypes', { filtersCount: Object.keys(filters).length });
  }

  /**
   * Get recent game activity
   * @param {Number} limit - Number of recent games
   * @returns {Array} Recent games with status
   */
  async getRecentGames(limit = 10) {
    return this.executeOperation(async () => {
      const validatedLimit = Math.min(50, Math.max(1, limit));

      return this.getCached(`recent:${validatedLimit}`, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');

        const games = await gameLogDAO.find(
          {},
          {
            orderBy: 'start_time DESC',
            limit: validatedLimit,
            fields: [
              'round_id', 'merchant_code', 'hall', 'table_no',
              'start_time', 'end_time', 'duration', 'has_error', 'state_sequence'
            ]
          }
        );

        // Enrich with status analysis
        return games.map(game => ({
          ...game,
          status: this.determineGameStatus(game),
          isRecent: this.isRecentGame(game.start_time),
          durationCategory: this.categorizeDuration(game.duration)
        }));
      }, 10000); // 10 seconds cache for recent data
    }, 'getRecentGames', { limit: validatedLimit });
  }

  /**
   * Search games by various criteria
   * @param {Object} searchParams - Search parameters
   * @returns {Object} Search results with highlights
   */
  async searchGames(searchParams) {
    return this.executeOperation(async () => {
      const { query, type = 'round_id', filters = {}, pagination = {} } = searchParams;

      this.validateRequired({ query }, ['query']);

      const validatedPagination = this.validatePagination(pagination);
      const searchFilters = this.buildSearchFilters(query, type, filters);

      const gameLogDAO = this.getDAO('ScannerGameLog');
      const results = await gameLogDAO.find(searchFilters, validatedPagination);

      return {
        results,
        searchMeta: {
          query,
          type,
          resultCount: results.length,
          searchFilters
        }
      };
    }, 'searchGames', { query, type });
  }

  /**
   * Get games by shoe ID with detailed analysis
   * @param {String} shoeId - Shoe ID
   * @param {Object} options - Additional options
   * @returns {Object} Shoe games with analysis
   */
  async getGamesByShoe(shoeId, options = {}) {
    return this.executeOperation(async () => {
      this.validateRequired({ shoeId }, ['shoeId']);

      return this.getCached(`shoe:${shoeId}`, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const gameResultDAO = this.getDAO('ScannerGameResult');

        // Get all games for this shoe
        const games = await gameLogDAO.find({ shoe_id: shoeId }, {
          orderBy: 'start_time ASC'
        });

        if (!games || games.length === 0) {
          return {
            shoeId,
            games: [],
            analysis: this.getEmptyShoeAnalysis()
          };
        }

        // Get results for all games in shoe
        const roundIds = games.map(game => game.round_id);
        const results = await gameResultDAO.findByRoundIds(roundIds);

        // Combine games with results
        const gamesWithResults = games.map(game => {
          const result = results.find(r => r.round_id === game.round_id);
          return { ...game, result };
        });

        // Analyze shoe patterns
        const analysis = this.analyzeShoePatterns(gamesWithResults);

        return {
          shoeId,
          games: gamesWithResults,
          analysis,
          summary: {
            totalGames: games.length,
            completedGames: games.filter(g => g.end_time).length,
            errorGames: games.filter(g => g.has_error).length,
            avgDuration: games.reduce((sum, g) => sum + (g.duration || 0), 0) / games.length
          }
        };
      });
    }, 'getGamesByShoe', { shoeId });
  }

  /**
   * Get table activity summary
   * @param {String} merchantCode - Merchant code
   * @param {String} hall - Hall identifier
   * @param {String} tableNo - Table number
   * @param {Object} dateRange - Date range for analysis
   * @returns {Object} Table activity summary
   */
  async getTableActivity(merchantCode, hall, tableNo, dateRange) {
    return this.executeOperation(async () => {
      this.validateRequired({ merchantCode, hall, tableNo }, ['merchantCode', 'hall', 'tableNo']);
      const validatedDateRange = dateRange ? this.validateDateRange(dateRange) : this.getDefaultDateRange();

      const cacheKey = `table:${merchantCode}:${hall}:${tableNo}:${validatedDateRange.startDate}:${validatedDateRange.endDate}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');

        const filters = {
          merchant_code: merchantCode,
          hall: hall,
          table_no: tableNo,
          start_time: { $gte: validatedDateRange.startDate, $lte: validatedDateRange.endDate }
        };

        const games = await gameLogDAO.find(filters, {
          orderBy: 'start_time DESC'
        });

        const activity = this.analyzeTableActivity(games);

        return {
          table: { merchantCode, hall, tableNo },
          period: validatedDateRange,
          games: games.slice(0, 50), // Return latest 50 games
          activity,
          summary: {
            totalGames: games.length,
            errorCount: games.filter(g => g.has_error).length,
            avgDuration: games.length > 0 ? games.reduce((sum, g) => sum + (g.duration || 0), 0) / games.length : 0,
            lastActivity: games.length > 0 ? games[0].start_time : null
          }
        };
      });
    }, 'getTableActivity', { merchantCode, hall, tableNo });
  }

  /**
   * Get merchant performance overview
   * @param {String} merchantCode - Merchant code
   * @param {Object} dateRange - Date range for analysis
   * @returns {Object} Merchant performance overview
   */
  async getMerchantPerformance(merchantCode, dateRange) {
    return this.executeOperation(async () => {
      this.validateRequired({ merchantCode }, ['merchantCode']);
      const validatedDateRange = dateRange ? this.validateDateRange(dateRange) : this.getDefaultDateRange();

      const cacheKey = `merchant:${merchantCode}:${validatedDateRange.startDate}:${validatedDateRange.endDate}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const gameResultDAO = this.getDAO('ScannerGameResult');

        const filters = {
          merchant_code: merchantCode,
          start_time: { $gte: validatedDateRange.startDate, $lte: validatedDateRange.endDate }
        };

        // Get parallel data
        const [games, halls, tables] = await Promise.all([
          gameLogDAO.find(filters),
          gameLogDAO.getDistinct('hall', filters),
          gameLogDAO.getDistinct('table_no', filters)
        ]);

        const performance = this.analyzeMerchantPerformance(games);

        return {
          merchantCode,
          period: validatedDateRange,
          overview: {
            totalGames: games.length,
            totalHalls: halls.length,
            totalTables: tables.length,
            errorRate: games.length > 0 ? (games.filter(g => g.has_error).length / games.length * 100).toFixed(2) : 0,
            avgDuration: games.length > 0 ? Math.round(games.reduce((sum, g) => sum + (g.duration || 0), 0) / games.length) : 0
          },
          performance,
          halls: halls.map(hall => ({
            hall,
            gameCount: games.filter(g => g.hall === hall).length
          })),
          busyTables: this.getBusyTables(games, tables)
        };
      });
    }, 'getMerchantPerformance', { merchantCode });
  }

  // Private helper methods

  /**
   * Validate filter parameters
   * @param {Object} filters - Filters to validate
   * @returns {Object} Validated filters
   */
  validateFilters(filters) {
    const validatedFilters = {};

    // Date range validation
    if (filters.startDate && filters.endDate) {
      const dateRange = this.validateDateRange(filters);
      validatedFilters.startDate = dateRange.startDate;
      validatedFilters.endDate = dateRange.endDate;
    }

    // String filters
    ['merchant_code', 'hall', 'table_no', 'result'].forEach(field => {
      if (filters[field]) {
        validatedFilters[field] = String(filters[field]).trim();
      }
    });

    // Boolean filters
    if (typeof filters.has_error === 'boolean') {
      validatedFilters.has_error = filters.has_error;
    }

    return validatedFilters;
  }

  /**
   * Calculate average latency from API monitor data
   * @param {Array} apiData - API monitor data
   * @returns {Number} Average latency in ms
   */
  calculateAvgLatency(apiData) {
    if (!apiData || apiData.length === 0) return 0;

    const totalLatency = apiData.reduce((sum, api) => sum + (api.latency || 0), 0);
    return Math.round(totalLatency / apiData.length);
  }

  /**
   * Check if API data contains errors
   * @param {Array} apiData - API monitor data
   * @returns {Boolean} True if errors found
   */
  hasApiErrors(apiData) {
    if (!apiData || apiData.length === 0) return false;
    return apiData.some(api => !api.is_success || api.response_status >= 400);
  }

  /**
   * Calculate statistics for a list of games
   * @param {Array} games - Games array
   * @returns {Object} List statistics
   */
  calculateListStats(games) {
    if (!games || games.length === 0) return {};

    const totalDuration = games.reduce((sum, game) => sum + (game.duration || 0), 0);
    const errorCount = games.filter(game => game.has_error).length;

    return {
      totalGames: games.length,
      avgDuration: Math.round(totalDuration / games.length),
      errorRate: ((errorCount / games.length) * 100).toFixed(2),
      errorCount,
      merchants: [...new Set(games.map(g => g.merchant_code))].length,
      tables: [...new Set(games.map(g => `${g.hall}-${g.table_no}`))].length
    };
  }

  /**
   * Analyze state flow patterns
   * @param {Array} states - State history array
   * @returns {Object} State flow analysis
   */
  analyzeStateFlow(states) {
    if (!states || states.length === 0) return {};

    const stateTransitions = [];
    for (let i = 1; i < states.length; i++) {
      stateTransitions.push({
        from: states[i - 1].status,
        to: states[i].status,
        duration: new Date(states[i].created_at) - new Date(states[i - 1].created_at)
      });
    }

    return {
      transitions: stateTransitions,
      longestTransition: stateTransitions.reduce((max, t) => t.duration > max.duration ? t : max, { duration: 0 }),
      stateDistribution: this.calculateStateDistribution(states),
      anomalies: this.detectStateAnomalies(states)
    };
  }

  /**
   * Calculate state duration from start to end
   * @param {Array} states - State history
   * @returns {Number} Duration in ms
   */
  calculateStateDuration(states) {
    if (!states || states.length < 2) return 0;

    const firstState = new Date(states[0].created_at);
    const lastState = new Date(states[states.length - 1].created_at);

    return lastState - firstState;
  }

  /**
   * Calculate push success rate from states
   * @param {Array} states - State history
   * @returns {Number} Success rate percentage
   */
  calculatePushSuccessRate(states) {
    if (!states || states.length === 0) return 0;

    const pushAttempts = states.filter(s => s.push_attempted);
    if (pushAttempts.length === 0) return 0;

    const successful = pushAttempts.filter(s => s.push_success);
    return ((successful.length / pushAttempts.length) * 100).toFixed(2);
  }

  /**
   * Calculate derived statistics from multiple data sources
   * @param {Object} gameStats - Game statistics
   * @param {Object} resultStats - Result statistics
   * @param {Object} shoeStats - Shoe statistics
   * @returns {Object} Derived metrics
   */
  calculateDerivedStats(gameStats, resultStats, shoeStats) {
    const totalGames = gameStats.totalGames || 0;
    const completedGames = totalGames - (gameStats.errorCount || 0);

    return {
      completionRate: totalGames > 0 ? ((completedGames / totalGames) * 100).toFixed(2) : 0,
      gamesPerShoe: shoeStats.totalShoes > 0 ? (totalGames / shoeStats.totalShoes).toFixed(1) : 0,
      avgGamesPerDay: gameStats.avgGamesPerDay || 0,
      peakHourActivity: gameStats.peakHour || 'N/A',
      efficiency: this.calculateEfficiency(gameStats, resultStats)
    };
  }

  /**
   * Get default date range (last 7 days)
   * @returns {Object} Default date range
   */
  getDefaultDateRange() {
    const endDate = new Date();
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 7);

    return {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      start: startDate,
      end: endDate
    };
  }

  /**
   * Get expected percentage for result type
   * @param {String} resultType - Result type
   * @returns {Number} Expected percentage
   */
  getExpectedPercentage(resultType) {
    const expectedRates = {
      'Banker Win': 45.8,
      'Player Win': 44.6,
      'Tie': 9.6
    };

    return expectedRates[resultType] || 0;
  }

  /**
   * Determine game status based on game data
   * @param {Object} game - Game object
   * @returns {String} Game status
   */
  determineGameStatus(game) {
    if (game.has_error) return 'error';
    if (!game.end_time) return 'in_progress';
    if (game.duration && game.duration < 30) return 'quick';
    if (game.duration && game.duration > 300) return 'slow';
    return 'completed';
  }

  /**
   * Check if game is recent (within last hour)
   * @param {String} startTime - Game start time
   * @returns {Boolean} True if recent
   */
  isRecentGame(startTime) {
    const gameTime = new Date(startTime);
    const anHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    return gameTime > anHourAgo;
  }

  /**
   * Categorize game duration
   * @param {Number} duration - Duration in seconds
   * @returns {String} Duration category
   */
  categorizeDuration(duration) {
    if (!duration) return 'unknown';
    if (duration < 60) return 'fast';
    if (duration < 180) return 'normal';
    if (duration < 300) return 'slow';
    return 'very_slow';
  }

  /**
   * Build search filters based on query and type
   * @param {String} query - Search query
   * @param {String} type - Search type
   * @param {Object} additionalFilters - Additional filters
   * @returns {Object} Search filters
   */
  buildSearchFilters(query, type, additionalFilters) {
    const filters = { ...additionalFilters };

    switch (type) {
      case 'round_id':
        filters.round_id = query;
        break;
      case 'merchant_code':
        filters.merchant_code = query;
        break;
      case 'table':
        if (query.includes('-')) {
          const [hall, tableNo] = query.split('-');
          filters.hall = hall;
          filters.table_no = tableNo;
        }
        break;
      default:
        // General search across multiple fields
        filters.$or = [
          { round_id: { $like: `%${query}%` } },
          { merchant_code: { $like: `%${query}%` } },
          { hall: { $like: `%${query}%` } }
        ];
    }

    return filters;
  }

  /**
   * Calculate state distribution
   * @param {Array} states - State history
   * @returns {Object} State distribution
   */
  calculateStateDistribution(states) {
    const distribution = {};
    states.forEach(state => {
      distribution[state.status] = (distribution[state.status] || 0) + 1;
    });
    return distribution;
  }

  /**
   * Detect state anomalies
   * @param {Array} states - State history
   * @returns {Array} Detected anomalies
   */
  detectStateAnomalies(states) {
    const anomalies = [];

    // Check for unexpected state sequences
    const expectedSequence = ['S', 'P', 'D', 'I', 'G'];
    const actualSequence = states.map(s => s.status);

    expectedSequence.forEach((expectedState, index) => {
      if (actualSequence[index] && actualSequence[index] !== expectedState) {
        anomalies.push({
          type: 'unexpected_state',
          expected: expectedState,
          actual: actualSequence[index],
          position: index
        });
      }
    });

    return anomalies;
  }

  /**
   * Calculate efficiency metrics
   * @param {Object} gameStats - Game statistics
   * @param {Object} resultStats - Result statistics
   * @returns {Number} Efficiency score
   */
  calculateEfficiency(gameStats, resultStats) {
    if (!gameStats.avgDuration || !gameStats.totalGames) return 0;

    const baseScore = 100;
    const durationPenalty = Math.max(0, (gameStats.avgDuration - 120) / 10); // Penalty for >2min games
    const errorPenalty = (gameStats.errorRate || 0) * 2; // 2 points per % error rate

    return Math.max(0, baseScore - durationPenalty - errorPenalty).toFixed(1);
  }

  /**
   * Get empty shoe analysis structure
   * @returns {Object} Empty shoe analysis
   */
  getEmptyShoeAnalysis() {
    return {
      patterns: [],
      trends: {},
      efficiency: 0,
      anomalies: []
    };
  }

  /**
   * Analyze shoe patterns from games with results
   * @param {Array} gamesWithResults - Games array with results
   * @returns {Object} Shoe pattern analysis
   */
  analyzeShoePatterns(gamesWithResults) {
    if (!gamesWithResults || gamesWithResults.length === 0) {
      return this.getEmptyShoeAnalysis();
    }

    const results = gamesWithResults.filter(g => g.result).map(g => g.result.result);
    const patterns = this.detectGamePatterns(results);

    return {
      patterns,
      resultSequence: results.join('->'),
      streaks: this.calculateStreaks(results),
      distribution: this.calculateResultDistribution(results),
      efficiency: this.calculateShoeEfficiency(gamesWithResults)
    };
  }

  /**
   * Analyze table activity patterns
   * @param {Array} games - Games array
   * @returns {Object} Table activity analysis
   */
  analyzeTableActivity(games) {
    if (!games || games.length === 0) {
      return {
        hourlyDistribution: {},
        peakHours: [],
        quietPeriods: [],
        utilizationRate: 0
      };
    }

    const hourlyGames = {};
    games.forEach(game => {
      const hour = new Date(game.start_time).getHours();
      hourlyGames[hour] = (hourlyGames[hour] || 0) + 1;
    });

    const hours = Object.keys(hourlyGames).map(Number).sort((a, b) => a - b);
    const gameCounts = hours.map(hour => hourlyGames[hour]);
    const avgGamesPerHour = gameCounts.reduce((sum, count) => sum + count, 0) / gameCounts.length;

    return {
      hourlyDistribution: hourlyGames,
      peakHours: hours.filter(hour => hourlyGames[hour] > avgGamesPerHour * 1.5),
      quietPeriods: hours.filter(hour => hourlyGames[hour] < avgGamesPerHour * 0.5),
      utilizationRate: Math.min(100, (games.length / 24) * 4.17).toFixed(2) // Assuming max 24 games/hour
    };
  }

  /**
   * Analyze merchant performance
   * @param {Array} games - Games array
   * @returns {Object} Merchant performance analysis
   */
  analyzeMerchantPerformance(games) {
    if (!games || games.length === 0) {
      return {
        efficiency: 0,
        reliability: 0,
        consistency: 0,
        trends: {}
      };
    }

    const totalDuration = games.reduce((sum, g) => sum + (g.duration || 0), 0);
    const errorCount = games.filter(g => g.has_error).length;
    const avgDuration = totalDuration / games.length;

    return {
      efficiency: this.calculateMerchantEfficiency(avgDuration, errorCount, games.length),
      reliability: ((games.length - errorCount) / games.length * 100).toFixed(2),
      consistency: this.calculateConsistency(games),
      trends: this.calculateMerchantTrends(games)
    };
  }

  /**
   * Get busy tables ranking
   * @param {Array} games - Games array
   * @param {Array} tables - Tables array
   * @returns {Array} Busy tables ranking
   */
  getBusyTables(games, tables) {
    const tableActivity = {};

    games.forEach(game => {
      const tableKey = `${game.hall}-${game.table_no}`;
      if (!tableActivity[tableKey]) {
        tableActivity[tableKey] = {
          hall: game.hall,
          tableNo: game.table_no,
          gameCount: 0,
          errorCount: 0
        };
      }
      tableActivity[tableKey].gameCount++;
      if (game.has_error) {
        tableActivity[tableKey].errorCount++;
      }
    });

    return Object.values(tableActivity)
      .sort((a, b) => b.gameCount - a.gameCount)
      .slice(0, 10); // Top 10 busy tables
  }

  /**
   * Detect game patterns in results
   * @param {Array} results - Results array
   * @returns {Array} Detected patterns
   */
  detectGamePatterns(results) {
    const patterns = [];

    // Simple pattern detection (could be enhanced)
    for (let i = 0; i < results.length - 2; i++) {
      const pattern = results.slice(i, i + 3);
      if (pattern.every(r => r === pattern[0])) {
        patterns.push({
          type: 'streak',
          pattern: pattern[0],
          length: 3,
          position: i
        });
      }
    }

    return patterns;
  }

  /**
   * Calculate streaks in results
   * @param {Array} results - Results array
   * @returns {Object} Streak analysis
   */
  calculateStreaks(results) {
    if (!results || results.length === 0) return {};

    const streaks = { banker: 0, player: 0, tie: 0 };
    let currentStreak = { type: null, length: 0 };
    let maxStreaks = { banker: 0, player: 0, tie: 0 };

    results.forEach(result => {
      const type = result.toLowerCase().includes('banker') ? 'banker' :
                   result.toLowerCase().includes('player') ? 'player' : 'tie';

      if (currentStreak.type === type) {
        currentStreak.length++;
      } else {
        if (currentStreak.type) {
          maxStreaks[currentStreak.type] = Math.max(maxStreaks[currentStreak.type], currentStreak.length);
        }
        currentStreak = { type, length: 1 };
      }
    });

    if (currentStreak.type) {
      maxStreaks[currentStreak.type] = Math.max(maxStreaks[currentStreak.type], currentStreak.length);
    }

    return maxStreaks;
  }

  /**
   * Calculate result distribution
   * @param {Array} results - Results array
   * @returns {Object} Result distribution
   */
  calculateResultDistribution(results) {
    const distribution = { banker: 0, player: 0, tie: 0 };

    results.forEach(result => {
      if (result.toLowerCase().includes('banker')) distribution.banker++;
      else if (result.toLowerCase().includes('player')) distribution.player++;
      else distribution.tie++;
    });

    return distribution;
  }

  /**
   * Calculate shoe efficiency
   * @param {Array} gamesWithResults - Games with results
   * @returns {Number} Efficiency score
   */
  calculateShoeEfficiency(gamesWithResults) {
    if (!gamesWithResults || gamesWithResults.length === 0) return 0;

    const completedGames = gamesWithResults.filter(g => g.end_time && !g.has_error);
    const avgDuration = completedGames.reduce((sum, g) => sum + (g.duration || 0), 0) / completedGames.length;

    return Math.max(0, 100 - (avgDuration - 90) / 10).toFixed(1); // Base on 90s optimal duration
  }

  /**
   * Calculate merchant efficiency
   * @param {Number} avgDuration - Average duration
   * @param {Number} errorCount - Error count
   * @param {Number} totalGames - Total games
   * @returns {Number} Efficiency score
   */
  calculateMerchantEfficiency(avgDuration, errorCount, totalGames) {
    let score = 100;

    // Duration penalty
    if (avgDuration > 120) {
      score -= (avgDuration - 120) / 10;
    }

    // Error penalty
    const errorRate = (errorCount / totalGames) * 100;
    score -= errorRate * 2;

    return Math.max(0, score).toFixed(1);
  }

  /**
   * Calculate consistency score
   * @param {Array} games - Games array
   * @returns {Number} Consistency score
   */
  calculateConsistency(games) {
    if (!games || games.length < 2) return 100;

    const durations = games.map(g => g.duration || 0).filter(d => d > 0);
    if (durations.length === 0) return 0;

    const mean = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    const variance = durations.reduce((sum, d) => sum + Math.pow(d - mean, 2), 0) / durations.length;
    const stdDev = Math.sqrt(variance);

    // Lower standard deviation = higher consistency
    const consistency = Math.max(0, 100 - (stdDev / mean) * 100);
    return consistency.toFixed(1);
  }

  /**
   * Calculate merchant trends
   * @param {Array} games - Games array
   * @returns {Object} Trend analysis
   */
  calculateMerchantTrends(games) {
    if (!games || games.length < 2) {
      return {
        gamesPerDay: 0,
        durationTrend: 'stable',
        errorTrend: 'stable'
      };
    }

    // Simple trend calculation
    const sortedGames = games.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
    const firstHalf = sortedGames.slice(0, Math.floor(sortedGames.length / 2));
    const secondHalf = sortedGames.slice(Math.floor(sortedGames.length / 2));

    const firstHalfAvgDuration = firstHalf.reduce((sum, g) => sum + (g.duration || 0), 0) / firstHalf.length;
    const secondHalfAvgDuration = secondHalf.reduce((sum, g) => sum + (g.duration || 0), 0) / secondHalf.length;

    const durationTrend = secondHalfAvgDuration > firstHalfAvgDuration * 1.1 ? 'increasing' :
                         secondHalfAvgDuration < firstHalfAvgDuration * 0.9 ? 'decreasing' : 'stable';

    return {
      gamesPerDay: (games.length / 7).toFixed(1), // Assuming week's data
      durationTrend,
      errorTrend: 'stable' // Simplified
    };
  }
}

module.exports = GameService;