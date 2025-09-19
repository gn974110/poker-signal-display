/**
 * MonitoringService
 * Business logic for API monitoring, performance analytics, and system health tracking
 * Provides real-time monitoring and alerting capabilities
 */

const BaseService = require('./BaseService');

class MonitoringService extends BaseService {
  constructor() {
    super();
    this.cacheTimeout = 30 * 1000; // 30 seconds for monitoring data
    this.alertThresholds = {
      latency: 1000, // 1 second
      errorRate: 5, // 5%
      consecutiveErrors: 3
    };
  }

  /**
   * Get API monitoring data for a specific round
   * @param {String} roundId - Round ID
   * @returns {Object} API monitoring data with analysis
   */
  async getApiMonitorData(roundId) {
    return this.executeOperation(async () => {
      this.validateRequired({ roundId }, ['roundId']);

      return this.getCached(`monitor:${roundId}`, async () => {
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');
        const monitorData = await apiMonitorDAO.findByRoundId(roundId);

        if (!monitorData || monitorData.length === 0) {
          return {
            data: [],
            analysis: this.getEmptyAnalysis(),
            alerts: []
          };
        }

        const analysis = this.analyzeApiPerformance(monitorData);
        const alerts = this.generateAlerts(monitorData, analysis);

        return {
          data: monitorData.map(api => ({
            ...api,
            latencyCategory: this.categorizeLatency(api.latency),
            statusCategory: this.categorizeStatus(api.response_status)
          })),
          analysis,
          alerts
        };
      }, 10000); // 10 seconds cache for detailed monitor data
    }, 'getApiMonitorData', { roundId });
  }

  /**
   * Get real-time API performance metrics
   * @param {Object} filters - Time range and other filters
   * @returns {Object} Real-time performance metrics
   */
  async getRealTimeMetrics(filters = {}) {
    return this.executeOperation(async () => {
      const timeRange = this.validateTimeRange(filters);

      return this.getCached(`realtime:${timeRange.start}:${timeRange.end}`, async () => {
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        // Get recent API calls
        const recentCalls = await apiMonitorDAO.getRecentApiCalls(timeRange);
        const metrics = this.calculateRealTimeMetrics(recentCalls);

        // Get API type breakdown
        const apiTypeBreakdown = await apiMonitorDAO.getApiTypeBreakdown(timeRange);

        // Get latency trends
        const latencyTrends = await this.getLatencyTrends(timeRange);

        return {
          timestamp: new Date().toISOString(),
          period: timeRange,
          metrics: {
            ...metrics,
            totalCalls: recentCalls.length,
            callsPerMinute: this.calculateCallsPerMinute(recentCalls, timeRange),
            healthScore: this.calculateHealthScore(metrics)
          },
          breakdown: {
            byApiType: apiTypeBreakdown,
            byStatus: this.groupByStatus(recentCalls),
            byLatency: this.groupByLatency(recentCalls)
          },
          trends: latencyTrends,
          alerts: this.generateRealTimeAlerts(metrics)
        };
      }, 5000); // 5 seconds cache for real-time data
    }, 'getRealTimeMetrics', { filters });
  }

  /**
   * Get API performance trends over time
   * @param {Object} dateRange - Date range for trends
   * @param {String} granularity - hour/day/week
   * @returns {Object} Performance trends
   */
  async getPerformanceTrends(dateRange, granularity = 'hour') {
    return this.executeOperation(async () => {
      const validatedDateRange = this.validateDateRange(dateRange);
      const validGranularity = ['hour', 'day', 'week'].includes(granularity) ? granularity : 'hour';

      const cacheKey = `trends:${validatedDateRange.startDate}:${validatedDateRange.endDate}:${validGranularity}`;

      return this.getCached(cacheKey, async () => {
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        const [latencyTrends, errorTrends, volumeTrends] = await Promise.all([
          apiMonitorDAO.getLatencyTrends(validatedDateRange, validGranularity),
          apiMonitorDAO.getErrorTrends(validatedDateRange, validGranularity),
          apiMonitorDAO.getVolumeTrends(validatedDateRange, validGranularity)
        ]);

        // Calculate trend analysis
        const analysis = this.analyzeTrends({
          latency: latencyTrends,
          errors: errorTrends,
          volume: volumeTrends
        });

        return {
          period: validatedDateRange,
          granularity: validGranularity,
          trends: {
            latency: latencyTrends,
            errors: errorTrends,
            volume: volumeTrends
          },
          analysis,
          recommendations: this.generateRecommendations(analysis)
        };
      }, 2 * 60 * 1000); // 2 minutes cache for trends
    }, 'getPerformanceTrends', { granularity, dateRange: `${dateRange.startDate} to ${dateRange.endDate}` });
  }

