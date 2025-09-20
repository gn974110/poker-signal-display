/**
 * Routes Index
 * Main router configuration for all API endpoints
 */

const express = require('express');
const gameRoutes = require('./gameRoutes');
const GameController = require('../controllers/gameController');
const { validators, errorHandler } = require('../middleware/validation');
const logger = require('../utils/logger');

const router = express.Router();
const gameController = new GameController();

// API health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'poker-signal-display-api'
    }
  });
});

// API information endpoint
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      service: 'Poker Signal Display API',
      version: '1.0.0',
      description: '基於scanner資料庫的遊戲資料查詢API',
      endpoints: [
        'GET /api/health - 健康檢查',
        'GET /api/rounds - 遊戲列表查詢',
        'GET /api/rounds/search - 局號搜尋',
        'GET /api/rounds/:roundId - 單一遊戲詳情',
        'GET /api/rounds/:roundId/result - 遊戲結果',
        'GET /api/rounds/:roundId/states - 狀態歷程',
        'GET /api/rounds/:roundId/monitor - API監控資料',
        'GET /api/rounds/:roundId/full - 完整遊戲資訊',
        'GET /api/stats - 統計概覽',
        'GET /api/result-types - 結果類型列表'
      ]
    }
  });
});

/**
 * GET /api/stats
 * Get statistics overview
 * Query params: period (today|week|month), merchantCode
 */
router.get('/stats',
  validators.validateStatsQuery,
  async (req, res, next) => {
    await gameController.getGameStats(req, res, next);
  }
);

/**
 * GET /api/result-types
 * Get available result types
 */
router.get('/result-types', async (req, res, next) => {
  await gameController.getResultTypes(req, res, next);
});

// Mount game routes under /rounds
router.use('/rounds', gameRoutes);

// Global error handler (must be last)
router.use(errorHandler);

module.exports = router;