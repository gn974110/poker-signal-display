const express = require('express');
const router = express.Router();
const MonitoringService = require('../services/MonitoringService');
const { asyncHandler } = require('./middleware/errorHandler');
const {
  validateRoundId,
  validateDateRange,
  validateTimeframe,
  validateGranularity,
  validateBooleans,
  sanitizeInputs
} = require('./middleware/validation');

/**
 * @route GET /api/monitor
 * @desc Get API monitoring overview
 * @access Public
 * @returns {Object} Basic API information and endpoints
 */
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API Monitoring Service',
    version: '1.0.0',
    endpoints: {
      apiMonitor: '/api/monitor/:roundId',
      realTimeMetrics: '/api/monitor/realtime',
      performanceTrends: '/api/monitor/trends',
      systemHealth: '/api/monitor/health',
      errorAnalysis: '/api/monitor/errors',
      performanceComparison: '/api/monitor/comparison'
    }
  });
});

/**
 * @route GET /api/monitor/:roundId
 * @desc Get API monitoring data for a specific round
 * @access Public
 * @param {string} roundId - Game round ID
 * @returns {Object} API monitoring data with analysis and alerts
 */
router.get('/:roundId',
  validateRoundId,
  sanitizeInputs(['roundId']),
  asyncHandler(async (req, res) => {
    const { roundId } = req.params;
    const monitoringService = new MonitoringService();
    const monitorData = await monitoringService.getApiMonitorData(roundId);

    res.json({
      success: true,
      data: monitorData,
      roundId: roundId
    });
  })
);

/**
 * @route GET /api/monitor/realtime
 * @desc Get real-time API performance metrics
 * @access Public
 * @param {string} [startTime] - Start time for metrics (ISO string, defaults to 1 hour ago)
 * @param {string} [endTime] - End time for metrics (ISO string, defaults to now)
 * @returns {Object} Real-time performance metrics with breakdown and trends
 */
router.get('/realtime',
  validateDateRange([]),
  asyncHandler(async (req, res) => {
    const monitoringService = new MonitoringService();

    const filters = {
      startTime: req.query.startTime,
      endTime: req.query.endTime
    };

    // Remove undefined values
    Object.keys(filters).forEach(key => {
      if (!filters[key]) delete filters[key];
    });

    const metrics = await monitoringService.getRealTimeMetrics(filters);

    res.json({
      success: true,
      data: metrics,
      filters: filters
    });
  })
);

/**
 * @route GET /api/monitor/trends
 * @desc Get API performance trends over time
 * @access Public
 * @param {string} startDate - Start date for trends (ISO string)
 * @param {string} endDate - End date for trends (ISO string)
 * @param {string} [granularity=hour] - Time granularity (hour/day/week)
 * @returns {Object} Performance trends with analysis and recommendations
 */
router.get('/trends',
  validateDateRange(['startDate', 'endDate']),
  validateGranularity,
  asyncHandler(async (req, res) => {
    const { startDate, endDate, granularity = 'hour' } = req.query;
    const monitoringService = new MonitoringService();

    const dateRange = {
      startDate,
      endDate
    };

    const trends = await monitoringService.getPerformanceTrends(dateRange, granularity);

    res.json({
      success: true,
      data: trends,
      dateRange: dateRange,
      granularity: granularity
    });
  })
);

/**
 * @route GET /api/monitor/health
 * @desc Get system health status
 * @access Public
 * @param {boolean} [includeDetails=false] - Include detailed health information
 * @returns {Object} System health information with component status
 */
router.get('/health',
  validateBooleans(['includeDetails']),
  asyncHandler(async (req, res) => {
    const monitoringService = new MonitoringService();

    const options = {
      includeDetails: req.query.includeDetails === true
    };

    const health = await monitoringService.getSystemHealth(options);

    // Set appropriate HTTP status based on health
    let statusCode = 200;
    if (health.status === 'degraded') {
      statusCode = 207; // Multi-Status
    } else if (health.status === 'unhealthy') {
      statusCode = 503; // Service Unavailable
    }

    res.status(statusCode).json({
      success: true,
      data: health,
      options: options
    });
  })
);

