/**
 * Statistics API Routes
 * RESTful endpoints for game statistics and result type information
 */

const express = require('express');
const router = express.Router();
const { getServiceFactory } = require('../services');
const { validateDateRange } = require('./middleware/validation');
const { requestLogger } = require('./middleware/requestLogger');
const { errorHandler } = require('./middleware/errorHandler');

// Apply common middleware
router.use(requestLogger('stats'));

/**
 * GET /api/stats
 * Get statistics overview with configurable time period
 */
router.get('/', validateDateRange([]), async (req, res) => {
  try {
    const serviceFactory = getServiceFactory();
    const gameService = serviceFactory.getService('game');
    const aggregationService = serviceFactory.getService('aggregation');

    // Parse period parameter and create date range
    const period = req.query.period || 'today';
    const merchantCode = req.query.merchantCode;

    let dateRange;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (period) {
      case 'today':
        dateRange = {
          startDate: today.toISOString(),
          endDate: now.toISOString()
        };
        break;
      case 'week':
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - 7);
        dateRange = {
          startDate: weekStart.toISOString(),
          endDate: now.toISOString()
        };
        break;
      case 'month':
        const monthStart = new Date(today);
        monthStart.setDate(today.getDate() - 30);
        dateRange = {
          startDate: monthStart.toISOString(),
          endDate: now.toISOString()
        };
        break;
      default:
        // Use custom date range if provided
        if (req.query.startDate && req.query.endDate) {
          dateRange = {
            startDate: req.query.startDate,
            endDate: req.query.endDate
          };
        } else {
          dateRange = {
            startDate: today.toISOString(),
            endDate: now.toISOString()
          };
        }
    }

    // Add merchant filter if provided
    const filters = {};
    if (merchantCode) {
      filters.merchantCode = merchantCode;
    }

    // Get statistics from multiple services
    const [gameStats, resultTypes] = await Promise.all([
      gameService.getGameStats(dateRange),
      gameService.getResultTypes(filters)
    ]);

    // Calculate today's rounds
    const todayStats = await gameService.getGameStats({
      startDate: today.toISOString(),
      endDate: now.toISOString()
    });

    // Calculate result distribution
    const resultDistribution = {
      bankerWins: 0,
      playerWins: 0,
      ties: 0
    };

    if (resultTypes && resultTypes.length > 0) {
      resultTypes.forEach(result => {
        switch (result.result) {
          case 'Banker Win':
            resultDistribution.bankerWins = result.count;
            break;
          case 'Player Win':
            resultDistribution.playerWins = result.count;
            break;
          case 'Tie':
            resultDistribution.ties = result.count;
            break;
        }
      });
    }

    // Calculate derived metrics
    const totalRounds = gameStats.games?.totalGames || 0;
    const todayRounds = todayStats.games?.totalGames || 0;
    const avgLatency = gameStats.performance?.avgLatency || 0;
    const successRate = gameStats.performance?.completionRate || 100;

    // Error statistics
    const errorStats = {
      totalErrors: gameStats.games?.errorCount || 0,
      errorTypes: gameStats.games?.errorBreakdown || {}
    };

    const response = {
      totalRounds,
      todayRounds,
      resultDistribution,
      avgLatency,
      successRate,
      errorStats
    };

    res.json({
      success: true,
      data: response,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        period: {
          type: period,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate
        },
        filters: filters,
        detailed: {
          gameStats: gameStats,
          resultTypes: resultTypes
        }
      }
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
});

/**
 * GET /api/result-types
 * Get available result types
 */
router.get('/result-types', async (req, res) => {
  try {
    const serviceFactory = getServiceFactory();
    const gameService = serviceFactory.getService('game');

    // Extract optional filters
    const filters = {};
    if (req.query.merchantCode) filters.merchantCode = req.query.merchantCode;
    if (req.query.startDate) filters.startDate = req.query.startDate;
    if (req.query.endDate) filters.endDate = req.query.endDate;

    const resultTypes = await gameService.getResultTypes(filters);

    // Transform to API specification format
    const types = resultTypes.map(rt => rt.result);
    const uniqueTypes = [...new Set(types)];

    // Standard result types for Baccarat
    const standardTypes = ['Banker Win', 'Player Win', 'Tie'];

    // Merge with any custom types found in data
    const allTypes = [...new Set([...standardTypes, ...uniqueTypes])];

    const response = {
      types: allTypes
    };

    res.json({
      success: true,
      data: response,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        filters: filters,
        detailed: resultTypes
      }
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
});

module.exports = router;