/**
 * Rounds API Routes
 * RESTful endpoints for game round queries, state history, and monitoring
 */

const express = require('express');
const router = express.Router();
const { getServiceFactory } = require('../services');
const { validateRoundId, validatePagination, validateDateRange } = require('./middleware/validation');
const { requestLogger } = require('./middleware/requestLogger');
const { errorHandler } = require('./middleware/errorHandler');

// Apply common middleware
router.use(requestLogger('rounds'));

/**
 * GET /api/rounds/:roundId
 * Get single round by ID with complete information
 */
router.get('/:roundId', validateRoundId, async (req, res) => {
  try {
    const { roundId } = req.params;
    const serviceFactory = getServiceFactory();
    const gameService = serviceFactory.getService('game');

    const gameData = await gameService.getGameByRoundId(roundId);

    // Transform to API specification format
    const response = {
      roundId: gameData.gameLog.round_id,
      shoeId: gameData.gameLog.shoe_id,
      merchantCode: gameData.gameLog.merchant_code,
      hall: gameData.gameLog.hall,
      tableNo: gameData.gameLog.table_no,
      stateSequence: gameData.gameLog.state_sequence,
      startTime: gameData.gameLog.start_time,
      endTime: gameData.gameLog.end_time,
      duration: gameData.gameLog.duration,
      pushDomain: gameData.gameLog.push_domain,
      hasError: gameData.gameLog.has_error,
      result: gameData.gameResult ? {
        outcome: gameData.gameResult.result,
        bankerCards: gameData.gameResult.banker_cards,
        playerCards: gameData.gameResult.player_cards,
        bankerPoints: gameData.gameResult.banker_points,
        playerPoints: gameData.gameResult.player_points
      } : null
    };

    res.json({
      success: true,
      data: response,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        performance: gameData.performance
      }
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
});

/**
 * GET /api/rounds
 * Get rounds list with pagination and filtering
 */
router.get('/', validatePagination, validateDateRange([]), async (req, res) => {
  try {
    const serviceFactory = getServiceFactory();
    const gameService = serviceFactory.getService('game');

    // Extract and validate query parameters
    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: Math.min(parseInt(req.query.limit) || 20, 100) // Max 100 items per page
    };

    const filters = {};

    // Date range filters
    if (req.query.startDate) filters.startDate = req.query.startDate;
    if (req.query.endDate) filters.endDate = req.query.endDate;

    // Game filters
    if (req.query.result) filters.result = req.query.result;
    if (req.query.merchantCode) filters.merchantCode = req.query.merchantCode;
    if (req.query.hall) filters.hall = req.query.hall;
    if (req.query.tableNo) filters.tableNo = req.query.tableNo;
    if (req.query.shoeId) filters.shoeId = req.query.shoeId;
    if (req.query.hasError !== undefined) filters.hasError = req.query.hasError === 'true';

    const result = await gameService.getGamesList(filters, pagination);

    // Transform data to API specification format
    const transformedData = result.data.map(game => ({
      roundId: game.round_id,
      shoeId: game.shoe_id,
      merchantCode: game.merchant_code,
      hall: game.hall,
      tableNo: game.table_no,
      startTime: game.start_time,
      duration: game.duration,
      result: game.result,
      hasError: game.has_error
    }));

    res.json({
      success: true,
      data: transformedData,
      pagination: {
        page: result.pagination.page,
        limit: result.pagination.limit,
        total: result.pagination.total,
        totalPages: result.pagination.totalPages
      },
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        filters: filters,
        stats: result.meta?.stats
      }
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
});

/**
 * GET /api/rounds/:roundId/states
 * Get state history for a specific round
 */
router.get('/:roundId/states', validateRoundId, async (req, res) => {
  try {
    const { roundId } = req.params;
    const serviceFactory = getServiceFactory();
    const gameService = serviceFactory.getService('game');

    const stateData = await gameService.getGameStateHistory(roundId);

    // Transform to API specification format
    const response = {
      roundId: roundId,
      states: stateData.states ? stateData.states.map(state => ({
        sequenceNo: state.sequence_no,
        status: state.status,
        statusMessage: state.status_message,
        cardInfo: state.card_info,
        pushAttempted: state.push_attempted,
        pushSuccess: state.push_success,
        pushLatency: state.push_latency,
        createdAt: state.created_at
      })) : []
    };

    res.json({
      success: true,
      data: response,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        summary: stateData.summary,
        analysis: stateData.analysis
      }
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
});

/**
 * GET /api/rounds/:roundId/monitor
 * Get API monitoring data for a specific round
 */
router.get('/:roundId/monitor', validateRoundId, async (req, res) => {
  try {
    const { roundId } = req.params;
    const serviceFactory = getServiceFactory();
    const monitoringService = serviceFactory.getService('monitoring');

    const monitorData = await monitoringService.getApiMonitorData(roundId);

    // Transform to API specification format
    const response = {
      roundId: roundId,
      apiCalls: monitorData.data.map(api => ({
        apiType: api.api_type,
        url: api.url,
        responseStatus: api.response_status,
        latency: api.latency,
        isSuccess: api.is_success,
        errorType: api.error_type,
        createdAt: api.created_at
      }))
    };

    res.json({
      success: true,
      data: response,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        analysis: monitorData.analysis,
        alerts: monitorData.alerts
      }
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
});

module.exports = router;