/**
 * @route GET /api/monitor/errors
 * @desc Get API error analysis
 * @access Public
 * @param {string} [startTime] - Start time for error analysis (ISO string, defaults to 1 hour ago)
 * @param {string} [endTime] - End time for error analysis (ISO string, defaults to now)
 * @returns {Object} Error analysis with categorization and recommendations
 */
router.get('/errors',
  validateDateRange([]),
  asyncHandler(async (req, res) => {
    const monitoringService = new MonitoringService();

    const filters = {
      startTime: req.query.startTime,
      endTime: req.query.endTime
    };

    // Remove undefined values
    Object.keys(filters).forEach(key => {
      if (!filters[key]) delete filters[key];
    });

    const errorAnalysis = await monitoringService.getErrorAnalysis(filters);

    res.json({
      success: true,
      data: errorAnalysis,
      filters: filters
    });
  })
);

/**
 * @route GET /api/monitor/comparison
 * @desc Get API performance comparison between periods
 * @access Public
 * @param {string} currentStart - Current period start date (ISO string)
 * @param {string} currentEnd - Current period end date (ISO string)
 * @param {string} previousStart - Previous period start date (ISO string)
 * @param {string} previousEnd - Previous period end date (ISO string)
 * @returns {Object} Performance comparison with insights
 */
router.get('/comparison',
  validateDateRange(['currentStart', 'currentEnd', 'previousStart', 'previousEnd']),
  asyncHandler(async (req, res) => {
    const { currentStart, currentEnd, previousStart, previousEnd } = req.query;
    const monitoringService = new MonitoringService();

    const currentPeriod = {
      startDate: currentStart,
      endDate: currentEnd
    };

    const previousPeriod = {
      startDate: previousStart,
      endDate: previousEnd
    };

    const comparison = await monitoringService.getPerformanceComparison(currentPeriod, previousPeriod);

    res.json({
      success: true,
      data: comparison,
      periods: {
        current: currentPeriod,
        previous: previousPeriod
      }
    });
  })
);

/**
 * @route GET /api/monitor/metrics/summary
 * @desc Get summarized metrics for dashboard
 * @access Public
 * @param {string} [timeframe=1h] - Time frame for summary (1h, 6h, 24h, 7d)
 * @returns {Object} Summarized metrics for dashboard display
 */
router.get('/metrics/summary',
  validateTimeframe,
  asyncHandler(async (req, res) => {
    const { timeframe = '1h' } = req.query;

    // Calculate time range based on timeframe
    const endTime = new Date();
    const startTime = new Date();

    switch (timeframe) {
      case '1h':
        startTime.setHours(endTime.getHours() - 1);
        break;
      case '6h':
        startTime.setHours(endTime.getHours() - 6);
        break;
      case '24h':
        startTime.setHours(endTime.getHours() - 24);
        break;
      case '7d':
        startTime.setDate(endTime.getDate() - 7);
        break;
      default:
        startTime.setHours(endTime.getHours() - 1);
    }

    const monitoringService = new MonitoringService();

    const filters = {
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString()
    };

    const [realTimeMetrics, health] = await Promise.all([
      monitoringService.getRealTimeMetrics(filters),
      monitoringService.getSystemHealth({ includeDetails: false })
    ]);

    const summary = {
      timeframe,
      period: {
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString()
      },
      metrics: {
        totalCalls: realTimeMetrics.metrics.totalCalls,
        avgLatency: realTimeMetrics.metrics.avgLatency,
        errorRate: parseFloat(realTimeMetrics.metrics.errorRate),
        successRate: parseFloat(realTimeMetrics.metrics.successRate),
        healthScore: health.healthScore
      },
      status: health.status,
      alerts: realTimeMetrics.alerts || []
    };

    res.json({
      success: true,
      data: summary,
      timeframe: timeframe
    });
  })
);

module.exports = router;