  /**
   * Get system health status
   * @param {Object} options - Health check options
   * @returns {Object} System health information
   */
  async getSystemHealth(options = {}) {
    return this.executeOperation(async () => {
      const { includeDetails = false } = options;

      return this.getCached('system:health', async () => {
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');
        const gameLogDAO = this.getDAO('ScannerGameLog');

        // Get health metrics from different sources
        const [apiHealth, gameHealth] = await Promise.all([
          this.getApiHealth(apiMonitorDAO),
          this.getGameHealth(gameLogDAO)
        ]);

        const overallHealth = this.calculateOverallHealth(apiHealth, gameHealth);
        const status = this.determineSystemStatus(overallHealth);

        const result = {
          status,
          healthScore: overallHealth.score,
          timestamp: new Date().toISOString(),
          components: {
            api: {
              status: apiHealth.status,
              score: apiHealth.score,
              metrics: includeDetails ? apiHealth.metrics : {}
            },
            games: {
              status: gameHealth.status,
              score: gameHealth.score,
              metrics: includeDetails ? gameHealth.metrics : {}
            }
          },
          alerts: [
            ...apiHealth.alerts,
            ...gameHealth.alerts
          ]
        };

        if (includeDetails) {
          result.details = {
            lastChecked: new Date().toISOString(),
            checkDuration: Date.now() - performance.now(),
            version: process.env.APP_VERSION || '1.0.0'
          };
        }

        return result;
      }, 15000); // 15 seconds cache for health status
    }, 'getSystemHealth', { includeDetails });
  }

  /**
   * Get API error analysis
   * @param {Object} filters - Error analysis filters
   * @returns {Object} Error analysis results
   */
  async getErrorAnalysis(filters = {}) {
    return this.executeOperation(async () => {
      const timeRange = this.validateTimeRange(filters);

      return this.getCached(`errors:${timeRange.start}:${timeRange.end}`, async () => {
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        const errors = await apiMonitorDAO.getErrorData(timeRange);

        if (!errors || errors.length === 0) {
          return {
            errors: [],
            analysis: this.getEmptyErrorAnalysis(),
            recommendations: []
          };
        }

        const analysis = {
          totalErrors: errors.length,
          errorTypes: this.analyzeErrorTypes(errors),
          errorPatterns: this.analyzeErrorPatterns(errors),
          affectedApis: this.getAffectedApis(errors),
          timeDistribution: this.analyzeErrorTimeDistribution(errors),
          severity: this.calculateErrorSeverity(errors)
        };

        return {
          errors: errors.map(error => ({
            ...error,
            severity: this.calculateSingleErrorSeverity(error),
            category: this.categorizeError(error)
          })),
          analysis,
          recommendations: this.generateErrorRecommendations(analysis)
        };
      }, 60000); // 1 minute cache for error analysis
    }, 'getErrorAnalysis', { timeRange: `${filters.startTime} to ${filters.endTime}` });
  }

  /**
   * Get API performance comparison between periods
   * @param {Object} currentPeriod - Current period date range
   * @param {Object} previousPeriod - Previous period date range
   * @returns {Object} Performance comparison
   */
  async getPerformanceComparison(currentPeriod, previousPeriod) {
    return this.executeOperation(async () => {
      const current = this.validateDateRange(currentPeriod);
      const previous = this.validateDateRange(previousPeriod);

      const cacheKey = `comparison:${current.startDate}:${current.endDate}:${previous.startDate}:${previous.endDate}`;

      return this.getCached(cacheKey, async () => {
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        const [currentMetrics, previousMetrics] = await Promise.all([
          apiMonitorDAO.getPeriodMetrics(current),
          apiMonitorDAO.getPeriodMetrics(previous)
        ]);

        const comparison = this.compareMetrics(currentMetrics, previousMetrics);

        return {
          periods: {
            current: current,
            previous: previous
          },
          metrics: {
            current: currentMetrics,
            previous: previousMetrics
          },
          comparison,
          insights: this.generateComparisonInsights(comparison)
        };
      }, 5 * 60 * 1000); // 5 minutes cache for comparisons
    }, 'getPerformanceComparison', {
      currentPeriod: `${currentPeriod.startDate} to ${currentPeriod.endDate}`,
      previousPeriod: `${previousPeriod.startDate} to ${previousPeriod.endDate}`
    });
  }

