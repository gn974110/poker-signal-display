/**
 * Game Routes
 * RESTful API routes for game round queries and operations
 */

const express = require('express');
const GameController = require('../controllers/gameController');
const { validators } = require('../middleware/validation');
const logger = require('../utils/logger');

const router = express.Router();
const gameController = new GameController();

// Middleware to log all requests to game routes
router.use((req, res, next) => {
  const startTime = Date.now();

  // Log request
  logger.info(`[${req.method} ${req.path}] Started`, {
    params: req.params,
    query: req.query,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Add response time tracking
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    logger.info(`[${req.method} ${req.path}] Completed ${res.statusCode} (${responseTime}ms)`);
  });

  next();
});

/**
 * GET /api/rounds/search
 * Search rounds by round ID pattern
 * Query params: q (search query), limit (max results)
 */
router.get('/search', async (req, res, next) => {
  await gameController.searchRounds(req, res, next);
});

/**
 * GET /api/rounds/:roundId/full
 * Get complete game information (all data combined)
 */
router.get('/:roundId/full',
  validators.validateRoundIdParam,
  async (req, res, next) => {
    await gameController.getFullGameInfo(req, res, next);
  }
);

/**
 * GET /api/rounds/:roundId/result
 * Get game result only (lightweight endpoint)
 */
router.get('/:roundId/result',
  validators.validateRoundIdParam,
  async (req, res, next) => {
    await gameController.getGameResult(req, res, next);
  }
);

/**
 * GET /api/rounds/:roundId/states
 * Get game state history by round ID
 */
router.get('/:roundId/states',
  validators.validateRoundIdParam,
  async (req, res, next) => {
    await gameController.getGameStateHistory(req, res, next);
  }
);

/**
 * GET /api/rounds/:roundId/monitor
 * Get API monitor data by round ID
 */
router.get('/:roundId/monitor',
  validators.validateRoundIdParam,
  async (req, res, next) => {
    await gameController.getApiMonitorData(req, res, next);
  }
);

/**
 * GET /api/rounds/:roundId
 * Get detailed game information by round ID
 */
router.get('/:roundId',
  validators.validateRoundIdParam,
  async (req, res, next) => {
    await gameController.getGameByRoundId(req, res, next);
  }
);

/**
 * GET /api/rounds
 * Get games list with filtering and pagination
 * Query params: page, limit, startDate, endDate, result, merchantCode, hall, tableNo, hasError
 */
router.get('/',
  validators.validateGamesListQuery,
  async (req, res, next) => {
    await gameController.getGamesList(req, res, next);
  }
);

module.exports = router;