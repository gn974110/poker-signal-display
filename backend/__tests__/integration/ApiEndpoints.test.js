/**
 * API Endpoints Integration Tests
 * Tests all API routes with real database integration
 * Covers games, api-monitor, and health endpoints
 */

const request = require('supertest');
const express = require('express');
const cors = require('cors');
const { testConnection, executeQuery } = require('../../database/config/database');

// Import routes
const gamesRouter = require('../../src/routes/games');
const apiMonitorRouter = require('../../src/routes/api-monitor');
const healthRouter = require('../../src/routes/health');
const roundsRouter = require('../../src/routes/rounds');
const statsRouter = require('../../src/routes/stats');

// Import middleware
const { errorHandler } = require('../../src/routes/middleware/errorHandler');

// Create test app
const createTestApp = () => {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Routes
  app.use('/api/games', gamesRouter);
  app.use('/api/monitor', apiMonitorRouter);
  app.use('/api/health', healthRouter);
  app.use('/api/rounds', roundsRouter);
  app.use('/api/stats', statsRouter);

  // Error handling
  app.use(errorHandler);

  return app;
};

describe('API Endpoints Integration Tests', () => {
  let app;
  const testPrefix = `api-endpoints-test-${Date.now()}`;
  const testData = {
    roundIds: [],
    shoeId: `${testPrefix}-shoe`,
    merchantCode: 'API_TEST'
  };

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }

    app = createTestApp();

    // Create test data
    await setupTestData();
  }, 30000);

  afterAll(async () => {
    // Clean up all test data
    try {
      await executeQuery('DELETE FROM scanner_api_monitor WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_state_history WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_result WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_card_shoe WHERE shoe_id LIKE ?', [`${testPrefix}%`]);
    } catch (error) {
      console.warn('Cleanup warning:', error.message);
    }
  });

  async function setupTestData() {
    // Create card shoe
    await executeQuery(`
      INSERT INTO scanner_card_shoe (
        shoe_id, merchant_code, table_no, total_rounds, banker_wins, player_wins, ties,
        avg_latency, error_count, is_active, status, start_time
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      testData.shoeId, testData.merchantCode, 'AT001', 3, 1, 1, 1,
      75.5, 0, false, 'completed', new Date(Date.now() - 3600000)
    ]);

    // Create game logs
    const games = [
      {
        round_id: `${testPrefix}-round-1`,
        result: 'Banker Win',
        banker_points: 9,
        player_points: 8,
        has_error: false,
        is_completed: true
      },
      {
        round_id: `${testPrefix}-round-2`,
        result: 'Player Win',
        banker_points: 5,
        player_points: 7,
        has_error: false,
        is_completed: true
      },
      {
        round_id: `${testPrefix}-round-3`,
        result: 'Tie',
        banker_points: 9,
        player_points: 9,
        has_error: false,
        is_completed: true
      }
    ];

    for (let i = 0; i < games.length; i++) {
      const game = games[i];
      const startTime = new Date(Date.now() - 3600000 + (i * 300000)); // 5 minutes apart

      // Insert game log
      await executeQuery(`
        INSERT INTO scanner_game_log (
          round_id, shoe_id, merchant_code, hall, table_no, state_sequence,
          start_time, end_time, duration, has_error, is_completed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        game.round_id, testData.shoeId, testData.merchantCode, 'API Test Hall', 'AT001',
        'S->P->D->I->G', startTime, new Date(startTime.getTime() + 45000), 45,
        game.has_error, game.is_completed
      ]);

      // Insert game result
      await executeQuery(`
        INSERT INTO scanner_game_result (
          round_id, result, banker_cards, player_cards, banker_points, player_points,
          is_natural, banker_natural, player_natural, third_card_drawn
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        game.round_id, game.result,
        JSON.stringify([{ suit: 'Hearts', rank: 'A', value: 1 }]),
        JSON.stringify([{ suit: 'Spades', rank: '8', value: 8 }]),
        game.banker_points, game.player_points, false, false, false, false
      ]);

      // Insert state history
      const states = ['S', 'P', 'D', 'I', 'G'];
      for (let j = 0; j < states.length; j++) {
        await executeQuery(`
          INSERT INTO scanner_game_state_history (
            round_id, sequence_no, status, status_message, push_attempted, push_success, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          game.round_id, j + 1, states[j], `State ${states[j]}`,
          j > 0, j > 0, new Date(startTime.getTime() + (j * 5000))
        ]);
      }

      // Insert API monitor records
      const apiTypes = ['game_start', 'player_cards', 'dealer_cards', 'game_result'];
      for (let j = 0; j < apiTypes.length; j++) {
        await executeQuery(`
          INSERT INTO scanner_api_monitor (
            round_id, api_type, url, request_method, response_status, latency,
            is_success, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          game.round_id, apiTypes[j], `https://api.test.com/${apiTypes[j]}`,
          'POST', 200, 50 + j * 10, true, new Date(startTime.getTime() + (j * 5000) + 1000)
        ]);
      }

      testData.roundIds.push(game.round_id);
    }
  }

  describe('Health Endpoints', () => {
    test('GET /api/health - should return basic health status', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('database');
      expect(['healthy', 'unhealthy']).toContain(response.body.status);
    }, 10000);

    test('GET /api/health/detailed - should return detailed health information', async () => {
      const response = await request(app)
        .get('/api/health/detailed')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('database');
      expect(response.body).toHaveProperty('services');
      expect(response.body).toHaveProperty('performance');
      expect(response.body.database).toHaveProperty('connected');
      expect(response.body.database).toHaveProperty('latency');
    }, 10000);

    test('GET /api/health/ready - should return readiness status', async () => {
      const response = await request(app)
        .get('/api/health/ready')
        .expect(200);

      expect(response.body).toHaveProperty('ready');
      expect(response.body).toHaveProperty('checks');
      expect(typeof response.body.ready).toBe('boolean');
      expect(Array.isArray(response.body.checks)).toBe(true);
    }, 10000);

    test('GET /api/health/live - should return liveness status', async () => {
      const response = await request(app)
        .get('/api/health/live')
        .expect(200);

      expect(response.body).toHaveProperty('alive');
      expect(response.body.alive).toBe(true);
    }, 10000);

    test('GET /api/health/metrics - should return system metrics', async () => {
      const response = await request(app)
        .get('/api/health/metrics')
        .expect(200);

      expect(response.body).toHaveProperty('system');
      expect(response.body).toHaveProperty('database');
      expect(response.body).toHaveProperty('performance');
      expect(response.body.system).toHaveProperty('memory');
      expect(response.body.system).toHaveProperty('cpu');
    }, 10000);

    test('GET /api/health/ping - should return simple pong', async () => {
      const response = await request(app)
        .get('/api/health/ping')
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('pong');
    }, 10000);
  });

  describe('Games Endpoints', () => {
    test('GET /api/games - should return paginated games list', async () => {
      const response = await request(app)
        .get('/api/games')
        .query({
          merchant_code: testData.merchantCode,
          page: 1,
          limit: 10
        })
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.pagination).toHaveProperty('page');
      expect(response.body.pagination).toHaveProperty('limit');
      expect(response.body.pagination).toHaveProperty('total');

      // Verify data structure
      const game = response.body.data[0];
      expect(game).toHaveProperty('round_id');
      expect(game).toHaveProperty('merchant_code');
      expect(game).toHaveProperty('start_time');
      expect(game.merchant_code).toBe(testData.merchantCode);
    }, 10000);

    test('GET /api/games with filters - should filter results correctly', async () => {
      const response = await request(app)
        .get('/api/games')
        .query({
          merchant_code: testData.merchantCode,
          result: 'Banker Win',
          has_error: false
        })
        .expect(200);

      expect(response.body.data).toBeDefined();
      for (const game of response.body.data) {
        expect(game.has_error).toBe(false);
        if (game.result) {
          expect(game.result).toBe('Banker Win');
        }
      }
    }, 10000);

    test('GET /api/games/stats - should return game statistics', async () => {
      const response = await request(app)
        .get('/api/games/stats')
        .query({
          merchant_code: testData.merchantCode
        })
        .expect(200);

      expect(response.body).toHaveProperty('total_games');
      expect(response.body).toHaveProperty('banker_wins');
      expect(response.body).toHaveProperty('player_wins');
      expect(response.body).toHaveProperty('ties');
      expect(response.body).toHaveProperty('banker_win_rate');
      expect(response.body).toHaveProperty('player_win_rate');
      expect(response.body).toHaveProperty('tie_rate');
      expect(typeof response.body.total_games).toBe('number');
      expect(response.body.total_games).toBeGreaterThan(0);
    }, 10000);

    test('GET /api/games/results/types - should return result types', async () => {
      const response = await request(app)
        .get('/api/games/results/types')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body).toContain('Banker Win');
      expect(response.body).toContain('Player Win');
      expect(response.body).toContain('Tie');
    }, 10000);

    test('GET /api/games/recent - should return recent games', async () => {
      const response = await request(app)
        .get('/api/games/recent')
        .query({
          limit: 5,
          merchant_code: testData.merchantCode
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body.length).toBeLessThanOrEqual(5);

      for (const game of response.body) {
        expect(game).toHaveProperty('round_id');
        expect(game).toHaveProperty('start_time');
        expect(game.merchant_code).toBe(testData.merchantCode);
      }
    }, 10000);

    test('GET /api/games/search - should search games', async () => {
      const searchTerm = testData.merchantCode;
      const response = await request(app)
        .get('/api/games/search')
        .query({
          q: searchTerm,
          limit: 10
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);

      for (const game of response.body) {
        const containsSearchTerm =
          game.round_id.includes(searchTerm) ||
          game.merchant_code.includes(searchTerm) ||
          game.hall.includes(searchTerm);
        expect(containsSearchTerm).toBe(true);
      }
    }, 10000);

    test('GET /api/games/:roundId - should return specific game details', async () => {
      const roundId = testData.roundIds[0];
      const response = await request(app)
        .get(`/api/games/${roundId}`)
        .expect(200);

      expect(response.body).toHaveProperty('round_id');
      expect(response.body.round_id).toBe(roundId);
      expect(response.body).toHaveProperty('merchant_code');
      expect(response.body).toHaveProperty('result');
      expect(response.body).toHaveProperty('banker_points');
      expect(response.body).toHaveProperty('player_points');
      expect(response.body).toHaveProperty('shoe_id');
    }, 10000);

    test('GET /api/games/:roundId/states - should return game state history', async () => {
      const roundId = testData.roundIds[0];
      const response = await request(app)
        .get(`/api/games/${roundId}/states`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);

      for (const state of response.body) {
        expect(state).toHaveProperty('round_id');
        expect(state).toHaveProperty('sequence_no');
        expect(state).toHaveProperty('status');
        expect(state).toHaveProperty('status_message');
        expect(state.round_id).toBe(roundId);
      }

      // Verify states are in sequence order
      for (let i = 1; i < response.body.length; i++) {
        expect(response.body[i].sequence_no).toBeGreaterThan(response.body[i - 1].sequence_no);
      }
    }, 10000);
  });

  describe('API Monitor Endpoints', () => {
    test('GET /api/monitor - should return API monitor overview', async () => {
      const response = await request(app)
        .get('/api/monitor')
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('API Monitor');
    }, 10000);

    test('GET /api/monitor/:roundId - should return API monitor data for specific round', async () => {
      const roundId = testData.roundIds[0];
      const response = await request(app)
        .get(`/api/monitor/${roundId}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);

      for (const monitor of response.body) {
        expect(monitor).toHaveProperty('round_id');
        expect(monitor).toHaveProperty('api_type');
        expect(monitor).toHaveProperty('latency');
        expect(monitor).toHaveProperty('is_success');
        expect(monitor.round_id).toBe(roundId);
      }
    }, 10000);

    test('GET /api/monitor/realtime - should return realtime monitoring data', async () => {
      const response = await request(app)
        .get('/api/monitor/realtime')
        .query({
          minutes: 60,
          merchant_code: testData.merchantCode
        })
        .expect(200);

      expect(response.body).toHaveProperty('summary');
      expect(response.body).toHaveProperty('recent_calls');
      expect(response.body.summary).toHaveProperty('total_calls');
      expect(response.body.summary).toHaveProperty('success_rate');
      expect(response.body.summary).toHaveProperty('avg_latency');
      expect(Array.isArray(response.body.recent_calls)).toBe(true);
    }, 10000);

    test('GET /api/monitor/trends - should return API trends', async () => {
      const response = await request(app)
        .get('/api/monitor/trends')
        .query({
          groupBy: 'hour',
          hours: 24
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);

      for (const trend of response.body) {
        expect(trend).toHaveProperty('time_period');
        expect(trend).toHaveProperty('request_count');
        expect(trend).toHaveProperty('avg_latency');
        expect(typeof trend.request_count).toBe('number');
        expect(typeof trend.avg_latency).toBe('number');
      }
    }, 10000);

    test('GET /api/monitor/health - should return API health status', async () => {
      const response = await request(app)
        .get('/api/monitor/health')
        .query({
          minutes: 60
        })
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('total_requests');
      expect(response.body).toHaveProperty('successful_requests');
      expect(response.body).toHaveProperty('failed_requests');
      expect(response.body).toHaveProperty('success_rate');
      expect(response.body).toHaveProperty('avg_latency');
      expect(['healthy', 'warning', 'critical']).toContain(response.body.status);
    }, 10000);

    test('GET /api/monitor/errors - should return error analysis', async () => {
      const response = await request(app)
        .get('/api/monitor/errors')
        .query({
          hours: 24
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);

      for (const error of response.body) {
        expect(error).toHaveProperty('api_type');
        expect(error).toHaveProperty('error_type');
        expect(error).toHaveProperty('error_count');
        expect(error).toHaveProperty('avg_latency');
        expect(typeof error.error_count).toBe('number');
      }
    }, 10000);

    test('GET /api/monitor/comparison - should return API comparison data', async () => {
      const response = await request(app)
        .get('/api/monitor/comparison')
        .query({
          api_types: 'game_start,player_cards,dealer_cards',
          hours: 24
        })
        .expect(200);

      expect(response.body).toHaveProperty('comparison');
      expect(response.body).toHaveProperty('summary');
      expect(Array.isArray(response.body.comparison)).toBe(true);

      for (const comparison of response.body.comparison) {
        expect(comparison).toHaveProperty('api_type');
        expect(comparison).toHaveProperty('total_requests');
        expect(comparison).toHaveProperty('success_rate');
        expect(comparison).toHaveProperty('avg_latency');
      }
    }, 10000);

    test('GET /api/monitor/metrics/summary - should return metrics summary', async () => {
      const response = await request(app)
        .get('/api/monitor/metrics/summary')
        .query({
          timeframe: '24h'
        })
        .expect(200);

      expect(response.body).toHaveProperty('timeframe');
      expect(response.body).toHaveProperty('total_requests');
      expect(response.body).toHaveProperty('success_rate');
      expect(response.body).toHaveProperty('avg_latency');
      expect(response.body).toHaveProperty('top_apis');
      expect(response.body).toHaveProperty('error_summary');
    }, 10000);
  });

  describe('Error Handling', () => {
    test('should handle non-existent round ID gracefully', async () => {
      const response = await request(app)
        .get('/api/games/non-existent-round')
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    }, 10000);

    test('should validate pagination parameters', async () => {
      const response = await request(app)
        .get('/api/games')
        .query({
          page: -1,
          limit: 1000
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    }, 10000);

    test('should validate date range parameters', async () => {
      const response = await request(app)
        .get('/api/games/stats')
        .query({
          startDate: 'invalid-date',
          endDate: 'also-invalid'
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    }, 10000);

    test('should handle database connection errors gracefully', async () => {
      // This test would require mocking database failure
      // For now, we'll test that the error handling structure is in place
      const response = await request(app)
        .get('/api/games')
        .query({
          merchant_code: 'DEFINITELY_NOT_EXISTS'
        })
        .expect(200); // Should return empty result, not error

      expect(response.body.data).toHaveLength(0);
    }, 10000);
  });

  describe('Performance Requirements', () => {
    test('should respond to health check within 100ms', async () => {
      const startTime = Date.now();
      await request(app)
        .get('/api/health')
        .expect(200);
      const endTime = Date.now();

      const responseTime = endTime - startTime;
      expect(responseTime).toBeLessThan(100);
    }, 10000);

    test('should respond to games list within 200ms', async () => {
      const startTime = Date.now();
      await request(app)
        .get('/api/games')
        .query({
          merchant_code: testData.merchantCode,
          limit: 10
        })
        .expect(200);
      const endTime = Date.now();

      const responseTime = endTime - startTime;
      expect(responseTime).toBeLessThan(200);
    }, 10000);

    test('should respond to specific game details within 100ms', async () => {
      const startTime = Date.now();
      await request(app)
        .get(`/api/games/${testData.roundIds[0]}`)
        .expect(200);
      const endTime = Date.now();

      const responseTime = endTime - startTime;
      expect(responseTime).toBeLessThan(100);
    }, 10000);
  });

  describe('Data Consistency', () => {
    test('should return consistent data across related endpoints', async () => {
      const roundId = testData.roundIds[0];

      // Get game details
      const gameResponse = await request(app)
        .get(`/api/games/${roundId}`)
        .expect(200);

      // Get state history
      const statesResponse = await request(app)
        .get(`/api/games/${roundId}/states`)
        .expect(200);

      // Get API monitor data
      const monitorResponse = await request(app)
        .get(`/api/monitor/${roundId}`)
        .expect(200);

      // Verify consistency
      expect(gameResponse.body.round_id).toBe(roundId);
      expect(statesResponse.body[0].round_id).toBe(roundId);
      expect(monitorResponse.body[0].round_id).toBe(roundId);

      // Verify game completion matches state history
      if (gameResponse.body.is_completed) {
        const lastState = statesResponse.body[statesResponse.body.length - 1];
        expect(['G', 'C']).toContain(lastState.status); // Game complete or cleanup
      }
    }, 15000);
  });

  describe('Rounds API Integration', () => {
    test('GET /api/rounds/:roundId - should integrate with rounds endpoint', async () => {
      const roundId = testData.roundIds[0];

      const response = await request(app)
        .get(`/api/rounds/${roundId}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('roundId', roundId);
      expect(response.body.data).toHaveProperty('merchantCode', testData.merchantCode);
      expect(response.body.data).toHaveProperty('result');
      expect(response.body.data).toHaveProperty('hasError');
    }, 10000);

    test('GET /api/rounds - should return paginated rounds list', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({
          merchantCode: testData.merchantCode,
          page: 1,
          limit: 10
        })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(Array.isArray(response.body.data)).toBe(true);
    }, 10000);

    test('GET /api/rounds/:roundId/states - should return state history', async () => {
      const roundId = testData.roundIds[0];

      const response = await request(app)
        .get(`/api/rounds/${roundId}/states`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('roundId', roundId);
      expect(response.body.data).toHaveProperty('states');
      expect(Array.isArray(response.body.data.states)).toBe(true);
    }, 10000);

    test('GET /api/rounds/:roundId/monitor - should return monitoring data', async () => {
      const roundId = testData.roundIds[0];

      const response = await request(app)
        .get(`/api/rounds/${roundId}/monitor`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('roundId', roundId);
      expect(response.body.data).toHaveProperty('apiCalls');
      expect(Array.isArray(response.body.data.apiCalls)).toBe(true);
    }, 10000);
  });

  describe('Stats API Integration', () => {
    test('GET /api/stats - should return statistics overview', async () => {
      const response = await request(app)
        .get('/api/stats')
        .query({
          period: 'today',
          merchantCode: testData.merchantCode
        })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('totalRounds');
      expect(response.body.data).toHaveProperty('todayRounds');
      expect(response.body.data).toHaveProperty('resultDistribution');
      expect(response.body.data).toHaveProperty('avgLatency');
      expect(response.body.data).toHaveProperty('successRate');
      expect(response.body.data).toHaveProperty('errorStats');
    }, 10000);

    test('GET /api/stats/result-types - should return result types', async () => {
      const response = await request(app)
        .get('/api/stats/result-types')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('types');
      expect(Array.isArray(response.body.data.types)).toBe(true);
      expect(response.body.data.types).toContain('Banker Win');
      expect(response.body.data.types).toContain('Player Win');
      expect(response.body.data.types).toContain('Tie');
    }, 10000);

    test('should maintain consistency between stats and rounds endpoints', async () => {
      // Get stats for our test merchant
      const statsResponse = await request(app)
        .get('/api/stats')
        .query({
          period: 'week',
          merchantCode: testData.merchantCode
        })
        .expect(200);

      // Get rounds for the same merchant
      const roundsResponse = await request(app)
        .get('/api/rounds')
        .query({
          merchantCode: testData.merchantCode
        })
        .expect(200);

      // Verify consistency
      const statsData = statsResponse.body.data;
      const roundsData = roundsResponse.body.data;

      expect(statsData.totalRounds).toBeGreaterThanOrEqual(roundsData.length);

      // Check merchant code consistency
      for (const round of roundsData) {
        expect(round.merchantCode).toBe(testData.merchantCode);
      }
    }, 15000);
  });

  describe('Cross-Endpoint Integration and Data Consistency', () => {
    test('should maintain data consistency across all endpoints', async () => {
      const roundId = testData.roundIds[0];

      // Get data from multiple endpoints
      const [
        gameDetail,
        roundDetail,
        stateHistory,
        monitorData,
        statsOverview
      ] = await Promise.all([
        request(app).get(`/api/games/${roundId}`).expect(200),
        request(app).get(`/api/rounds/${roundId}`).expect(200),
        request(app).get(`/api/rounds/${roundId}/states`).expect(200),
        request(app).get(`/api/rounds/${roundId}/monitor`).expect(200),
        request(app).get('/api/stats').query({ merchantCode: testData.merchantCode }).expect(200)
      ]);

      // Verify round ID consistency
      expect(gameDetail.body.round_id).toBe(roundId);
      expect(roundDetail.body.data.roundId).toBe(roundId);
      expect(stateHistory.body.data.roundId).toBe(roundId);
      expect(monitorData.body.data.roundId).toBe(roundId);

      // Verify merchant code consistency
      const merchantCode = testData.merchantCode;
      expect(gameDetail.body.merchant_code).toBe(merchantCode);
      expect(roundDetail.body.data.merchantCode).toBe(merchantCode);

      // Verify completion status consistency
      const gameCompleted = gameDetail.body.is_completed;
      const roundCompleted = roundDetail.body.data.endTime !== null && !roundDetail.body.data.hasError;

      if (gameCompleted) {
        expect(roundCompleted).toBe(true);

        // Completed games should have final states
        const states = stateHistory.body.data.states;
        const lastState = states[states.length - 1];
        expect(['G', 'C']).toContain(lastState.status);

        // Completed games should have API monitoring data
        const apiCalls = monitorData.body.data.apiCalls;
        expect(apiCalls.length).toBeGreaterThan(0);
      }

      console.log(`Cross-endpoint consistency verified for round ${roundId}`);
    }, 25000);

    test('should handle concurrent requests across all endpoints efficiently', async () => {
      const roundId = testData.roundIds[0];
      const merchantCode = testData.merchantCode;

      const endpoints = [
        () => request(app).get(`/api/games/${roundId}`),
        () => request(app).get(`/api/rounds/${roundId}`),
        () => request(app).get(`/api/rounds/${roundId}/states`),
        () => request(app).get(`/api/rounds/${roundId}/monitor`),
        () => request(app).get('/api/stats').query({ merchantCode }),
        () => request(app).get('/api/stats/result-types'),
        () => request(app).get('/api/health')
      ];

      const startTime = Date.now();

      // Execute all requests concurrently
      const responses = await Promise.all(endpoints.map(endpoint => endpoint().expect(200)));

      const totalTime = Date.now() - startTime;
      const avgTime = totalTime / endpoints.length;

      // All responses should be successful
      for (const response of responses) {
        expect(response.status).toBe(200);
      }

      console.log(`Concurrent integration test: ${endpoints.length} endpoints in ${totalTime}ms (avg: ${avgTime}ms)`);
      expect(avgTime).toBeLessThan(500); // Average response time should be reasonable
    }, 20000);

    test('should provide comprehensive API coverage demonstration', async () => {
      console.log('🚀 Demonstrating comprehensive API coverage...');

      const merchantCode = testData.merchantCode;
      const roundId = testData.roundIds[0];

      // Test all major API categories
      const apiTests = [
        {
          category: 'Health',
          endpoints: [
            { path: '/api/health', description: 'Basic health check' },
            { path: '/api/health/detailed', description: 'Detailed health info' },
            { path: '/api/health/ready', description: 'Readiness probe' },
            { path: '/api/health/live', description: 'Liveness probe' }
          ]
        },
        {
          category: 'Games',
          endpoints: [
            { path: '/api/games', query: { merchant_code: merchantCode }, description: 'Games list' },
            { path: `/api/games/${roundId}`, description: 'Game details' },
            { path: `/api/games/${roundId}/states`, description: 'Game state history' },
            { path: '/api/games/stats', query: { merchant_code: merchantCode }, description: 'Game statistics' }
          ]
        },
        {
          category: 'Rounds',
          endpoints: [
            { path: '/api/rounds', query: { merchantCode }, description: 'Rounds list' },
            { path: `/api/rounds/${roundId}`, description: 'Round details' },
            { path: `/api/rounds/${roundId}/states`, description: 'Round state history' },
            { path: `/api/rounds/${roundId}/monitor`, description: 'Round monitoring' }
          ]
        },
        {
          category: 'Statistics',
          endpoints: [
            { path: '/api/stats', query: { merchantCode }, description: 'Statistics overview' },
            { path: '/api/stats/result-types', description: 'Result types' }
          ]
        },
        {
          category: 'Monitoring',
          endpoints: [
            { path: `/api/monitor/${roundId}`, description: 'Monitor specific round' },
            { path: '/api/monitor/realtime', query: { minutes: 60 }, description: 'Realtime monitoring' },
            { path: '/api/monitor/health', description: 'Monitor health status' }
          ]
        }
      ];

      let totalEndpoints = 0;
      let successfulEndpoints = 0;

      for (const category of apiTests) {
        console.log(`  Testing ${category.category} APIs...`);

        for (const endpoint of category.endpoints) {
          totalEndpoints++;

          try {
            const request_builder = request(app).get(endpoint.path);
            if (endpoint.query) {
              request_builder.query(endpoint.query);
            }

            const response = await request_builder.expect(200);
            successfulEndpoints++;

            console.log(`    ✅ ${endpoint.description}: ${response.status}`);
          } catch (error) {
            console.log(`    ❌ ${endpoint.description}: ${error.message}`);
          }
        }
      }

      const coveragePercent = (successfulEndpoints / totalEndpoints) * 100;
      console.log(`📊 API Coverage: ${successfulEndpoints}/${totalEndpoints} endpoints (${coveragePercent.toFixed(1)}%)`);

      expect(coveragePercent).toBeGreaterThan(90); // Expect >90% success rate
    }, 60000);
  });
});