  /**
   * Get API monitoring dashboard summary
   * @param {Object} options - Dashboard options
   * @returns {Object} Monitoring dashboard data
   */
  async getMonitoringDashboard(options = {}) {
    return this.executeOperation(async () => {
      const { timeRange = 'last_hour', includeDetails = false } = options;
      const dateRange = this.getTimeRangeFromOption(timeRange);

      return this.getCached(`dashboard:monitoring:${timeRange}`, async () => {
        const operations = [
          { name: 'realtime', operation: () => this.getRealTimeMetrics(dateRange) },
          { name: 'health', operation: () => this.getSystemHealth({ includeDetails }) },
          { name: 'errors', operation: () => this.getErrorAnalysis(dateRange) },
          { name: 'performance', operation: () => this.getPerformanceSummary(dateRange) }
        ];

        const results = await this.executeParallel(operations);

        return {
          timestamp: new Date().toISOString(),
          timeRange: dateRange,
          realtime: results.realtime.success ? results.realtime.data : {},
          health: results.health.success ? results.health.data : {},
          errors: results.errors.success ? results.errors.data : {},
          performance: results.performance.success ? results.performance.data : {},
          alerts: this.consolidateAlerts(results)
        };
      }, 30000); // 30 seconds cache
    }, 'getMonitoringDashboard', options);
  }

  /**
   * Get performance summary for a time range
   * @param {Object} dateRange - Date range
   * @returns {Object} Performance summary
   */
  async getPerformanceSummary(dateRange) {
    return this.executeOperation(async () => {
      const validatedDateRange = this.validateTimeRange(dateRange);

      return this.getCached(`perf:summary:${validatedDateRange.start}:${validatedDateRange.end}`, async () => {
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        // Get metrics for the period
        const metrics = await this.calculateDetailedMetrics(apiMonitorDAO, validatedDateRange);

        // Calculate performance indicators
        const indicators = this.calculatePerformanceIndicators(metrics);

        // Generate performance insights
        const insights = this.generatePerformanceInsights(metrics, indicators);

        return {
          period: validatedDateRange,
          metrics,
          indicators,
          insights,
          recommendations: this.generatePerformanceRecommendations(indicators)
        };
      }, 60000); // 1 minute cache
    }, 'getPerformanceSummary', { dateRange });
  }

  /**
   * Get API type specific monitoring
   * @param {String} apiType - API type to monitor
   * @param {Object} options - Monitoring options
   * @returns {Object} API type specific monitoring data
   */
  async getApiTypeMonitoring(apiType, options = {}) {
    return this.executeOperation(async () => {
      this.validateRequired({ apiType }, ['apiType']);
      const { timeRange = 'last_hour' } = options;
      const dateRange = this.getTimeRangeFromOption(timeRange);

      return this.getCached(`api:${apiType}:${timeRange}`, async () => {
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');

        const filters = {
          api_type: apiType,
          created_at: { $gte: dateRange.start, $lte: dateRange.end }
        };

        const apiCalls = await apiMonitorDAO.find(filters, {
          orderBy: 'created_at DESC',
          limit: 1000
        });

        const analysis = this.analyzeApiTypePerformance(apiCalls);
        const trends = this.calculateApiTypeTrends(apiCalls);
        const alerts = this.generateApiTypeAlerts(analysis);

        return {
          apiType,
          period: dateRange,
          totalCalls: apiCalls.length,
          analysis,
          trends,
          alerts,
          recentCalls: apiCalls.slice(0, 20) // Latest 20 calls
        };
      }, 30000);
    }, 'getApiTypeMonitoring', { apiType, options });
  }

