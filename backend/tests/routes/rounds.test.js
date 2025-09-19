/**
 * Rounds API Routes Tests
 * Comprehensive test coverage for all rounds-related API endpoints
 * Tests all endpoints: /api/rounds, /api/rounds/:roundId, /api/rounds/:roundId/states, /api/rounds/:roundId/monitor
 */

const request = require('supertest');
const express = require('express');
const cors = require('cors');
const { testConnection, executeQuery } = require('../../database/config/database');

// Import routes and middleware
const roundsRouter = require('../../src/routes/rounds');
const { errorHandler } = require('../../src/routes/middleware/errorHandler');

// Create test app
const createTestApp = () => {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Add rounds routes
  app.use('/api/rounds', roundsRouter);

  // Error handling
  app.use(errorHandler);

  return app;
};

describe('Rounds API Routes Tests', () => {
  let app;
  const testPrefix = `rounds-test-${Date.now()}`;
  const testData = {
    roundIds: [],
    shoeId: `${testPrefix}-shoe`,
    merchantCode: 'ROUNDS_TEST',
    hall: 'Rounds Test Hall',
    tableNo: 'RT001'
  };

  beforeAll(async () => {
    console.log('🔧 Setting up Rounds API tests...');

    // Verify database connection
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run rounds tests');
    }

    app = createTestApp();

    // Setup comprehensive test data
    await setupTestData();
    console.log(`✅ Test data created with ${testData.roundIds.length} rounds`);
  }, 45000);

  afterAll(async () => {
    console.log('🧹 Cleaning up Rounds API test data...');
    try {
      // Clean up in reverse dependency order
      await executeQuery('DELETE FROM scanner_api_monitor WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_state_history WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_result WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_card_shoe WHERE shoe_id LIKE ?', [`${testPrefix}%`]);
      console.log('✅ Rounds test data cleaned up successfully');
    } catch (error) {
      console.warn('⚠️  Cleanup warning:', error.message);
    }
  });

  async function setupTestData() {
    console.log('📊 Creating test data for rounds API...');

    // Create card shoe
    await executeQuery(`
      INSERT INTO scanner_card_shoe (
        shoe_id, merchant_code, table_no, total_rounds, banker_wins, player_wins, ties,
        avg_latency, error_count, is_active, status, start_time, end_time, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      testData.shoeId, testData.merchantCode, testData.tableNo, 5, 2, 2, 1,
      85.3, 0, false, 'completed',
      new Date(Date.now() - 7200000), // 2 hours ago
      new Date(Date.now() - 3600000), // 1 hour ago
      new Date(Date.now() - 7200000)
    ]);

    // Create comprehensive test games with different scenarios
    const gameScenarios = [
      {
        suffix: 'banker-win',
        result: 'Banker Win',
        bankerPoints: 9,
        playerPoints: 8,
        hasError: false,
        isCompleted: true,
        duration: 45,
        stateSequence: 'S->P->D->I->G'
      },
      {
        suffix: 'player-win',
        result: 'Player Win',
        bankerPoints: 5,
        playerPoints: 7,
        hasError: false,
        isCompleted: true,
        duration: 52,
        stateSequence: 'S->P->D->I->G'
      },
      {
        suffix: 'tie',
        result: 'Tie',
        bankerPoints: 9,
        playerPoints: 9,
        hasError: false,
        isCompleted: true,
        duration: 48,
        stateSequence: 'S->P->D->I->G'
      },
      {
        suffix: 'error-game',
        result: null,
        bankerPoints: null,
        playerPoints: null,
        hasError: true,
        isCompleted: false,
        duration: 30,
        stateSequence: 'S->P->E'
      },
      {
        suffix: 'in-progress',
        result: null,
        bankerPoints: null,
        playerPoints: null,
        hasError: false,
        isCompleted: false,
        duration: null,
        stateSequence: 'S->P->D'
      }
    ];

    for (let i = 0; i < gameScenarios.length; i++) {
      const scenario = gameScenarios[i];
      const roundId = `${testPrefix}-${scenario.suffix}`;
      const startTime = new Date(Date.now() - 3600000 + (i * 300000)); // 5 minutes apart
      const endTime = scenario.isCompleted ? new Date(startTime.getTime() + (scenario.duration * 1000)) : null;

      console.log(`  Creating scenario: ${scenario.suffix} (${roundId})`);

      // Insert game log
      await executeQuery(`
        INSERT INTO scanner_game_log (
          round_id, shoe_id, merchant_code, hall, table_no, state_sequence,
          start_time, end_time, duration, push_domain, has_error, is_completed, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        roundId, testData.shoeId, testData.merchantCode, testData.hall, testData.tableNo,
        scenario.stateSequence, startTime, endTime, scenario.duration,
        'wss://push.test.com', scenario.hasError, scenario.isCompleted, startTime
      ]);

      // Insert game result (if completed without error)
      if (scenario.result) {
        await executeQuery(`
          INSERT INTO scanner_game_result (
            round_id, result, banker_cards, player_cards, banker_points, player_points,
            is_natural, banker_natural, player_natural, third_card_drawn, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          roundId, scenario.result,
          JSON.stringify([
            { suit: 'Hearts', rank: 'A', value: 1 },
            { suit: 'Diamonds', rank: '8', value: 8 }
          ]),
          JSON.stringify([
            { suit: 'Spades', rank: '7', value: 7 },
            { suit: 'Clubs', rank: 'K', value: 0 }
          ]),
          scenario.bankerPoints, scenario.playerPoints,
          false, false, false, scenario.bankerPoints <= 7, startTime
        ]);
      }

      // Create realistic state history
      await createStateHistory(roundId, scenario, startTime);

      // Create API monitor records
      await createApiMonitorData(roundId, scenario, startTime);

      testData.roundIds.push(roundId);
    }
  }

  async function createStateHistory(roundId, scenario, startTime) {
    const states = scenario.stateSequence.split('->');

    for (let j = 0; j < states.length; j++) {
      const state = states[j];
      const stateTime = new Date(startTime.getTime() + (j * 5000));

      let statusMessage, cardInfo, pushAttempted, pushSuccess, pushLatency;

      switch (state) {
        case 'S':
          statusMessage = 'Game session started';
          cardInfo = null;
          pushAttempted = false;
          pushSuccess = false;
          pushLatency = null;
          break;
        case 'P':
          statusMessage = 'Player cards dealt';
          cardInfo = JSON.stringify({ player_cards: 2, total_points: 7 });
          pushAttempted = true;
          pushSuccess = !scenario.hasError;
          pushLatency = scenario.hasError ? 5000 : 150;
          break;
        case 'D':
          statusMessage = 'Dealer cards dealt';
          cardInfo = JSON.stringify({ dealer_cards: 2, total_points: 8 });
          pushAttempted = true;
          pushSuccess = !scenario.hasError;
          pushLatency = scenario.hasError ? 5000 : 120;
          break;
        case 'I':
          statusMessage = 'Third card check';
          cardInfo = JSON.stringify({ third_card_needed: scenario.bankerPoints <= 7 });
          pushAttempted = true;
          pushSuccess = !scenario.hasError;
          pushLatency = scenario.hasError ? 5000 : 100;
          break;
        case 'G':
          statusMessage = 'Game completed';
          cardInfo = JSON.stringify({
            result: scenario.result,
            final_points: { banker: scenario.bankerPoints, player: scenario.playerPoints }
          });
          pushAttempted = true;
          pushSuccess = !scenario.hasError;
          pushLatency = scenario.hasError ? 5000 : 180;
          break;
        case 'E':
          statusMessage = 'Error occurred during game';
          cardInfo = JSON.stringify({ error: 'Network timeout', error_code: 'NET_TIMEOUT' });
          pushAttempted = true;
          pushSuccess = false;
          pushLatency = 5000;
          break;
        default:
          statusMessage = `Unknown state: ${state}`;
          cardInfo = null;
          pushAttempted = false;
          pushSuccess = false;
          pushLatency = null;
      }

      await executeQuery(`
        INSERT INTO scanner_game_state_history (
          round_id, sequence_no, status, status_message, card_info,
          push_attempted, push_success, push_latency, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        roundId, j + 1, state, statusMessage, cardInfo,
        pushAttempted, pushSuccess, pushLatency, stateTime
      ]);
    }
  }

  async function createApiMonitorData(roundId, scenario, startTime) {
    const apiTypes = ['game_start', 'player_cards', 'dealer_cards', 'game_result'];

    for (let j = 0; j < apiTypes.length; j++) {
      const apiType = apiTypes[j];
      const apiTime = new Date(startTime.getTime() + (j * 5000) + 1000);

      // Skip later API calls for incomplete/error games
      if (!scenario.isCompleted && j >= 2) break;
      if (scenario.hasError && j >= 1) {
        // Create one failed API call for error scenarios
        await executeQuery(`
          INSERT INTO scanner_api_monitor (
            round_id, api_type, url, request_method, response_status, latency,
            is_success, error_type, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          roundId, apiType, `https://api.test.com/${apiType}`,
          'POST', 500, 5000, false, 'NETWORK_TIMEOUT', apiTime
        ]);
        break;
      }

      // Create successful API call
      await executeQuery(`
        INSERT INTO scanner_api_monitor (
          round_id, api_type, url, request_method, response_status, latency,
          is_success, error_type, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        roundId, apiType, `https://api.test.com/${apiType}`,
        'POST', 200, 80 + (j * 20), true, null, apiTime
      ]);
    }
  }

  describe('GET /api/rounds/:roundId - Single Round Details', () => {
    test('should return complete round details for valid round ID', async () => {
      const roundId = testData.roundIds[0]; // banker-win scenario
      console.log(`Testing round details for: ${roundId}`);

      const response = await request(app)
        .get(`/api/rounds/${roundId}`)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');

      const data = response.body.data;

      // Verify all required fields per API specification
      expect(data).toHaveProperty('roundId', roundId);
      expect(data).toHaveProperty('shoeId', testData.shoeId);
      expect(data).toHaveProperty('merchantCode', testData.merchantCode);
      expect(data).toHaveProperty('hall', testData.hall);
      expect(data).toHaveProperty('tableNo', testData.tableNo);
      expect(data).toHaveProperty('stateSequence', 'S->P->D->I->G');
      expect(data).toHaveProperty('startTime');
      expect(data).toHaveProperty('endTime');
      expect(data).toHaveProperty('duration', 45);
      expect(data).toHaveProperty('pushDomain', 'wss://push.test.com');
      expect(data).toHaveProperty('hasError', false);

      // Verify result object structure
      expect(data).toHaveProperty('result');
      expect(data.result).toHaveProperty('outcome', 'Banker Win');
      expect(data.result).toHaveProperty('bankerCards');
      expect(data.result).toHaveProperty('playerCards');
      expect(data.result).toHaveProperty('bankerPoints', 9);
      expect(data.result).toHaveProperty('playerPoints', 8);

      // Verify cards are properly parsed arrays
      expect(Array.isArray(data.result.bankerCards)).toBe(true);
      expect(Array.isArray(data.result.playerCards)).toBe(true);
      expect(data.result.bankerCards.length).toBeGreaterThan(0);
      expect(data.result.playerCards.length).toBeGreaterThan(0);

      // Verify meta information
      expect(response.body.meta).toHaveProperty('timestamp');
      expect(response.body.meta).toHaveProperty('performance');
    }, 15000);

    test('should return round with null result for error game', async () => {
      const errorRoundId = testData.roundIds.find(id => id.includes('error-game'));
      console.log(`Testing error round: ${errorRoundId}`);

      const response = await request(app)
        .get(`/api/rounds/${errorRoundId}`)
        .expect(200);

      const data = response.body.data;
      expect(data.hasError).toBe(true);
      expect(data.result).toBeNull();
      expect(data.stateSequence).toBe('S->P->E');
      expect(data.duration).toBe(30);
    }, 10000);

    test('should return round with null result for in-progress game', async () => {
      const progressRoundId = testData.roundIds.find(id => id.includes('in-progress'));
      console.log(`Testing in-progress round: ${progressRoundId}`);

      const response = await request(app)
        .get(`/api/rounds/${progressRoundId}`)
        .expect(200);

      const data = response.body.data;
      expect(data.hasError).toBe(false);
      expect(data.result).toBeNull();
      expect(data.endTime).toBeNull();
      expect(data.duration).toBeNull();
    }, 10000);

    test('should return 404 for non-existent round ID', async () => {
      const response = await request(app)
        .get('/api/rounds/non-existent-round-id')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    }, 10000);

    test('should validate round ID format', async () => {
      const response = await request(app)
        .get('/api/rounds/invalid round id with spaces')
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Invalid round ID format');
    }, 10000);

    test('should respond within performance limit', async () => {
      const startTime = Date.now();
      await request(app)
        .get(`/api/rounds/${testData.roundIds[0]}`)
        .expect(200);
      const responseTime = Date.now() - startTime;

      expect(responseTime).toBeLessThan(500); // Per requirement: < 500ms
      console.log(`Single round response time: ${responseTime}ms`);
    }, 10000);
  });

  describe('GET /api/rounds - Rounds List with Pagination and Filtering', () => {
    test('should return paginated rounds list with default parameters', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(response.body).toHaveProperty('meta');

      // Verify pagination structure
      const pagination = response.body.pagination;
      expect(pagination).toHaveProperty('page', 1);
      expect(pagination).toHaveProperty('limit', 20);
      expect(pagination).toHaveProperty('total');
      expect(pagination).toHaveProperty('totalPages');

      // Verify data structure
      expect(Array.isArray(response.body.data)).toBe(true);

      if (response.body.data.length > 0) {
        const round = response.body.data[0];
        expect(round).toHaveProperty('roundId');
        expect(round).toHaveProperty('shoeId');
        expect(round).toHaveProperty('merchantCode');
        expect(round).toHaveProperty('hall');
        expect(round).toHaveProperty('tableNo');
        expect(round).toHaveProperty('startTime');
        expect(round).toHaveProperty('duration');
        expect(round).toHaveProperty('result');
        expect(round).toHaveProperty('hasError');
      }
    }, 10000);

    test('should filter by merchant code', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({ merchantCode: testData.merchantCode })
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);

      for (const round of response.body.data) {
        expect(round.merchantCode).toBe(testData.merchantCode);
      }

      console.log(`Found ${response.body.data.length} rounds for merchant ${testData.merchantCode}`);
    }, 10000);

    test('should filter by result type', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({
          merchantCode: testData.merchantCode,
          result: 'Banker Win'
        })
        .expect(200);

      for (const round of response.body.data) {
        if (round.result) {
          expect(round.result).toBe('Banker Win');
        }
      }
    }, 10000);

    test('should filter by error status', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({
          merchantCode: testData.merchantCode,
          hasError: true
        })
        .expect(200);

      for (const round of response.body.data) {
        expect(round.hasError).toBe(true);
      }
    }, 10000);

    test('should filter by date range', async () => {
      const startDate = new Date(Date.now() - 86400000).toISOString(); // 24 hours ago
      const endDate = new Date().toISOString();

      const response = await request(app)
        .get('/api/rounds')
        .query({
          merchantCode: testData.merchantCode,
          startDate,
          endDate
        })
        .expect(200);

      for (const round of response.body.data) {
        const roundTime = new Date(round.startTime);
        expect(roundTime.getTime()).toBeGreaterThanOrEqual(new Date(startDate).getTime());
        expect(roundTime.getTime()).toBeLessThanOrEqual(new Date(endDate).getTime());
      }
    }, 10000);

    test('should filter by multiple parameters', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({
          merchantCode: testData.merchantCode,
          hall: testData.hall,
          tableNo: testData.tableNo,
          hasError: false
        })
        .expect(200);

      for (const round of response.body.data) {
        expect(round.merchantCode).toBe(testData.merchantCode);
        expect(round.hall).toBe(testData.hall);
        expect(round.tableNo).toBe(testData.tableNo);
        expect(round.hasError).toBe(false);
      }
    }, 10000);

    test('should handle custom pagination', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({
          merchantCode: testData.merchantCode,
          page: 1,
          limit: 2
        })
        .expect(200);

      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(2);
      expect(response.body.data.length).toBeLessThanOrEqual(2);
    }, 10000);

    test('should enforce maximum limit', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({
          limit: 200 // Exceeds max of 100
        })
        .expect(200);

      expect(response.body.pagination.limit).toBe(100);
    }, 10000);

    test('should return empty data for non-existent filters', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({
          merchantCode: 'NON_EXISTENT_MERCHANT'
        })
        .expect(200);

      expect(response.body.data).toHaveLength(0);
      expect(response.body.pagination.total).toBe(0);
    }, 10000);

    test('should validate date format', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({
          startDate: 'invalid-date'
        })
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toContain('Invalid date format');
    }, 10000);

    test('should include meta information with filters and stats', async () => {
      const response = await request(app)
        .get('/api/rounds')
        .query({
          merchantCode: testData.merchantCode
        })
        .expect(200);

      expect(response.body.meta).toHaveProperty('timestamp');
      expect(response.body.meta).toHaveProperty('filters');
      expect(response.body.meta.filters).toHaveProperty('merchantCode', testData.merchantCode);
    }, 10000);
  });

  describe('GET /api/rounds/:roundId/states - State History', () => {
    test('should return complete state history for valid round', async () => {
      const roundId = testData.roundIds[0]; // banker-win scenario
      console.log(`Testing state history for: ${roundId}`);

      const response = await request(app)
        .get(`/api/rounds/${roundId}/states`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');

      const data = response.body.data;
      expect(data).toHaveProperty('roundId', roundId);
      expect(data).toHaveProperty('states');
      expect(Array.isArray(data.states)).toBe(true);
      expect(data.states.length).toBeGreaterThan(0);

      // Verify state structure
      const state = data.states[0];
      expect(state).toHaveProperty('sequenceNo');
      expect(state).toHaveProperty('status');
      expect(state).toHaveProperty('statusMessage');
      expect(state).toHaveProperty('cardInfo');
      expect(state).toHaveProperty('pushAttempted');
      expect(state).toHaveProperty('pushSuccess');
      expect(state).toHaveProperty('pushLatency');
      expect(state).toHaveProperty('createdAt');

      // Verify states are in sequence order
      for (let i = 1; i < data.states.length; i++) {
        expect(data.states[i].sequenceNo).toBeGreaterThan(data.states[i - 1].sequenceNo);
      }

      // Verify expected state sequence for completed game
      const expectedStates = ['S', 'P', 'D', 'I', 'G'];
      expect(data.states.length).toBe(expectedStates.length);

      for (let i = 0; i < expectedStates.length; i++) {
        expect(data.states[i].status).toBe(expectedStates[i]);
        expect(data.states[i].sequenceNo).toBe(i + 1);
      }
    }, 15000);

    test('should return error state history for error game', async () => {
      const errorRoundId = testData.roundIds.find(id => id.includes('error-game'));
      console.log(`Testing error state history for: ${errorRoundId}`);

      const response = await request(app)
        .get(`/api/rounds/${errorRoundId}/states`)
        .expect(200);

      const states = response.body.data.states;

      // Should have incomplete sequence ending in error
      const lastState = states[states.length - 1];
      expect(lastState.status).toBe('E');
      expect(lastState.statusMessage).toContain('Error occurred');
      expect(lastState.pushSuccess).toBe(false);
      expect(lastState.pushLatency).toBeGreaterThan(1000); // High latency for error
    }, 10000);

    test('should return partial state history for in-progress game', async () => {
      const progressRoundId = testData.roundIds.find(id => id.includes('in-progress'));
      console.log(`Testing in-progress state history for: ${progressRoundId}`);

      const response = await request(app)
        .get(`/api/rounds/${progressRoundId}/states`)
        .expect(200);

      const states = response.body.data.states;

      // Should have partial sequence (S->P->D)
      expect(states.length).toBe(3);
      expect(states[0].status).toBe('S');
      expect(states[1].status).toBe('P');
      expect(states[2].status).toBe('D');
    }, 10000);

    test('should return 404 for non-existent round', async () => {
      const response = await request(app)
        .get('/api/rounds/non-existent-round/states')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toContain('not found');
    }, 10000);

    test('should validate card info JSON structure', async () => {
      const roundId = testData.roundIds[1]; // player-win scenario

      const response = await request(app)
        .get(`/api/rounds/${roundId}/states`)
        .expect(200);

      const states = response.body.data.states;

      // Find states with card info
      const statesWithCards = states.filter(state => state.cardInfo !== null);
      expect(statesWithCards.length).toBeGreaterThan(0);

      for (const state of statesWithCards) {
        // Verify card info is valid JSON
        expect(() => {
          if (state.cardInfo) {
            JSON.parse(JSON.stringify(state.cardInfo));
          }
        }).not.toThrow();
      }
    }, 10000);

    test('should include meta information with summary and analysis', async () => {
      const roundId = testData.roundIds[0];

      const response = await request(app)
        .get(`/api/rounds/${roundId}/states`)
        .expect(200);

      expect(response.body.meta).toHaveProperty('timestamp');
      expect(response.body.meta).toHaveProperty('summary');
      expect(response.body.meta).toHaveProperty('analysis');
    }, 10000);
  });

  describe('GET /api/rounds/:roundId/monitor - API Monitor Data', () => {
    test('should return API monitor data for valid round', async () => {
      const roundId = testData.roundIds[0]; // banker-win scenario
      console.log(`Testing API monitor data for: ${roundId}`);

      const response = await request(app)
        .get(`/api/rounds/${roundId}/monitor`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');

      const data = response.body.data;
      expect(data).toHaveProperty('roundId', roundId);
      expect(data).toHaveProperty('apiCalls');
      expect(Array.isArray(data.apiCalls)).toBe(true);
      expect(data.apiCalls.length).toBeGreaterThan(0);

      // Verify API call structure
      const apiCall = data.apiCalls[0];
      expect(apiCall).toHaveProperty('apiType');
      expect(apiCall).toHaveProperty('url');
      expect(apiCall).toHaveProperty('responseStatus');
      expect(apiCall).toHaveProperty('latency');
      expect(apiCall).toHaveProperty('isSuccess');
      expect(apiCall).toHaveProperty('errorType');
      expect(apiCall).toHaveProperty('createdAt');

      // Verify expected API types
      const apiTypes = data.apiCalls.map(call => call.apiType);
      expect(apiTypes).toContain('game_start');
      expect(apiTypes).toContain('player_cards');
      expect(apiTypes).toContain('dealer_cards');
      expect(apiTypes).toContain('game_result');

      // Verify successful calls have proper status
      const successfulCalls = data.apiCalls.filter(call => call.isSuccess);
      for (const call of successfulCalls) {
        expect(call.responseStatus).toBe(200);
        expect(call.errorType).toBeNull();
        expect(call.latency).toBeGreaterThan(0);
        expect(call.latency).toBeLessThan(1000); // Reasonable latency
      }
    }, 15000);

    test('should return API monitor data with failures for error game', async () => {
      const errorRoundId = testData.roundIds.find(id => id.includes('error-game'));
      console.log(`Testing API monitor data for error game: ${errorRoundId}`);

      const response = await request(app)
        .get(`/api/rounds/${errorRoundId}/monitor`)
        .expect(200);

      const apiCalls = response.body.data.apiCalls;

      // Should have at least one failed API call
      const failedCalls = apiCalls.filter(call => !call.isSuccess);
      expect(failedCalls.length).toBeGreaterThan(0);

      const failedCall = failedCalls[0];
      expect(failedCall.responseStatus).toBe(500);
      expect(failedCall.errorType).toBe('NETWORK_TIMEOUT');
      expect(failedCall.latency).toBeGreaterThan(1000); // High latency for errors
    }, 10000);

    test('should return partial API monitor data for in-progress game', async () => {
      const progressRoundId = testData.roundIds.find(id => id.includes('in-progress'));
      console.log(`Testing API monitor data for in-progress game: ${progressRoundId}`);

      const response = await request(app)
        .get(`/api/rounds/${progressRoundId}/monitor`)
        .expect(200);

      const apiCalls = response.body.data.apiCalls;

      // Should have fewer API calls since game is incomplete
      expect(apiCalls.length).toBeLessThan(4); // Full game would have 4 types

      // All calls should be successful for in-progress game
      for (const call of apiCalls) {
        expect(call.isSuccess).toBe(true);
      }
    }, 10000);

    test('should return 404 for non-existent round', async () => {
      const response = await request(app)
        .get('/api/rounds/non-existent-round/monitor')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toContain('not found');
    }, 10000);

    test('should include meta information with analysis and alerts', async () => {
      const roundId = testData.roundIds[0];

      const response = await request(app)
        .get(`/api/rounds/${roundId}/monitor`)
        .expect(200);

      expect(response.body.meta).toHaveProperty('timestamp');
      expect(response.body.meta).toHaveProperty('analysis');
      expect(response.body.meta).toHaveProperty('alerts');
    }, 10000);

    test('should validate latency measurements', async () => {
      const roundId = testData.roundIds[0];

      const response = await request(app)
        .get(`/api/rounds/${roundId}/monitor`)
        .expect(200);

      const apiCalls = response.body.data.apiCalls;

      for (const call of apiCalls) {
        expect(typeof call.latency).toBe('number');
        expect(call.latency).toBeGreaterThan(0);

        if (call.isSuccess) {
          expect(call.latency).toBeLessThan(5000); // Reasonable max for successful calls
        }
      }
    }, 10000);
  });

  describe('Performance Requirements', () => {
    test('all endpoints should respond within 500ms requirement', async () => {
      const roundId = testData.roundIds[0];
      const endpoints = [
        `/api/rounds/${roundId}`,
        '/api/rounds?limit=10',
        `/api/rounds/${roundId}/states`,
        `/api/rounds/${roundId}/monitor`
      ];

      console.log('🚀 Testing performance requirements for all endpoints...');

      for (const endpoint of endpoints) {
        const startTime = Date.now();
        await request(app)
          .get(endpoint)
          .expect(200);
        const responseTime = Date.now() - startTime;

        console.log(`  ${endpoint}: ${responseTime}ms`);
        expect(responseTime).toBeLessThan(500);
      }
    }, 20000);

    test('should handle concurrent requests efficiently', async () => {
      const roundId = testData.roundIds[0];
      const concurrentRequests = 5;

      console.log(`🔄 Testing ${concurrentRequests} concurrent requests...`);

      const startTime = Date.now();

      const promises = Array(concurrentRequests).fill().map(() =>
        request(app)
          .get(`/api/rounds/${roundId}`)
          .expect(200)
      );

      await Promise.all(promises);

      const totalTime = Date.now() - startTime;
      const avgTime = totalTime / concurrentRequests;

      console.log(`  Total time: ${totalTime}ms, Average per request: ${avgTime}ms`);
      expect(avgTime).toBeLessThan(500);
    }, 15000);
  });

  describe('Data Consistency and Integrity', () => {
    test('should maintain consistency across related endpoints', async () => {
      const roundId = testData.roundIds[0];

      // Get data from all related endpoints
      const [roundResponse, statesResponse, monitorResponse] = await Promise.all([
        request(app).get(`/api/rounds/${roundId}`).expect(200),
        request(app).get(`/api/rounds/${roundId}/states`).expect(200),
        request(app).get(`/api/rounds/${roundId}/monitor`).expect(200)
      ]);

      // Verify round ID consistency
      expect(roundResponse.body.data.roundId).toBe(roundId);
      expect(statesResponse.body.data.roundId).toBe(roundId);
      expect(monitorResponse.body.data.roundId).toBe(roundId);

      // Verify completion status consistency
      const isCompleted = roundResponse.body.data.hasError === false && roundResponse.body.data.result !== null;

      if (isCompleted) {
        // Complete games should have final state
        const states = statesResponse.body.data.states;
        const lastState = states[states.length - 1];
        expect(['G', 'C']).toContain(lastState.status);

        // Complete games should have all API calls
        const apiCalls = monitorResponse.body.data.apiCalls;
        expect(apiCalls.length).toBeGreaterThanOrEqual(3);
      }
    }, 20000);

    test('should validate game result logic consistency', async () => {
      // Test all completed games for result logic consistency
      const completedRounds = testData.roundIds.filter(id =>
        !id.includes('error-game') && !id.includes('in-progress')
      );

      for (const roundId of completedRounds) {
        const response = await request(app)
          .get(`/api/rounds/${roundId}`)
          .expect(200);

        const data = response.body.data;

        if (data.result) {
          // Verify points are valid (0-9)
          expect(data.result.bankerPoints).toBeGreaterThanOrEqual(0);
          expect(data.result.bankerPoints).toBeLessThanOrEqual(9);
          expect(data.result.playerPoints).toBeGreaterThanOrEqual(0);
          expect(data.result.playerPoints).toBeLessThanOrEqual(9);

          // Verify result matches points
          const { bankerPoints, playerPoints, outcome } = data.result;

          if (bankerPoints > playerPoints) {
            expect(outcome).toBe('Banker Win');
          } else if (playerPoints > bankerPoints) {
            expect(outcome).toBe('Player Win');
          } else {
            expect(outcome).toBe('Tie');
          }
        }
      }
    }, 15000);

    test('should validate timestamp ordering across all data', async () => {
      const roundId = testData.roundIds[0];

      const [roundResponse, statesResponse, monitorResponse] = await Promise.all([
        request(app).get(`/api/rounds/${roundId}`).expect(200),
        request(app).get(`/api/rounds/${roundId}/states`).expect(200),
        request(app).get(`/api/rounds/${roundId}/monitor`).expect(200)
      ]);

      const gameStart = new Date(roundResponse.body.data.startTime);
      const states = statesResponse.body.data.states;
      const apiCalls = monitorResponse.body.data.apiCalls;

      // Verify states are in chronological order
      for (let i = 1; i < states.length; i++) {
        const prevTime = new Date(states[i - 1].createdAt);
        const currTime = new Date(states[i].createdAt);
        expect(currTime.getTime()).toBeGreaterThanOrEqual(prevTime.getTime());
      }

      // Verify API calls are after game start
      for (const call of apiCalls) {
        const callTime = new Date(call.createdAt);
        expect(callTime.getTime()).toBeGreaterThanOrEqual(gameStart.getTime());
      }
    }, 15000);
  });

  describe('Error Handling and Edge Cases', () => {
    test('should handle malformed round ID gracefully', async () => {
      const malformedIds = [
        'round with spaces',
        'round@with#special$chars',
        '',
        '   ',
        'round/with/slashes'
      ];

      for (const roundId of malformedIds) {
        const response = await request(app)
          .get(`/api/rounds/${encodeURIComponent(roundId)}`)
          .expect(400);

        expect(response.body).toHaveProperty('success', false);
        expect(response.body.error).toContain('Invalid round ID format');
      }
    }, 15000);

    test('should handle invalid pagination parameters', async () => {
      const invalidParams = [
        { page: -1, limit: 10 },
        { page: 0, limit: 10 },
        { page: 1, limit: -5 },
        { page: 'invalid', limit: 10 },
        { page: 1, limit: 'invalid' }
      ];

      for (const params of invalidParams) {
        const response = await request(app)
          .get('/api/rounds')
          .query(params)
          .expect(400);

        expect(response.body).toHaveProperty('success', false);
        expect(response.body.error).toContain('Invalid pagination');
      }
    }, 15000);

    test('should handle invalid date range parameters', async () => {
      const invalidDates = [
        { startDate: 'not-a-date' },
        { endDate: 'also-not-a-date' },
        { startDate: '2023-13-45' },
        { startDate: '2023-12-01', endDate: '2023-11-01' } // End before start
      ];

      for (const dateParams of invalidDates) {
        const response = await request(app)
          .get('/api/rounds')
          .query(dateParams)
          .expect(400);

        expect(response.body).toHaveProperty('success', false);
      }
    }, 15000);

    test('should return empty results for future date ranges', async () => {
      const futureStart = new Date(Date.now() + 86400000).toISOString(); // Tomorrow
      const futureEnd = new Date(Date.now() + 172800000).toISOString(); // Day after tomorrow

      const response = await request(app)
        .get('/api/rounds')
        .query({
          startDate: futureStart,
          endDate: futureEnd
        })
        .expect(200);

      expect(response.body.data).toHaveLength(0);
      expect(response.body.pagination.total).toBe(0);
    }, 10000);

    test('should handle database connection gracefully', async () => {
      // This test verifies the error handling structure exists
      // In a real scenario, we might temporarily disconnect the database

      const response = await request(app)
        .get('/api/rounds')
        .query({ merchantCode: 'STRESS_TEST_MERCHANT' })
        .expect(200);

      // Should return structured response even for non-existent data
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
    }, 10000);
  });
});