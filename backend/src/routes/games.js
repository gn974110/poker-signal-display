const express = require('express');
const router = express.Router();
const GameService = require('../services/GameService');
const { asyncHandler } = require('./middleware/errorHandler');
const {
  validateRoundId,
  validateDateRange,
  validatePagination,
  validateSearchQuery,
  validateBooleans,
  sanitizeInputs
} = require('./middleware/validation');

/**
 * @route GET /api/games
 * @desc Get paginated list of games with filtering options
 * @access Public
 * @param {string} [merchant_code] - Filter by merchant code
 * @param {string} [hall] - Filter by hall
 * @param {string} [table_no] - Filter by table number
 * @param {string} [result] - Filter by game result (Banker Win/Player Win/Tie)
 * @param {boolean} [has_error] - Filter by error status
 * @param {string} [startDate] - Filter from date (ISO string)
 * @param {string} [endDate] - Filter to date (ISO string)
 * @param {number} [page=1] - Page number
 * @param {number} [limit=20] - Items per page
 * @param {string} [sortBy=start_time] - Sort field
 * @param {string} [sortOrder=desc] - Sort order (asc/desc)
 * @returns {Object} Paginated games list with metadata
 */
router.get('/',
  sanitizeInputs(['merchant_code', 'hall', 'table_no', 'result', 'sortBy']),
  validateDateRange([]),
  validatePagination,
  validateBooleans(['has_error']),
  asyncHandler(async (req, res) => {
    const gameService = new GameService();

    // Extract and validate query parameters
    const filters = {
      merchant_code: req.query.merchant_code,
      hall: req.query.hall,
      table_no: req.query.table_no,
      result: req.query.result,
      has_error: req.query.has_error,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };

    // Remove undefined values
    Object.keys(filters).forEach(key => {
      if (filters[key] === undefined) delete filters[key];
    });

    const pagination = {
      page: req.query.page || 1,
      limit: Math.min(req.query.limit || 20, 100),
      sortBy: req.query.sortBy || 'start_time',
      sortOrder: req.query.sortOrder || 'desc'
    };

    const result = await gameService.getGamesList(filters, pagination);

    res.json({
      success: true,
      data: result.data || [],
      meta: result.meta || {},
      filters: filters,
      pagination: pagination
    });
  })
);

/**
 * @route GET /api/games/stats
 * @desc Get game statistics for dashboard and reporting
 * @access Public
 * @param {string} [startDate] - Start date for statistics (ISO string)
 * @param {string} [endDate] - End date for statistics (ISO string)
 * @returns {Object} Comprehensive game statistics
 */
router.get('/stats',
  validateDateRange([]),
  asyncHandler(async (req, res) => {
    const gameService = new GameService();

    const dateRange = {
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };

    // Remove undefined values
    Object.keys(dateRange).forEach(key => {
      if (!dateRange[key]) delete dateRange[key];
    });

    const stats = await gameService.getGameStats(dateRange);

    res.json({
      success: true,
      data: stats,
      dateRange: dateRange
    });
  })
);

/**
 * @route GET /api/games/results/types
 * @desc Get all result types with statistics
 * @access Public
 * @param {string} [merchant_code] - Filter by merchant code
 * @param {string} [hall] - Filter by hall
 * @param {string} [startDate] - Filter from date (ISO string)
 * @param {string} [endDate] - Filter to date (ISO string)
 * @returns {Array} Result types with counts and percentages
 */
router.get('/results/types',
  sanitizeInputs(['merchant_code', 'hall']),
  validateDateRange([]),
  asyncHandler(async (req, res) => {
    const gameService = new GameService();

    const filters = {
      merchant_code: req.query.merchant_code,
      hall: req.query.hall,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };

    // Remove undefined values
    Object.keys(filters).forEach(key => {
      if (!filters[key]) delete filters[key];
    });

    const resultTypes = await gameService.getResultTypes(filters);

    res.json({
      success: true,
      data: resultTypes,
      filters: filters
    });
  })
);

/**
 * @route GET /api/games/recent
 * @desc Get recent game activity
 * @access Public
 * @param {number} [limit=10] - Number of recent games (max 50)
 * @returns {Array} Recent games with status information
 */
router.get('/recent',
  validatePagination,
  asyncHandler(async (req, res) => {
    const gameService = new GameService();

    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const recentGames = await gameService.getRecentGames(limit);

    res.json({
      success: true,
      data: recentGames,
      limit: limit
    });
  })
);

/**
 * @route GET /api/games/search
 * @desc Search games by various criteria
 * @access Public
 * @param {string} query - Search query
 * @param {string} [type=round_id] - Search type (round_id, merchant_code, table)
 * @param {string} [merchant_code] - Filter by merchant code
 * @param {string} [hall] - Filter by hall
 * @param {number} [page=1] - Page number
 * @param {number} [limit=20] - Items per page
 * @returns {Object} Search results with highlights
 */
router.get('/search',
  validateSearchQuery,
  sanitizeInputs(['merchant_code', 'hall']),
  validatePagination,
  asyncHandler(async (req, res) => {
    const { query, type = 'round_id' } = req.query;
    const gameService = new GameService();

    const searchParams = {
      query: query.trim(),
      type,
      filters: {
        merchant_code: req.query.merchant_code,
        hall: req.query.hall
      },
      pagination: {
        page: req.query.page || 1,
        limit: Math.min(req.query.limit || 20, 100)
      }
    };

    // Remove undefined filter values
    Object.keys(searchParams.filters).forEach(key => {
      if (!searchParams.filters[key]) delete searchParams.filters[key];
    });

    const searchResults = await gameService.searchGames(searchParams);

    res.json({
      success: true,
      data: searchResults.results,
      meta: searchResults.searchMeta,
      searchParams: searchParams
    });
  })
);

/**
 * @route GET /api/games/:roundId
 * @desc Get complete game information by round ID
 * @access Public
 * @param {string} roundId - Game round ID
 * @returns {Object} Complete game information including log, result, state history, and API monitor data
 */
router.get('/:roundId',
  validateRoundId,
  sanitizeInputs(['roundId']),
  asyncHandler(async (req, res) => {
    const { roundId } = req.params;
    const gameService = new GameService();
    const game = await gameService.getGameByRoundId(roundId);

    res.json({
      success: true,
      data: game,
      roundId: roundId
    });
  })
);

/**
 * @route GET /api/games/:roundId/states
 * @desc Get game state history for a specific round
 * @access Public
 * @param {string} roundId - Game round ID
 * @returns {Object} State history with analysis
 */
router.get('/:roundId/states',
  validateRoundId,
  sanitizeInputs(['roundId']),
  asyncHandler(async (req, res) => {
    const { roundId } = req.params;
    const gameService = new GameService();
    const stateHistory = await gameService.getGameStateHistory(roundId);

    res.json({
      success: true,
      data: stateHistory,
      roundId: roundId
    });
  })
);

module.exports = router;