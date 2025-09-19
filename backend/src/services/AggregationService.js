/**
 * AggregationService
 * Business logic for data aggregation, statistics calculation, and dashboard data preparation
 * Combines data from multiple sources to provide comprehensive analytics
 */

const BaseService = require('./BaseService');

class AggregationService extends BaseService {
  constructor() {
    super();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes for aggregated data
  }

  /**
   * Get comprehensive dashboard data
   * @param {Object} options - Dashboard options (timeRange, filters)
   * @returns {Object} Complete dashboard data
   */
  async getDashboardData(options = {}) {
    return this.executeOperation(async () => {
      const timeRange = this.validateTimeRange(options);
      const cacheKey = `dashboard:${timeRange.start}:${timeRange.end}`;

      return this.getCached(cacheKey, async () => {
        const operations = [
          { name: 'overview', operation: () => this.getOverviewMetrics(timeRange) },
          { name: 'games', operation: () => this.getGameAggregations(timeRange) },
          { name: 'performance', operation: () => this.getPerformanceAggregations(timeRange) },
          { name: 'results', operation: () => this.getResultAggregations(timeRange) },
          { name: 'trends', operation: () => this.getTrendAggregations(timeRange) }
        ];

        const results = await this.executeParallel(operations);

        return {
          timestamp: new Date().toISOString(),
          period: timeRange,
          overview: results.overview.success ? results.overview.data : {},
          games: results.games.success ? results.games.data : {},
          performance: results.performance.success ? results.performance.data : {},
          results: results.results.success ? results.results.data : {},
          trends: results.trends.success ? results.trends.data : {},
          errors: this.extractErrors(results)
        };
      }, this.cacheTimeout);
    }, 'getDashboardData', { timeRange: `${options.startTime} to ${options.endTime}` });
  }

