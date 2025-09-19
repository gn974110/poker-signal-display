/**
 * StatsService
 * Comprehensive statistics service for the poker signal display system
 * Provides high-level statistics overview, dashboard metrics, and analytical insights
 */

const BaseService = require('./BaseService');

class StatsService extends BaseService {
  constructor() {
    super();
    this.cacheTimeout = 2 * 60 * 1000; // 2 minutes for stats data
  }

  /**
   * Get comprehensive statistics overview
   * @param {Object} options - Statistics options
   * @param {String} options.period - Period type (today|week|month|custom)
   * @param {String} options.merchantCode - Filter by merchant code
   * @param {String} options.startDate - Custom start date
   * @param {String} options.endDate - Custom end date
   * @returns {Object} Comprehensive statistics overview
   */
  async getStatsOverview(options = {}) {
    return this.executeOperation(async () => {
      const { period = 'today', merchantCode } = options;
      const dateRange = this.calculateDateRange(period, options);

      const cacheKey = `stats:overview:${period}:${merchantCode || 'all'}:${dateRange.startDate}:${dateRange.endDate}`;

      return this.getCached(cacheKey, async () => {
        // Get data from multiple sources
        const operations = [
          { name: 'games', operation: () => this.getGameStatistics(dateRange, merchantCode) },
          { name: 'results', operation: () => this.getResultStatistics(dateRange, merchantCode) },
          { name: 'performance', operation: () => this.getPerformanceStatistics(dateRange, merchantCode) },
          { name: 'errors', operation: () => this.getErrorStatistics(dateRange, merchantCode) },
          { name: 'today', operation: () => this.getTodayStatistics(merchantCode) }
        ];

        const results = await this.executeParallel(operations);

        // Combine results into comprehensive overview
        const overview = this.combineStatistics(results, dateRange, period);

        return overview;
      });
    }, 'getStatsOverview', { period, merchantCode });
  }

  /**
   * Get dashboard metrics for real-time monitoring
   * @param {Object} options - Dashboard options
   * @returns {Object} Dashboard metrics
   */
  async getDashboardMetrics(options = {}) {
    return this.executeOperation(async () => {
      const { refreshInterval = 30000 } = options; // 30 seconds default

      return this.getCached('stats:dashboard', async () => {
        const now = new Date();
        const lastHour = new Date(now.getTime() - 60 * 60 * 1000);
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const operations = [
          { name: 'realtime', operation: () => this.getRealTimeMetrics(lastHour, now) },
          { name: 'today', operation: () => this.getTodayMetrics(today, now) },
          { name: 'trends', operation: () => this.getTrendMetrics() },
          { name: 'alerts', operation: () => this.getActiveAlerts() }
        ];

        const results = await this.executeParallel(operations);

        return {
          timestamp: now.toISOString(),
          realtime: results.realtime.success ? results.realtime.data : {},
          today: results.today.success ? results.today.data : {},
          trends: results.trends.success ? results.trends.data : {},
          alerts: results.alerts.success ? results.alerts.data : [],
          errors: this.extractErrors(results)
        };
      }, Math.min(refreshInterval, 60000)); // Max 1 minute cache
    }, 'getDashboardMetrics', options);
  }