  /**
   * Get monitoring alerts for dashboard
   * @param {Object} options - Alert options
   * @returns {Array} Active monitoring alerts
   */
  async getMonitoringAlerts(options = {}) {
    return this.executeOperation(async () => {
      const { severity = 'all', limit = 50 } = options;

      return this.getCached(`alerts:${severity}:${limit}`, async () => {
        const apiMonitorDAO = this.getDAO('ScannerApiMonitor');
        const gameLogDAO = this.getDAO('ScannerGameLog');

        // Get recent data for alert generation
        const timeRange = this.getTimeRangeFromOption('last_hour');

        const [apiCalls, recentGames] = await Promise.all([
          apiMonitorDAO.getRecentApiCalls(timeRange),
          gameLogDAO.find({
            start_time: { $gte: timeRange.start }
          }, { limit: 100 })
        ]);

        // Generate different types of alerts
        const alerts = [
          ...this.generateLatencyAlerts(apiCalls),
          ...this.generateErrorRateAlerts(apiCalls),
          ...this.generateVolumeAlerts(apiCalls),
          ...this.generateGameAlerts(recentGames)
        ];

        // Filter by severity if specified
        const filteredAlerts = severity === 'all'
          ? alerts
          : alerts.filter(alert => alert.severity === severity);

        // Sort by severity and timestamp
        const sortedAlerts = filteredAlerts
          .sort((a, b) => {
            const severityOrder = { critical: 3, error: 2, warning: 1, info: 0 };
            const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
            if (severityDiff !== 0) return severityDiff;
            return new Date(b.timestamp) - new Date(a.timestamp);
          })
          .slice(0, limit);

        return {
          alerts: sortedAlerts,
          summary: {
            total: sortedAlerts.length,
            critical: sortedAlerts.filter(a => a.severity === 'critical').length,
            error: sortedAlerts.filter(a => a.severity === 'error').length,
            warning: sortedAlerts.filter(a => a.severity === 'warning').length,
            info: sortedAlerts.filter(a => a.severity === 'info').length
          },
          timestamp: new Date().toISOString()
        };
      }, 15000); // 15 seconds cache for alerts
    }, 'getMonitoringAlerts', options);
  }

  // Private helper methods

  /**
   * Validate time range with default fallback
   * @param {Object} filters - Filter object
   * @returns {Object} Validated time range
   */
  validateTimeRange(filters) {
    if (filters.startTime && filters.endTime) {
      return {
        start: filters.startTime,
        end: filters.endTime,
        startTime: filters.startTime,
        endTime: filters.endTime
      };
    }

    // Default to last hour
    const end = new Date();
    const start = new Date(end.getTime() - 60 * 60 * 1000);

    return {
      start: start.toISOString(),
      end: end.toISOString(),
      startTime: start.toISOString(),
      endTime: end.toISOString()
    };
  }

  /**
   * Analyze API performance for a round
   * @param {Array} monitorData - API monitor data
   * @returns {Object} Performance analysis
   */
  analyzeApiPerformance(monitorData) {
    const totalCalls = monitorData.length;
    const successfulCalls = monitorData.filter(api => api.is_success);
    const failedCalls = monitorData.filter(api => !api.is_success);

    const latencies = monitorData.map(api => api.latency).filter(l => l != null);
    const avgLatency = latencies.length > 0 ? latencies.reduce((sum, l) => sum + l, 0) / latencies.length : 0;

    return {
      totalCalls,
      successfulCalls: successfulCalls.length,
      failedCalls: failedCalls.length,
      successRate: totalCalls > 0 ? ((successfulCalls.length / totalCalls) * 100).toFixed(2) : 0,
      errorRate: totalCalls > 0 ? ((failedCalls.length / totalCalls) * 100).toFixed(2) : 0,
      avgLatency: Math.round(avgLatency),
      maxLatency: Math.max(...latencies, 0),
      minLatency: Math.min(...latencies, 0),
      apiTypes: this.getApiTypeDistribution(monitorData),
      statusCodes: this.getStatusCodeDistribution(monitorData)
    };
  }

  /**
   * Generate alerts based on monitoring data
   * @param {Array} monitorData - API monitor data
   * @param {Object} analysis - Performance analysis
   * @returns {Array} Generated alerts
   */
  generateAlerts(monitorData, analysis) {
    const alerts = [];

    // High latency alert
    if (analysis.avgLatency > this.alertThresholds.latency) {
      alerts.push({
        type: 'high_latency',
        severity: 'warning',
        message: `Average latency (${analysis.avgLatency}ms) exceeds threshold (${this.alertThresholds.latency}ms)`,
        value: analysis.avgLatency,
        threshold: this.alertThresholds.latency
      });
    }

    // High error rate alert
    if (parseFloat(analysis.errorRate) > this.alertThresholds.errorRate) {
      alerts.push({
        type: 'high_error_rate',
        severity: 'error',
        message: `Error rate (${analysis.errorRate}%) exceeds threshold (${this.alertThresholds.errorRate}%)`,
        value: analysis.errorRate,
        threshold: this.alertThresholds.errorRate
      });
    }

    // Consecutive errors alert
    const consecutiveErrors = this.countConsecutiveErrors(monitorData);
    if (consecutiveErrors >= this.alertThresholds.consecutiveErrors) {
      alerts.push({
        type: 'consecutive_errors',
        severity: 'critical',
        message: `${consecutiveErrors} consecutive API errors detected`,
        value: consecutiveErrors,
        threshold: this.alertThresholds.consecutiveErrors
      });
    }

    return alerts;
  }