  /**
   * Get statistical summary for a date range
   * @param {Object} dateRange - Date range for statistics
   * @param {Object} groupBy - Grouping options (hour, day, merchant, table)
   * @returns {Object} Statistical summary
   */
  async getStatisticalSummary(dateRange, groupBy = {}) {
    return this.executeOperation(async () => {
      const validatedDateRange = this.validateDateRange(dateRange);
      const validatedGroupBy = this.validateGroupBy(groupBy);

      const cacheKey = `stats:${validatedDateRange.startDate}:${validatedDateRange.endDate}:${JSON.stringify(validatedGroupBy)}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const gameResultDAO = this.getDAO('ScannerGameResult');
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        // Get aggregated data by group
        const [gameStats, resultStats, apiStats] = await Promise.all([
          this.aggregateGameStatsByGroup(gameLogDAO, validatedDateRange, validatedGroupBy),
          this.aggregateResultStatsByGroup(gameResultDAO, validatedDateRange, validatedGroupBy),
          this.aggregateApiStatsByGroup(apiMonitorDAO, validatedDateRange, validatedGroupBy)
        ]);

        // Combine and calculate derived metrics
        const combined = this.combineAggregatedStats(gameStats, resultStats, apiStats);
        const statistical = this.calculateStatisticalMetrics(combined);

        return {
          period: validatedDateRange,
          groupBy: validatedGroupBy,
          summary: {
            totalGroups: combined.length,
            aggregatedStats: statistical.summary,
            distribution: statistical.distribution,
            outliers: statistical.outliers
          },
          data: combined,
          insights: this.generateStatisticalInsights(statistical)
        };
      }, this.cacheTimeout);
    }, 'getStatisticalSummary', {
      dateRange: `${dateRange.startDate} to ${dateRange.endDate}`,
      groupBy: JSON.stringify(groupBy)
    });
  }

  /**
   * Get merchant performance comparison
   * @param {Object} dateRange - Date range for comparison
   * @param {Array} merchantCodes - Specific merchants to compare (optional)
   * @returns {Object} Merchant performance comparison
   */
  async getMerchantComparison(dateRange, merchantCodes = []) {
    return this.executeOperation(async () => {
      const validatedDateRange = this.validateDateRange(dateRange);
      const cacheKey = `merchant-comparison:${validatedDateRange.startDate}:${validatedDateRange.endDate}:${merchantCodes.join(',')}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const merchantStats = await gameLogDAO.getMerchantStats(validatedDateRange, merchantCodes);

        if (!merchantStats || merchantStats.length === 0) {
          return {
            merchants: [],
            comparison: {},
            ranking: []
          };
        }

        // Calculate performance metrics for each merchant
        const enrichedMerchants = merchantStats.map(merchant => ({
          ...merchant,
          performanceScore: this.calculateMerchantPerformanceScore(merchant),
          efficiency: this.calculateMerchantEfficiency(merchant),
          reliability: this.calculateMerchantReliability(merchant),
          rank: 0 // Will be set later
        }));

        // Rank merchants
        const rankedMerchants = this.rankMerchants(enrichedMerchants);

        // Generate comparison insights
        const comparison = this.generateMerchantComparison(rankedMerchants);

        return {
          period: validatedDateRange,
          merchants: rankedMerchants,
          comparison,
          ranking: rankedMerchants.map((m, index) => ({
            rank: index + 1,
            merchantCode: m.merchant_code,
            score: m.performanceScore
          }))
        };
      }, this.cacheTimeout);
    }, 'getMerchantComparison', {
      dateRange: `${dateRange.startDate} to ${dateRange.endDate}`,
      merchantCount: merchantCodes.length
    });
  }

  /**
   * Get table performance analytics
   * @param {Object} filters - Table filters (merchant, hall, dateRange)
   * @returns {Object} Table performance analytics
   */
  async getTableAnalytics(filters = {}) {
    return this.executeOperation(async () => {
      const validatedFilters = this.validateTableFilters(filters);
      const cacheKey = `table-analytics:${JSON.stringify(validatedFilters)}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const tableData = await gameLogDAO.getTableStats(validatedFilters);

        if (!tableData || tableData.length === 0) {
          return {
            tables: [],
            analytics: {},
            recommendations: []
          };
        }

        // Analyze table performance
        const analytics = {
          busiest: this.findBusiestTables(tableData),
          mostEfficient: this.findMostEfficientTables(tableData),
          problemTables: this.findProblemTables(tableData),
          utilization: this.calculateTableUtilization(tableData),
          distribution: this.analyzeTableDistribution(tableData)
        };

        // Generate recommendations
        const recommendations = this.generateTableRecommendations(analytics, tableData);

        return {
          filters: validatedFilters,
          tables: tableData.map(table => ({
            ...table,
            utilizationRate: this.calculateSingleTableUtilization(table),
            performanceCategory: this.categorizeTablePerformance(table)
          })),
          analytics,
          recommendations
        };
      }, this.cacheTimeout);
    }, 'getTableAnalytics', { filters: JSON.stringify(filters) });
  }

  /**
   * Get hourly activity patterns
   * @param {Object} dateRange - Date range for analysis
   * @param {String} timezone - Timezone for hour calculation
   * @returns {Object} Hourly activity patterns
   */
  async getHourlyPatterns(dateRange, timezone = 'UTC') {
    return this.executeOperation(async () => {
      const validatedDateRange = this.validateDateRange(dateRange);
      const cacheKey = `hourly-patterns:${validatedDateRange.startDate}:${validatedDateRange.endDate}:${timezone}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const hourlyData = await gameLogDAO.getHourlyData(validatedDateRange, timezone);

        if (!hourlyData || hourlyData.length === 0) {
          return {
            patterns: [],
            analysis: {},
            insights: []
          };
        }

        const analysis = {
          peakHours: this.identifyPeakHours(hourlyData),
          quietHours: this.identifyQuietHours(hourlyData),
          patterns: this.analyzeHourlyPatterns(hourlyData),
          consistency: this.analyzePatternConsistency(hourlyData),
          trends: this.analyzeHourlyTrends(hourlyData)
        };

        const insights = this.generateHourlyInsights(analysis, hourlyData);

        return {
          period: validatedDateRange,
          timezone,
          hourlyData: hourlyData.map(hour => ({
            ...hour,
            activityLevel: this.categorizeActivityLevel(hour.gameCount, analysis.patterns.average)
          })),
          analysis,
          insights
        };
      }, this.cacheTimeout);
    }, 'getHourlyPatterns', {
      dateRange: `${dateRange.startDate} to ${dateRange.endDate}`,
      timezone
    });
  }

  /**
   * Get revenue impact analysis
   * @param {Object} dateRange - Date range for analysis
   * @param {Object} filters - Additional filters
   * @returns {Object} Revenue impact analysis
   */
  async getRevenueImpact(dateRange, filters = {}) {
    return this.executeOperation(async () => {
      const validatedDateRange = this.validateDateRange(dateRange);
      const cacheKey = `revenue-impact:${validatedDateRange.startDate}:${validatedDateRange.endDate}:${JSON.stringify(filters)}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        // Get downtime and error data
        const [downtimeData, errorData] = await Promise.all([
          this.calculateDowntime(gameLogDAO, validatedDateRange, filters),
          this.calculateErrorImpact(apiMonitorDAO, validatedDateRange, filters)
        ]);

        // Calculate revenue impact
        const revenueImpact = this.calculateRevenueImpact(downtimeData, errorData, validatedDateRange);

        return {
          period: validatedDateRange,
          downtime: downtimeData,
          errors: errorData,
          revenueImpact,
          recommendations: this.generateRevenueRecommendations(revenueImpact)
        };
      }, this.cacheTimeout);
    }, 'getRevenueImpact', {
      dateRange: `${dateRange.startDate} to ${dateRange.endDate}`
    });
  }

  // Private helper methods

  /**
   * Validate time range with defaults
   * @param {Object} options - Options object
   * @returns {Object} Validated time range
   */
  validateTimeRange(options) {
    if (options.startTime && options.endTime) {
      return {
        start: options.startTime,
        end: options.endTime,
        startTime: options.startTime,
        endTime: options.endTime
      };
    }

    // Default to last 24 hours
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);

    return {
      start: start.toISOString(),
      end: end.toISOString(),
      startTime: start.toISOString(),
      endTime: end.toISOString()
    };
  }

  /**
   * Validate groupBy parameters
   * @param {Object} groupBy - GroupBy options
   * @returns {Object} Validated groupBy
   */
  validateGroupBy(groupBy) {
    const validFields = ['hour', 'day', 'merchant_code', 'hall', 'table_no'];
    const validated = {};

    for (const field of validFields) {
      if (groupBy[field]) {
        validated[field] = true;
      }
    }

    // Default to day if no grouping specified
    if (Object.keys(validated).length === 0) {
      validated.day = true;
    }

    return validated;
  }

  /**
   * Get overview metrics for dashboard
   * @param {Object} timeRange - Time range
   * @returns {Object} Overview metrics
   */
  async getOverviewMetrics(timeRange) {
    const gameLogDAO = this.getDAO('ScannerGameLog');
    const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

    const [gameCount, errorCount, apiCalls] = await Promise.all([
      gameLogDAO.count({ start_time: { $gte: timeRange.start, $lte: timeRange.end } }),
      gameLogDAO.count({
        start_time: { $gte: timeRange.start, $lte: timeRange.end },
        has_error: true
      }),
      apiMonitorDAO.count({ created_at: { $gte: timeRange.start, $lte: timeRange.end } })
    ]);

    return {
      totalGames: gameCount,
      totalErrors: errorCount,
      errorRate: gameCount > 0 ? ((errorCount / gameCount) * 100).toFixed(2) : 0,
      totalApiCalls: apiCalls,
      successRate: gameCount > 0 ? (((gameCount - errorCount) / gameCount) * 100).toFixed(2) : 0
    };
  }

  /**
   * Get game aggregations
   * @param {Object} timeRange - Time range
   * @returns {Object} Game aggregations
   */
  async getGameAggregations(timeRange) {
    const gameLogDAO = this.getDAO('ScannerGameLog');

    return {
      byMerchant: await gameLogDAO.getGamesByMerchant(timeRange),
      byHour: await gameLogDAO.getGamesByHour(timeRange),
      byTable: await gameLogDAO.getGamesByTable(timeRange),
      avgDuration: await gameLogDAO.getAvgDuration(timeRange)
    };
  }

  /**
   * Get performance aggregations
   * @param {Object} timeRange - Time range
   * @returns {Object} Performance aggregations
   */
  async getPerformanceAggregations(timeRange) {
    const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

    return {
      avgLatency: await apiMonitorDAO.getAvgLatency(timeRange),
      latencyDistribution: await apiMonitorDAO.getLatencyDistribution(timeRange),
      errorsByType: await apiMonitorDAO.getErrorsByType(timeRange),
      apiTypePerformance: await apiMonitorDAO.getApiTypePerformance(timeRange)
    };
  }

  /**
   * Get result aggregations
   * @param {Object} timeRange - Time range
   * @returns {Object} Result aggregations
   */
  async getResultAggregations(timeRange) {
    const gameResultDAO = this.getDAO('ScannerGameResult');

    return {
      resultDistribution: await gameResultDAO.getResultDistribution(timeRange),
      winRates: await gameResultDAO.getWinRates(timeRange),
      cardDistribution: await gameResultDAO.getCardDistribution(timeRange)
    };
  }

  /**
   * Get trend aggregations
   * @param {Object} timeRange - Time range
   * @returns {Object} Trend aggregations
   */
  async getTrendAggregations(timeRange) {
    const gameLogDAO = this.getDAO('ScannerGameLog');

    return {
      gamesTrend: await gameLogDAO.getGamesTrend(timeRange),
      errorsTrend: await gameLogDAO.getErrorsTrend(timeRange),
      durationTrend: await gameLogDAO.getDurationTrend(timeRange)
    };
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

  /**
   * Calculate merchant performance score
   * @param {Object} merchant - Merchant data
   * @returns {Number} Performance score
   */
  calculateMerchantPerformanceScore(merchant) {
    let score = 100;

    // Deduct for errors
    const errorRate = (merchant.errorCount / merchant.totalGames) * 100;
    score -= errorRate * 2;

    // Deduct for slow games
    if (merchant.avgDuration > 120) {
      score -= (merchant.avgDuration - 120) / 10;
    }

    // Bonus for high volume
    if (merchant.totalGames > 1000) {
      score += 5;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Calculate merchant efficiency
   * @param {Object} merchant - Merchant data
   * @returns {Number} Efficiency score
   */
  calculateMerchantEfficiency(merchant) {
    if (!merchant.avgDuration || merchant.avgDuration === 0) return 0;

    const baseTime = 90; // Expected game duration in seconds
    const efficiency = (baseTime / merchant.avgDuration) * 100;

    return Math.min(150, Math.max(0, Math.round(efficiency)));
  }

  /**
   * Calculate merchant reliability
   * @param {Object} merchant - Merchant data
   * @returns {Number} Reliability score
   */
  calculateMerchantReliability(merchant) {
    if (merchant.totalGames === 0) return 0;

    const successRate = ((merchant.totalGames - merchant.errorCount) / merchant.totalGames) * 100;
    return Math.round(successRate);
  }

  /**
   * Rank merchants by performance
   * @param {Array} merchants - Merchants array
   * @returns {Array} Ranked merchants
   */
  rankMerchants(merchants) {
    return merchants
      .sort((a, b) => b.performanceScore - a.performanceScore)
      .map((merchant, index) => ({
        ...merchant,
        rank: index + 1
      }));
  }

  /**
   * Generate merchant comparison insights
   * @param {Array} merchants - Ranked merchants
   * @returns {Object} Comparison insights
   */
  generateMerchantComparison(merchants) {
    if (merchants.length === 0) return {};

    const best = merchants[0];
    const worst = merchants[merchants.length - 1];
    const average = merchants.reduce((sum, m) => sum + m.performanceScore, 0) / merchants.length;

    return {
      best: {
        merchantCode: best.merchant_code,
        score: best.performanceScore
      },
      worst: {
        merchantCode: worst.merchant_code,
        score: worst.performanceScore
      },
      average: Math.round(average),
      spread: Math.round(best.performanceScore - worst.performanceScore)
    };
  }

  /**
   * Validate table filters
   * @param {Object} filters - Table filters
   * @returns {Object} Validated filters
   */
  validateTableFilters(filters) {
    const validated = {};

    if (filters.merchant_code) {
      validated.merchant_code = String(filters.merchant_code);
    }

    if (filters.hall) {
      validated.hall = String(filters.hall);
    }

    if (filters.startDate && filters.endDate) {
      const dateRange = this.validateDateRange(filters);
      validated.startDate = dateRange.startDate;
      validated.endDate = dateRange.endDate;
    }

    return validated;
  }

  // Additional helper methods would include:
  // - findBusiestTables()
  // - findMostEfficientTables()
  // - findProblemTables()
  // - calculateTableUtilization()
  // - analyzeTableDistribution()
  // - generateTableRecommendations()
  // - identifyPeakHours()
  // - identifyQuietHours()
  // - analyzeHourlyPatterns()
  // - etc.
}

module.exports = AggregationService;