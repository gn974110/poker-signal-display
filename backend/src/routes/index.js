const express = require('express');
const router = express.Router();

// Import route modules
const gamesRouter = require('./games');
const playersRouter = require('./players');
const signalsRouter = require('./signals');

// API version info
router.get('/', (req, res) => {
  res.json({
    message: 'Poker Signal Display API',
    version: '1.0.0',
    endpoints: {
      games: '/api/games',
      players: '/api/players',
      signals: '/api/signals'
    }
  });
});

// Route handlers
router.use('/games', gamesRouter);
router.use('/players', playersRouter);
router.use('/signals', signalsRouter);

module.exports = router;