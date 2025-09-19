const express = require('express');
const router = express.Router();

// Import route modules
const gamesRouter = require('./games');
const playersRouter = require('./players');
const signalsRouter = require('./signals');
const apiMonitorRouter = require('./api-monitor');
const healthRouter = require('./health');
const roundsRouter = require('./rounds');
const statsRouter = require('./stats');

// API version info
router.get('/', (req, res) => {
  res.json({
    message: 'Poker Signal Display API',
    version: '1.0.0',
    endpoints: {
      games: '/api/games',
      players: '/api/players',
      signals: '/api/signals',
      monitor: '/api/monitor',
      rounds: '/api/rounds',
      stats: '/api/stats',
      health: '/health'
    }
  });
});

// Route handlers
router.use('/games', gamesRouter);
router.use('/players', playersRouter);
router.use('/signals', signalsRouter);
router.use('/monitor', apiMonitorRouter);
router.use('/rounds', roundsRouter);
router.use('/stats', statsRouter);

// Health routes are mounted at root level
router.use('/health', healthRouter);

module.exports = router;