  /**
   * Get performance analytics for specified time periods
   * @param {Object} dateRange - Date range for analysis
   * @param {Object} groupBy - Grouping options
   * @returns {Object} Performance analytics
   */
  async getPerformanceAnalytics(dateRange, groupBy = {}) {
    return this.executeOperation(async () => {
      const validatedDateRange = this.validateDateRange(dateRange);
      const cacheKey = `stats:performance:${validatedDateRange.startDate}:${validatedDateRange.endDate}:${JSON.stringify(groupBy)}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        // Get performance data
        const [gamePerformance, apiPerformance] = await Promise.all([
          this.analyzeGamePerformance(gameLogDAO, validatedDateRange, groupBy),
          this.analyzeApiPerformance(apiMonitorDAO, validatedDateRange, groupBy)
        ]);

        // Calculate efficiency metrics
        const efficiency = this.calculateEfficiencyMetrics(gamePerformance, apiPerformance);

        // Generate insights
        const insights = this.generatePerformanceInsights(gamePerformance, apiPerformance, efficiency);

        return {
          period: validatedDateRange,
          groupBy,
          game: gamePerformance,
          api: apiPerformance,
          efficiency,
          insights,
          recommendations: this.generatePerformanceRecommendations(insights)
        };
      }, this.cacheTimeout);
    }, 'getPerformanceAnalytics', { dateRange, groupBy });
  }

  /**
   * Get merchant comparison statistics
   * @param {Object} dateRange - Date range for comparison
   * @param {Array} merchantCodes - Specific merchants to compare
   * @returns {Object} Merchant comparison data
   */
  async getMerchantComparison(dateRange, merchantCodes = []) {
    return this.executeOperation(async () => {
      const validatedDateRange = this.validateDateRange(dateRange);
      const cacheKey = `stats:merchants:${validatedDateRange.startDate}:${validatedDateRange.endDate}:${merchantCodes.join(',')}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        // Get merchant statistics
        const merchantStats = await this.getMerchantStatistics(gameLogDAO, apiMonitorDAO, validatedDateRange, merchantCodes);

        // Calculate rankings and comparisons
        const rankings = this.calculateMerchantRankings(merchantStats);
        const comparison = this.generateMerchantComparison(merchantStats);

        return {
          period: validatedDateRange,
          merchants: merchantStats,
          rankings,
          comparison,
          insights: this.generateMerchantInsights(merchantStats, rankings)
        };
      }, this.cacheTimeout);
    }, 'getMerchantComparison', { dateRange, merchantCount: merchantCodes.length });
  }

  /**
   * Get result type statistics and analysis
   * @param {Object} filters - Filters for result analysis
   * @returns {Object} Result type analysis
   */
  async getResultTypeAnalysis(filters = {}) {
    return this.executeOperation(async () => {
      const cacheKey = `stats:results:${JSON.stringify(filters)}`;

      return this.getCached(cacheKey, async () => {
        const gameResultDAO = this.getDAO('ScannerGameResult');
        const cardShoeDAO = this.getDAO('ScannerCardShoe');

        // Get result statistics
        const [resultStats, cardPatterns] = await Promise.all([
          gameResultDAO.getResultAnalysis(filters),
          cardShoeDAO.getCardPatternAnalysis(filters)
        ]);

        // Calculate expected vs actual ratios
        const analysis = this.analyzeResultDistribution(resultStats);

        // Detect patterns and anomalies
        const patterns = this.detectResultPatterns(resultStats, cardPatterns);

        return {
          filters,
          results: resultStats,
          analysis,
          patterns,
          insights: this.generateResultInsights(analysis, patterns)
        };
      }, this.cacheTimeout);
    }, 'getResultTypeAnalysis', { filters });
  }

  // Private helper methods

  /**
   * Calculate date range based on period type
   * @param {String} period - Period type
   * @param {Object} options - Additional options
   * @returns {Object} Calculated date range
   */
  calculateDateRange(period, options) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (period) {
      case 'today':
        return {
          startDate: today.toISOString(),
          endDate: now.toISOString()
        };

      case 'week':
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - 7);
        return {
          startDate: weekStart.toISOString(),
          endDate: now.toISOString()
        };

      case 'month':
        const monthStart = new Date(today);
        monthStart.setDate(today.getDate() - 30);
        return {
          startDate: monthStart.toISOString(),
          endDate: now.toISOString()
        };

      case 'custom':
        if (options.startDate && options.endDate) {
          return this.validateDateRange({
            startDate: options.startDate,
            endDate: options.endDate
          });
        }
        // Fall through to today if custom dates not provided

      default:
        return {
          startDate: today.toISOString(),
          endDate: now.toISOString()
        };
    }
  }

  /**
   * Get game statistics for a date range
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Game statistics
   */
  async getGameStatistics(dateRange, merchantCode) {
    const gameLogDAO = this.getDAO('ScannerGameLog');

    const filters = {
      start_time: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    if (merchantCode) {
      filters.merchant_code = merchantCode;
    }

    const [totalGames, completedGames, errorGames, avgDuration] = await Promise.all([
      gameLogDAO.count(filters),
      gameLogDAO.count({ ...filters, end_time: { $ne: null } }),
      gameLogDAO.count({ ...filters, has_error: true }),
      gameLogDAO.getAverage('duration', filters)
    ]);

    return {
      totalGames,
      completedGames,
      errorGames,
      inProgressGames: totalGames - completedGames,
      errorRate: totalGames > 0 ? ((errorGames / totalGames) * 100).toFixed(2) : 0,
      completionRate: totalGames > 0 ? ((completedGames / totalGames) * 100).toFixed(2) : 0,
      avgDuration: Math.round(avgDuration || 0)
    };
  }

  /**
   * Get result statistics
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Result statistics
   */
  async getResultStatistics(dateRange, merchantCode) {
    const gameResultDAO = this.getDAO('ScannerGameResult');

    const filters = {
      created_at: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    if (merchantCode) {
      filters.merchant_code = merchantCode;
    }

    const resultCounts = await gameResultDAO.getResultDistribution(filters);

    const distribution = {
      bankerWins: 0,
      playerWins: 0,
      ties: 0
    };

    if (resultCounts) {
      resultCounts.forEach(result => {
        switch (result.result) {
          case 'Banker Win':
            distribution.bankerWins = result.count;
            break;
          case 'Player Win':
            distribution.playerWins = result.count;
            break;
          case 'Tie':
            distribution.ties = result.count;
            break;
        }
      });
    }

    const total = distribution.bankerWins + distribution.playerWins + distribution.ties;

    return {
      ...distribution,
      total,
      percentages: total > 0 ? {
        bankerWins: ((distribution.bankerWins / total) * 100).toFixed(2),
        playerWins: ((distribution.playerWins / total) * 100).toFixed(2),
        ties: ((distribution.ties / total) * 100).toFixed(2)
      } : { bankerWins: 0, playerWins: 0, ties: 0 }
    };
  }

  /**
   * Get performance statistics
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Performance statistics
   */
  async getPerformanceStatistics(dateRange, merchantCode) {
    const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

    const filters = {
      created_at: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    if (merchantCode) {
      // Note: API monitor might not have direct merchant filtering
      // This would need to be joined with game data
    }

    const [avgLatency, successfulCalls, totalCalls] = await Promise.all([
      apiMonitorDAO.getAverage('latency', filters),
      apiMonitorDAO.count({ ...filters, is_success: true }),
      apiMonitorDAO.count(filters)
    ]);

    return {
      avgLatency: Math.round(avgLatency || 0),
      totalApiCalls: totalCalls,
      successfulCalls,
      failedCalls: totalCalls - successfulCalls,
      successRate: totalCalls > 0 ? ((successfulCalls / totalCalls) * 100).toFixed(2) : 0
    };
  }

  /**
   * Get error statistics
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Error statistics
   */
  async getErrorStatistics(dateRange, merchantCode) {
    const gameLogDAO = this.getDAO('ScannerGameLog');
    const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

    const gameFilters = {
      start_time: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    const apiFilters = {
      created_at: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    if (merchantCode) {
      gameFilters.merchant_code = merchantCode;
    }

    const [gameErrors, apiErrors] = await Promise.all([
      gameLogDAO.count({ ...gameFilters, has_error: true }),
      apiMonitorDAO.count({ ...apiFilters, is_success: false })
    ]);

    return {
      totalErrors: gameErrors + apiErrors,
      gameErrors,
      apiErrors,
      errorTypes: {} // Could be enhanced with specific error type breakdown
    };
  }

  /**
   * Get today's statistics
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Today's statistics
   */
  async getTodayStatistics(merchantCode) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const todayRange = {
      startDate: today.toISOString(),
      endDate: now.toISOString()
    };

    return this.getGameStatistics(todayRange, merchantCode);
  }

  /**
   * Combine statistics from multiple sources
   * @param {Object} results - Results from parallel operations
   * @param {Object} dateRange - Date range
   * @param {String} period - Period type
   * @returns {Object} Combined statistics
   */
  combineStatistics(results, dateRange, period) {
    const games = results.games.success ? results.games.data : {};
    const resultsData = results.results.success ? results.results.data : {};
    const performance = results.performance.success ? results.performance.data : {};
    const errors = results.errors.success ? results.errors.data : {};
    const today = results.today.success ? results.today.data : {};

    return {
      totalRounds: games.totalGames || 0,
      todayRounds: today.totalGames || 0,
      resultDistribution: {
        bankerWins: resultsData.bankerWins || 0,
        playerWins: resultsData.playerWins || 0,
        ties: resultsData.ties || 0
      },
      avgLatency: performance.avgLatency || 0,
      successRate: parseFloat(performance.successRate) || 100,
      errorStats: {
        totalErrors: errors.totalErrors || 0,
        errorTypes: errors.errorTypes || {}
      },
      meta: {
        period: {
          type: period,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate
        },
        timestamp: new Date().toISOString()
      }
    };
  }

  /**
   * Get real-time metrics for the last period
   * @param {Date} startTime - Start time
   * @param {Date} endTime - End time
   * @returns {Object} Real-time metrics
   */
  async getRealTimeMetrics(startTime, endTime) {
    const timeRange = {
      startDate: startTime.toISOString(),
      endDate: endTime.toISOString()
    };

    return this.getGameStatistics(timeRange);
  }

  /**
   * Get today's metrics
   * @param {Date} startOfDay - Start of day
   * @param {Date} now - Current time
   * @returns {Object} Today's metrics
   */
  async getTodayMetrics(startOfDay, now) {
    const timeRange = {
      startDate: startOfDay.toISOString(),
      endDate: now.toISOString()
    };

    return this.getGameStatistics(timeRange);
  }

  /**
   * Get trend metrics (simplified for now)
   * @returns {Object} Trend metrics
   */
  async getTrendMetrics() {
    // This could be enhanced with actual trend calculation
    return {
      gamesPerHour: 0,
      latencyTrend: 'stable',
      errorTrend: 'decreasing'
    };
  }

  /**
   * Get active alerts (simplified for now)
   * @returns {Array} Active alerts
   */
  async getActiveAlerts() {
    // This could be enhanced with actual alert logic
    return [];
  }

  /**
   * Extract errors from parallel execution results
   * @param {Object} results - Execution results
   * @returns {Array} Array of errors
   */
  extractErrors(results) {
    const errors = [];

    Object.keys(results).forEach(key => {
      if (!results[key].success) {
        errors.push({
          operation: key,
          error: results[key].error
        });
      }
    });

    return errors;
  }

  // Additional methods would be implemented here for:
  // - analyzeGamePerformance()
  // - analyzeApiPerformance()
  // - calculateEfficiencyMetrics()
  // - generatePerformanceInsights()
  // - generatePerformanceRecommendations()
  // - getMerchantStatistics()
  // - calculateMerchantRankings()
  // - generateMerchantComparison()
  // - generateMerchantInsights()
  // - analyzeResultDistribution()
  // - detectResultPatterns()
  // - generateResultInsights()
}

module.exports = StatsService;