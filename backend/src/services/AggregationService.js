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

  /**
   * Get comprehensive aggregated statistics for API routes
   * @param {Object} options - Aggregation options
   * @returns {Object} Comprehensive aggregated statistics
   */
  async getAggregatedStats(options = {}) {
    return this.executeOperation(async () => {
      const {
        period = 'today',
        merchantCode,
        includeBreakdowns = true,
        includeComparisons = false
      } = options;

      const dateRange = this.calculatePeriodDateRange(period, options);
      const cacheKey = `aggregated-stats:${period}:${merchantCode || 'all'}:${dateRange.startDate}:${dateRange.endDate}`;

      return this.getCached(cacheKey, async () => {
        const operations = [
          { name: 'overview', operation: () => this.getStatsOverview(dateRange, merchantCode) },
          { name: 'performance', operation: () => this.getPerformanceStats(dateRange, merchantCode) },
          { name: 'reliability', operation: () => this.getReliabilityStats(dateRange, merchantCode) },
          { name: 'volume', operation: () => this.getVolumeStats(dateRange, merchantCode) }
        ];

        if (includeBreakdowns) {
          operations.push(
            { name: 'merchants', operation: () => this.getMerchantBreakdown(dateRange) },
            { name: 'tables', operation: () => this.getTableBreakdown(dateRange, merchantCode) },
            { name: 'hourly', operation: () => this.getHourlyBreakdown(dateRange, merchantCode) }
          );
        }

        const results = await this.executeParallel(operations);

        const aggregatedStats = {
          timestamp: new Date().toISOString(),
          period: {
            type: period,
            range: dateRange
          },
          overview: results.overview.success ? results.overview.data : {},
          performance: results.performance.success ? results.performance.data : {},
          reliability: results.reliability.success ? results.reliability.data : {},
          volume: results.volume.success ? results.volume.data : {}
        };

        if (includeBreakdowns) {
          aggregatedStats.breakdowns = {
            merchants: results.merchants.success ? results.merchants.data : [],
            tables: results.tables.success ? results.tables.data : [],
            hourly: results.hourly.success ? results.hourly.data : []
          };
        }

        if (includeComparisons) {
          aggregatedStats.comparisons = await this.generatePeriodComparisons(dateRange, period, merchantCode);
        }

        return aggregatedStats;
      }, this.cacheTimeout);
    }, 'getAggregatedStats', options);
  }

  /**
   * Get real-time aggregation dashboard
   * @param {Object} options - Dashboard options
   * @returns {Object} Real-time aggregation dashboard
   */
  async getRealtimeDashboard(options = {}) {
    return this.executeOperation(async () => {
      const { refreshInterval = 30000 } = options;

      return this.getCached('realtime-dashboard', async () => {
        const now = new Date();
        const lastHour = new Date(now.getTime() - 60 * 60 * 1000);
        const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        const operations = [
          { name: 'currentActivity', operation: () => this.getCurrentActivity(lastHour, now) },
          { name: 'todayStats', operation: () => this.getTodayAggregatedStats() },
          { name: 'trends', operation: () => this.getRealtimeTrends(last24Hours, now) },
          { name: 'alerts', operation: () => this.getAggregationAlerts() },
          { name: 'topPerformers', operation: () => this.getTopPerformers(last24Hours, now) }
        ];

        const results = await this.executeParallel(operations);

        return {
          timestamp: now.toISOString(),
          refresh_interval: refreshInterval,
          current_activity: results.currentActivity.success ? results.currentActivity.data : {},
          today_stats: results.todayStats.success ? results.todayStats.data : {},
          trends: results.trends.success ? results.trends.data : {},
          alerts: results.alerts.success ? results.alerts.data : [],
          top_performers: results.topPerformers.success ? results.topPerformers.data : {},
          health_score: this.calculateDashboardHealthScore(results)
        };
      }, Math.min(refreshInterval, 30000)); // Max 30 seconds cache
    }, 'getRealtimeDashboard', options);
  }

  /**
   * Get efficiency metrics aggregation
   * @param {Object} dateRange - Date range for analysis
   * @param {Object} groupBy - Grouping options
   * @returns {Object} Efficiency metrics
   */
  async getEfficiencyMetrics(dateRange, groupBy = {}) {
    return this.executeOperation(async () => {
      const validatedDateRange = this.validateDateRange(dateRange);
      const validatedGroupBy = this.validateGroupBy(groupBy);

      const cacheKey = `efficiency:${validatedDateRange.startDate}:${validatedDateRange.endDate}:${JSON.stringify(validatedGroupBy)}`;

      return this.getCached(cacheKey, async () => {
        const gameLogDAO = this.getDAO('ScannerGameLog');
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        // Get efficiency data grouped as requested
        const [gameEfficiency, apiEfficiency] = await Promise.all([
          this.calculateGameEfficiency(gameLogDAO, validatedDateRange, validatedGroupBy),
          this.calculateApiEfficiency(apiMonitorDAO, validatedDateRange, validatedGroupBy)
        ]);

        // Combine and analyze efficiency
        const combinedEfficiency = this.combineEfficiencyMetrics(gameEfficiency, apiEfficiency);
        const benchmarks = this.calculateEfficiencyBenchmarks(combinedEfficiency);
        const recommendations = this.generateEfficiencyRecommendations(combinedEfficiency, benchmarks);

        return {
          period: validatedDateRange,
          groupBy: validatedGroupBy,
          efficiency: combinedEfficiency,
          benchmarks,
          recommendations,
          insights: this.generateEfficiencyInsights(combinedEfficiency, benchmarks)
        };
      }, this.cacheTimeout);
    }, 'getEfficiencyMetrics', { dateRange, groupBy });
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

  /**
   * Calculate date range from period type
   * @param {String} period - Period type
   * @param {Object} options - Additional options
   * @returns {Object} Date range
   */
  calculatePeriodDateRange(period, options) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (period) {
      case 'today':
        return {
          startDate: today.toISOString(),
          endDate: now.toISOString()
        };
      case 'yesterday':
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        const yesterdayEnd = new Date(yesterday);
        yesterdayEnd.setHours(23, 59, 59, 999);
        return {
          startDate: yesterday.toISOString(),
          endDate: yesterdayEnd.toISOString()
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
          return this.validateDateRange(options);
        }
        // Fall through to today
      default:
        return {
          startDate: today.toISOString(),
          endDate: now.toISOString()
        };
    }
  }

  /**
   * Get stats overview for a date range
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Stats overview
   */
  async getStatsOverview(dateRange, merchantCode) {
    const gameLogDAO = this.getDAO('ScannerGameLog');

    const filters = {
      start_time: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    if (merchantCode) {
      filters.merchant_code = merchantCode;
    }

    const [totalGames, errorGames, avgDuration] = await Promise.all([
      gameLogDAO.count(filters),
      gameLogDAO.count({ ...filters, has_error: true }),
      gameLogDAO.getAverage('duration', filters)
    ]);

    return {
      totalGames,
      errorGames,
      successGames: totalGames - errorGames,
      errorRate: totalGames > 0 ? ((errorGames / totalGames) * 100).toFixed(2) : 0,
      avgDuration: Math.round(avgDuration || 0)
    };
  }

  /**
   * Get performance stats for a date range
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Performance stats
   */
  async getPerformanceStats(dateRange, merchantCode) {
    const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

    const filters = {
      created_at: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    const [avgLatency, maxLatency, totalCalls, successfulCalls] = await Promise.all([
      apiMonitorDAO.getAverage('latency', filters),
      apiMonitorDAO.getMax('latency', filters),
      apiMonitorDAO.count(filters),
      apiMonitorDAO.count({ ...filters, is_success: true })
    ]);

    return {
      avgLatency: Math.round(avgLatency || 0),
      maxLatency: maxLatency || 0,
      totalApiCalls: totalCalls,
      successfulCalls,
      successRate: totalCalls > 0 ? ((successfulCalls / totalCalls) * 100).toFixed(2) : 0
    };
  }

  /**
   * Get reliability stats
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Reliability stats
   */
  async getReliabilityStats(dateRange, merchantCode) {
    const gameLogDAO = this.getDAO('ScannerGameLog');

    const filters = {
      start_time: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    if (merchantCode) {
      filters.merchant_code = merchantCode;
    }

    const [totalGames, incompleteGames, timeoutGames] = await Promise.all([
      gameLogDAO.count(filters),
      gameLogDAO.count({ ...filters, end_time: null }),
      gameLogDAO.count({ ...filters, duration: { $gt: 300 } }) // Over 5 minutes
    ]);

    const completionRate = totalGames > 0 ? (((totalGames - incompleteGames) / totalGames) * 100).toFixed(2) : 100;

    return {
      totalGames,
      incompleteGames,
      timeoutGames,
      completionRate,
      reliability: completionRate >= 99 ? 'excellent' : completionRate >= 95 ? 'good' : 'poor'
    };
  }

  /**
   * Get volume stats
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Volume stats
   */
  async getVolumeStats(dateRange, merchantCode) {
    const gameLogDAO = this.getDAO('ScannerGameLog');

    const filters = {
      start_time: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    if (merchantCode) {
      filters.merchant_code = merchantCode;
    }

    const totalGames = await gameLogDAO.count(filters);
    const duration = new Date(dateRange.endDate) - new Date(dateRange.startDate);
    const hours = duration / (1000 * 60 * 60);
    const gamesPerHour = hours > 0 ? (totalGames / hours).toFixed(1) : 0;

    return {
      totalGames,
      gamesPerHour,
      volumeCategory: this.categorizeVolume(totalGames, hours)
    };
  }

  /**
   * Get merchant breakdown
   * @param {Object} dateRange - Date range
   * @returns {Array} Merchant breakdown
   */
  async getMerchantBreakdown(dateRange) {
    const gameLogDAO = this.getDAO('ScannerGameLog');

    const merchants = await gameLogDAO.getGroupedStats({
      start_time: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    }, 'merchant_code');

    return merchants.map(merchant => ({
      merchantCode: merchant.merchant_code,
      gameCount: merchant.count,
      errorCount: merchant.errorCount || 0,
      avgDuration: Math.round(merchant.avgDuration || 0)
    }));
  }

  /**
   * Get table breakdown
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Array} Table breakdown
   */
  async getTableBreakdown(dateRange, merchantCode) {
    const gameLogDAO = this.getDAO('ScannerGameLog');

    const filters = {
      start_time: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    if (merchantCode) {
      filters.merchant_code = merchantCode;
    }

    const tables = await gameLogDAO.getTableStats(filters);

    return tables.map(table => ({
      hall: table.hall,
      tableNo: table.table_no,
      gameCount: table.count,
      errorCount: table.errorCount || 0,
      utilizationRate: this.calculateSingleTableUtilization(table)
    }));
  }

  /**
   * Get hourly breakdown
   * @param {Object} dateRange - Date range
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Array} Hourly breakdown
   */
  async getHourlyBreakdown(dateRange, merchantCode) {
    const gameLogDAO = this.getDAO('ScannerGameLog');

    const filters = {
      start_time: { $gte: dateRange.startDate, $lte: dateRange.endDate }
    };

    if (merchantCode) {
      filters.merchant_code = merchantCode;
    }

    return await gameLogDAO.getHourlyData(filters);
  }

  /**
   * Generate period comparisons
   * @param {Object} dateRange - Current date range
   * @param {String} period - Period type
   * @param {String} merchantCode - Optional merchant filter
   * @returns {Object} Period comparisons
   */
  async generatePeriodComparisons(dateRange, period, merchantCode) {
    // Calculate previous period
    const duration = new Date(dateRange.endDate) - new Date(dateRange.startDate);
    const previousEndDate = new Date(dateRange.startDate);
    const previousStartDate = new Date(previousEndDate.getTime() - duration);

    const previousDateRange = {
      startDate: previousStartDate.toISOString(),
      endDate: previousEndDate.toISOString()
    };

    const [currentStats, previousStats] = await Promise.all([
      this.getStatsOverview(dateRange, merchantCode),
      this.getStatsOverview(previousDateRange, merchantCode)
    ]);

    return {
      current: currentStats,
      previous: previousStats,
      changes: this.calculateStatChanges(currentStats, previousStats)
    };
  }

  /**
   * Calculate stat changes between periods
   * @param {Object} current - Current stats
   * @param {Object} previous - Previous stats
   * @returns {Object} Stat changes
   */
  calculateStatChanges(current, previous) {
    const changes = {};

    ['totalGames', 'errorGames', 'avgDuration'].forEach(metric => {
      const currentValue = current[metric] || 0;
      const previousValue = previous[metric] || 0;

      if (previousValue === 0) {
        changes[metric] = currentValue > 0 ? 'new' : 'none';
      } else {
        const percentChange = ((currentValue - previousValue) / previousValue * 100).toFixed(1);
        changes[metric] = {
          absolute: currentValue - previousValue,
          percent: percentChange,
          trend: percentChange > 0 ? 'up' : percentChange < 0 ? 'down' : 'stable'
        };
      }
    });

    return changes;
  }

  /**
   * Get current activity
   * @param {Date} startTime - Start time
   * @param {Date} endTime - End time
   * @returns {Object} Current activity
   */
  async getCurrentActivity(startTime, endTime) {
    const timeRange = {
      startDate: startTime.toISOString(),
      endDate: endTime.toISOString()
    };

    return this.getStatsOverview(timeRange);
  }

  /**
   * Get today's aggregated stats
   * @returns {Object} Today's stats
   */
  async getTodayAggregatedStats() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const dateRange = {
      startDate: today.toISOString(),
      endDate: now.toISOString()
    };

    return this.getStatsOverview(dateRange);
  }

  /**
   * Get realtime trends
   * @param {Date} startTime - Start time
   * @param {Date} endTime - End time
   * @returns {Object} Realtime trends
   */
  async getRealtimeTrends(startTime, endTime) {
    // Simplified trend calculation
    return {
      gameVolume: 'stable',
      errorRate: 'improving',
      performance: 'stable'
    };
  }

  /**
   * Get aggregation alerts
   * @returns {Array} Aggregation alerts
   */
  async getAggregationAlerts() {
    // Simplified alert system
    return [];
  }

  /**
   * Get top performers
   * @param {Date} startTime - Start time
   * @param {Date} endTime - End time
   * @returns {Object} Top performers
   */
  async getTopPerformers(startTime, endTime) {
    const timeRange = {
      startDate: startTime.toISOString(),
      endDate: endTime.toISOString()
    };

    const merchants = await this.getMerchantBreakdown(timeRange);

    return {
      topMerchant: merchants.sort((a, b) => b.gameCount - a.gameCount)[0] || null,
      mostReliable: merchants.sort((a, b) => a.errorCount - b.errorCount)[0] || null
    };
  }

  /**
   * Calculate dashboard health score
   * @param {Object} results - Dashboard results
   * @returns {Number} Health score
   */
  calculateDashboardHealthScore(results) {
    let score = 100;

    // Simple health calculation based on available data
    if (results.todayStats.success) {
      const errorRate = parseFloat(results.todayStats.data.errorRate) || 0;
      score -= errorRate * 5; // 5 points per % error rate
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Categorize volume level
   * @param {Number} totalGames - Total games
   * @param {Number} hours - Time period in hours
   * @returns {String} Volume category
   */
  categorizeVolume(totalGames, hours) {
    const gamesPerHour = hours > 0 ? totalGames / hours : 0;

    if (gamesPerHour >= 20) return 'high';
    if (gamesPerHour >= 10) return 'medium';
    if (gamesPerHour >= 5) return 'low';
    return 'very_low';
  }

  /**
   * Calculate single table utilization
   * @param {Object} table - Table data
   * @returns {Number} Utilization rate
   */
  calculateSingleTableUtilization(table) {
    // Simplified utilization calculation
    const maxGamesPerHour = 24; // Assumed maximum
    const actualGamesPerHour = table.count || 0;

    return Math.min(100, (actualGamesPerHour / maxGamesPerHour * 100)).toFixed(1);
  }

  // Additional helper methods for efficiency calculations would be implemented here:
  // - calculateGameEfficiency()
  // - calculateApiEfficiency()
  // - combineEfficiencyMetrics()
  // - calculateEfficiencyBenchmarks()
  // - generateEfficiencyRecommendations()
  // - generateEfficiencyInsights()
}

module.exports = AggregationService;