  /**
   * Calculate real-time metrics
   * @param {Array} recentCalls - Recent API calls
   * @returns {Object} Real-time metrics
   */
  calculateRealTimeMetrics(recentCalls) {
    if (!recentCalls || recentCalls.length === 0) {
      return {
        avgLatency: 0,
        errorRate: 0,
        successRate: 0,
        totalCalls: 0
      };
    }

    const successful = recentCalls.filter(call => call.is_success);
    const latencies = recentCalls.map(call => call.latency).filter(l => l != null);
    const avgLatency = latencies.length > 0 ? latencies.reduce((sum, l) => sum + l, 0) / latencies.length : 0;

    return {
      avgLatency: Math.round(avgLatency),
      errorRate: ((recentCalls.length - successful.length) / recentCalls.length * 100).toFixed(2),
      successRate: (successful.length / recentCalls.length * 100).toFixed(2),
      totalCalls: recentCalls.length,
      p95Latency: this.calculatePercentile(latencies, 95),
      p99Latency: this.calculatePercentile(latencies, 99)
    };
  }

  /**
   * Calculate calls per minute
   * @param {Array} calls - API calls
   * @param {Object} timeRange - Time range
   * @returns {Number} Calls per minute
   */
  calculateCallsPerMinute(calls, timeRange) {
    const startTime = new Date(timeRange.start);
    const endTime = new Date(timeRange.end);
    const minutes = (endTime - startTime) / (1000 * 60);

    return minutes > 0 ? (calls.length / minutes).toFixed(1) : 0;
  }

  /**
   * Calculate health score from metrics
   * @param {Object} metrics - Performance metrics
   * @returns {Number} Health score (0-100)
   */
  calculateHealthScore(metrics) {
    let score = 100;

    // Deduct for high error rate
    score -= parseFloat(metrics.errorRate) * 5;

    // Deduct for high latency
    if (metrics.avgLatency > 500) {
      score -= (metrics.avgLatency - 500) / 100;
    }

    // Ensure score is between 0 and 100
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Get API health information
   * @param {Object} apiMonitorDAO - API monitor DAO
   * @returns {Object} API health data
   */
  async getApiHealth(apiMonitorDAO) {
    const timeRange = this.validateTimeRange({});
    const recentCalls = await apiMonitorDAO.getRecentApiCalls(timeRange);
    const metrics = this.calculateRealTimeMetrics(recentCalls);

    const score = this.calculateHealthScore(metrics);
    const status = score >= 90 ? 'healthy' : score >= 70 ? 'degraded' : 'unhealthy';

    return {
      status,
      score,
      metrics,
      alerts: this.generateRealTimeAlerts(metrics)
    };
  }

  /**
   * Get game health information
   * @param {Object} gameLogDAO - Game log DAO
   * @returns {Object} Game health data
   */
  async getGameHealth(gameLogDAO) {
    const timeRange = this.validateTimeRange({});
    const recentGames = await gameLogDAO.find({
      start_time: { $gte: timeRange.start }
    }, { limit: 100 });

    const errorCount = recentGames.filter(game => game.has_error).length;
    const errorRate = recentGames.length > 0 ? (errorCount / recentGames.length * 100) : 0;

    const score = Math.max(0, 100 - (errorRate * 5));
    const status = score >= 90 ? 'healthy' : score >= 70 ? 'degraded' : 'unhealthy';

    return {
      status,
      score,
      metrics: {
        totalGames: recentGames.length,
        errorCount,
        errorRate: errorRate.toFixed(2)
      },
      alerts: errorRate > 10 ? [{
        type: 'high_game_error_rate',
        severity: 'warning',
        message: `Game error rate (${errorRate.toFixed(2)}%) is high`
      }] : []
    };
  }

  /**
   * Calculate overall health from component healths
   * @param {Object} apiHealth - API health
   * @param {Object} gameHealth - Game health
   * @returns {Object} Overall health
   */
  calculateOverallHealth(apiHealth, gameHealth) {
    const score = Math.round((apiHealth.score + gameHealth.score) / 2);
    return { score };
  }

  /**
   * Determine system status from health score
   * @param {Object} overallHealth - Overall health object
   * @returns {String} System status
   */
  determineSystemStatus(overallHealth) {
    const score = overallHealth.score;
    if (score >= 90) return 'healthy';
    if (score >= 70) return 'degraded';
    return 'unhealthy';
  }

  /**
   * Get empty analysis object
   * @returns {Object} Empty analysis
   */
  getEmptyAnalysis() {
    return {
      totalCalls: 0,
      successfulCalls: 0,
      failedCalls: 0,
      successRate: 0,
      errorRate: 0,
      avgLatency: 0,
      maxLatency: 0,
      minLatency: 0,
      apiTypes: [],
      statusCodes: []
    };
  }

  /**
   * Categorize latency value
   * @param {Number} latency - Latency in ms
   * @returns {String} Latency category
   */
  categorizeLatency(latency) {
    if (!latency) return 'unknown';
    if (latency < 100) return 'fast';
    if (latency < 500) return 'normal';
    if (latency < 1000) return 'slow';
    return 'very_slow';
  }

  /**
   * Categorize HTTP status code
   * @param {Number} status - HTTP status code
   * @returns {String} Status category
   */
  categorizeStatus(status) {
    if (status >= 200 && status < 300) return 'success';
    if (status >= 300 && status < 400) return 'redirect';
    if (status >= 400 && status < 500) return 'client_error';
    if (status >= 500) return 'server_error';
    return 'unknown';
  }

  /**
   * Count consecutive errors in API calls
   * @param {Array} monitorData - API monitor data
   * @returns {Number} Consecutive error count
   */
  countConsecutiveErrors(monitorData) {
    let consecutive = 0;
    let maxConsecutive = 0;

    for (const api of monitorData) {
      if (!api.is_success) {
        consecutive++;
        maxConsecutive = Math.max(maxConsecutive, consecutive);
      } else {
        consecutive = 0;
      }
    }

    return maxConsecutive;
  }

  /**
   * Calculate percentile for array of numbers
   * @param {Array} values - Array of numbers
   * @param {Number} percentile - Percentile (0-100)
   * @returns {Number} Percentile value
   */
  calculatePercentile(values, percentile) {
    if (!values || values.length === 0) return 0;

    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;

    return sorted[Math.max(0, index)];
  }

  /**
   * Get time range from option string
   * @param {String} timeRangeOption - Time range option
   * @returns {Object} Time range object
   */
  getTimeRangeFromOption(timeRangeOption) {
    const now = new Date();
    let start;

    switch (timeRangeOption) {
      case 'last_5min':
        start = new Date(now.getTime() - 5 * 60 * 1000);
        break;
      case 'last_15min':
        start = new Date(now.getTime() - 15 * 60 * 1000);
        break;
      case 'last_hour':
        start = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'last_24h':
        start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      default:
        start = new Date(now.getTime() - 60 * 60 * 1000); // Default to last hour
    }

    return {
      start: start.toISOString(),
      end: now.toISOString(),
      startTime: start.toISOString(),
      endTime: now.toISOString()
    };
  }

  /**
   * Consolidate alerts from multiple results
   * @param {Object} results - Results from parallel operations
   * @returns {Array} Consolidated alerts
   */
  consolidateAlerts(results) {
    const alerts = [];

    Object.values(results).forEach(result => {
      if (result.success && result.data.alerts) {
        alerts.push(...result.data.alerts);
      }
    });

    return alerts.sort((a, b) => {
      const severityOrder = { critical: 3, error: 2, warning: 1, info: 0 };
      return severityOrder[b.severity] - severityOrder[a.severity];
    });
  }

  /**
   * Calculate detailed metrics for a time range
   * @param {Object} apiMonitorDAO - API monitor DAO
   * @param {Object} timeRange - Time range
   * @returns {Object} Detailed metrics
   */
  async calculateDetailedMetrics(apiMonitorDAO, timeRange) {
    const calls = await apiMonitorDAO.getRecentApiCalls(timeRange);

    if (!calls || calls.length === 0) {
      return {
        totalCalls: 0,
        successfulCalls: 0,
        failedCalls: 0,
        avgLatency: 0,
        maxLatency: 0,
        minLatency: 0,
        p95Latency: 0,
        p99Latency: 0
      };
    }

    const successful = calls.filter(call => call.is_success);
    const latencies = calls.map(call => call.latency).filter(l => l != null);

    return {
      totalCalls: calls.length,
      successfulCalls: successful.length,
      failedCalls: calls.length - successful.length,
      avgLatency: latencies.length > 0 ? Math.round(latencies.reduce((sum, l) => sum + l, 0) / latencies.length) : 0,
      maxLatency: Math.max(...latencies, 0),
      minLatency: Math.min(...latencies, 0),
      p95Latency: this.calculatePercentile(latencies, 95),
      p99Latency: this.calculatePercentile(latencies, 99)
    };
  }

  /**
   * Calculate performance indicators
   * @param {Object} metrics - Performance metrics
   * @returns {Object} Performance indicators
   */
  calculatePerformanceIndicators(metrics) {
    const successRate = metrics.totalCalls > 0 ? (metrics.successfulCalls / metrics.totalCalls * 100) : 100;
    const errorRate = 100 - successRate;

    return {
      healthScore: this.calculateHealthScore({ avgLatency: metrics.avgLatency, errorRate }),
      reliability: successRate >= 99.9 ? 'excellent' : successRate >= 99 ? 'good' : successRate >= 95 ? 'fair' : 'poor',
      latencyGrade: metrics.avgLatency <= 100 ? 'A' : metrics.avgLatency <= 300 ? 'B' : metrics.avgLatency <= 500 ? 'C' : 'D',
      availability: successRate.toFixed(2) + '%'
    };
  }

  /**
   * Generate performance insights
   * @param {Object} metrics - Performance metrics
   * @param {Object} indicators - Performance indicators
   * @returns {Array} Performance insights
   */
  generatePerformanceInsights(metrics, indicators) {
    const insights = [];

    if (indicators.healthScore < 70) {
      insights.push({
        type: 'concern',
        message: 'System health score is below acceptable threshold',
        impact: 'high'
      });
    }

    if (metrics.avgLatency > 500) {
      insights.push({
        type: 'performance',
        message: 'Average API latency is higher than expected',
        impact: 'medium'
      });
    }

    if (metrics.failedCalls > metrics.totalCalls * 0.05) {
      insights.push({
        type: 'reliability',
        message: 'Error rate is above 5% threshold',
        impact: 'high'
      });
    }

    return insights;
  }

  /**
   * Generate performance recommendations
   * @param {Object} indicators - Performance indicators
   * @returns {Array} Performance recommendations
   */
  generatePerformanceRecommendations(indicators) {
    const recommendations = [];

    if (indicators.latencyGrade === 'D') {
      recommendations.push({
        priority: 'high',
        action: 'Investigate high latency APIs and optimize database queries',
        expected_improvement: '30-50% latency reduction'
      });
    }

    if (indicators.reliability === 'poor') {
      recommendations.push({
        priority: 'critical',
        action: 'Implement retry mechanisms and circuit breakers for failing APIs',
        expected_improvement: 'Improved reliability and user experience'
      });
    }

    return recommendations;
  }

  /**
   * Analyze API type performance
   * @param {Array} apiCalls - API calls for specific type
   * @returns {Object} API type performance analysis
   */
  analyzeApiTypePerformance(apiCalls) {
    if (!apiCalls || apiCalls.length === 0) {
      return {
        avgLatency: 0,
        successRate: 0,
        errorCount: 0,
        callVolume: 0
      };
    }

    const successful = apiCalls.filter(call => call.is_success);
    const latencies = apiCalls.map(call => call.latency).filter(l => l != null);
    const avgLatency = latencies.length > 0 ? latencies.reduce((sum, l) => sum + l, 0) / latencies.length : 0;

    return {
      avgLatency: Math.round(avgLatency),
      successRate: (successful.length / apiCalls.length * 100).toFixed(2),
      errorCount: apiCalls.length - successful.length,
      callVolume: apiCalls.length,
      latencyDistribution: this.calculateLatencyDistribution(latencies)
    };
  }

  /**
   * Calculate API type trends
   * @param {Array} apiCalls - API calls
   * @returns {Object} Trend analysis
   */
  calculateApiTypeTrends(apiCalls) {
    // Simplified trend calculation
    if (!apiCalls || apiCalls.length < 2) {
      return {
        volumeTrend: 'stable',
        latencyTrend: 'stable',
        errorTrend: 'stable'
      };
    }

    const sortedCalls = apiCalls.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    const midpoint = Math.floor(sortedCalls.length / 2);
    const firstHalf = sortedCalls.slice(0, midpoint);
    const secondHalf = sortedCalls.slice(midpoint);

    const firstAvgLatency = firstHalf.reduce((sum, call) => sum + (call.latency || 0), 0) / firstHalf.length;
    const secondAvgLatency = secondHalf.reduce((sum, call) => sum + (call.latency || 0), 0) / secondHalf.length;

    const latencyTrend = secondAvgLatency > firstAvgLatency * 1.1 ? 'increasing' :
                        secondAvgLatency < firstAvgLatency * 0.9 ? 'decreasing' : 'stable';

    return {
      volumeTrend: secondHalf.length > firstHalf.length * 1.1 ? 'increasing' : 'stable',
      latencyTrend,
      errorTrend: 'stable' // Simplified
    };
  }

  /**
   * Generate API type specific alerts
   * @param {Object} analysis - API type analysis
   * @returns {Array} API type alerts
   */
  generateApiTypeAlerts(analysis) {
    const alerts = [];

    if (parseFloat(analysis.successRate) < 95) {
      alerts.push({
        type: 'api_type_error_rate',
        severity: 'warning',
        message: `API success rate is ${analysis.successRate}%, below 95% threshold`
      });
    }

    if (analysis.avgLatency > 1000) {
      alerts.push({
        type: 'api_type_latency',
        severity: 'error',
        message: `API average latency is ${analysis.avgLatency}ms, above 1000ms threshold`
      });
    }

    return alerts;
  }

  /**
   * Generate latency alerts
   * @param {Array} apiCalls - API calls
   * @returns {Array} Latency alerts
   */
  generateLatencyAlerts(apiCalls) {
    const alerts = [];
    const latencies = apiCalls.map(call => call.latency).filter(l => l != null);

    if (latencies.length > 0) {
      const avgLatency = latencies.reduce((sum, l) => sum + l, 0) / latencies.length;
      const p95Latency = this.calculatePercentile(latencies, 95);

      if (avgLatency > this.alertThresholds.latency) {
        alerts.push({
          type: 'high_avg_latency',
          severity: 'warning',
          message: `Average latency ${Math.round(avgLatency)}ms exceeds threshold`,
          timestamp: new Date().toISOString()
        });
      }

      if (p95Latency > this.alertThresholds.latency * 2) {
        alerts.push({
          type: 'high_p95_latency',
          severity: 'error',
          message: `95th percentile latency ${Math.round(p95Latency)}ms is very high`,
          timestamp: new Date().toISOString()
        });
      }
    }

    return alerts;
  }

  /**
   * Generate error rate alerts
   * @param {Array} apiCalls - API calls
   * @returns {Array} Error rate alerts
   */
  generateErrorRateAlerts(apiCalls) {
    const alerts = [];

    if (apiCalls.length > 0) {
      const failedCalls = apiCalls.filter(call => !call.is_success);
      const errorRate = (failedCalls.length / apiCalls.length) * 100;

      if (errorRate > this.alertThresholds.errorRate) {
        alerts.push({
          type: 'high_error_rate',
          severity: errorRate > 15 ? 'critical' : 'warning',
          message: `Error rate ${errorRate.toFixed(2)}% exceeds threshold`,
          timestamp: new Date().toISOString()
        });
      }
    }

    return alerts;
  }

  /**
   * Generate volume alerts
   * @param {Array} apiCalls - API calls
   * @returns {Array} Volume alerts
   */
  generateVolumeAlerts(apiCalls) {
    const alerts = [];

    // Simple volume check - could be enhanced with historical comparison
    if (apiCalls.length === 0) {
      alerts.push({
        type: 'no_api_activity',
        severity: 'warning',
        message: 'No API activity detected in the last period',
        timestamp: new Date().toISOString()
      });
    }

    return alerts;
  }

  /**
   * Generate game alerts
   * @param {Array} recentGames - Recent games
   * @returns {Array} Game alerts
   */
  generateGameAlerts(recentGames) {
    const alerts = [];

    if (recentGames.length > 0) {
      const errorGames = recentGames.filter(game => game.has_error);
      const errorRate = (errorGames.length / recentGames.length) * 100;

      if (errorRate > 10) {
        alerts.push({
          type: 'high_game_error_rate',
          severity: 'error',
          message: `Game error rate ${errorRate.toFixed(2)}% is above 10% threshold`,
          timestamp: new Date().toISOString()
        });
      }
    }

    return alerts;
  }

  /**
   * Calculate latency distribution
   * @param {Array} latencies - Latency values
   * @returns {Object} Latency distribution
   */
  calculateLatencyDistribution(latencies) {
    if (!latencies || latencies.length === 0) {
      return { fast: 0, normal: 0, slow: 0, very_slow: 0 };
    }

    const distribution = { fast: 0, normal: 0, slow: 0, very_slow: 0 };

    latencies.forEach(latency => {
      if (latency < 100) distribution.fast++;
      else if (latency < 500) distribution.normal++;
      else if (latency < 1000) distribution.slow++;
      else distribution.very_slow++;
    });

    return distribution;
  }
}

module.exports = MonitoringService;