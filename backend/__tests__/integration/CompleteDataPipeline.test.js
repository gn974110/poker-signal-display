/**
 * Complete Data Pipeline Integration Tests
 * Tests the full data flow across all 5 database tables:
 * - scanner_game_log (main game data)
 * - scanner_game_result (game outcomes)
 * - scanner_game_state_history (state transitions)
 * - scanner_api_monitor (API interactions)
 * - scanner_card_shoe (shoe statistics)
 */

const { testConnection, executeQuery } = require('../../database/config/database');
const ScannerGameLogDAO = require('../../src/dao/ScannerGameLogDAO');
const ScannerGameResultDAO = require('../../src/dao/ScannerGameResultDAO');
const ScannerGameStateHistoryDAO = require('../../src/dao/ScannerGameStateHistoryDAO');
const ScannerApiMonitorDAO = require('../../src/dao/ScannerApiMonitorDAO');
const ScannerCardShoeDAO = require('../../src/dao/ScannerCardShoeDAO');

describe('Complete Data Pipeline Integration Tests', () => {
  let gameLogDAO, gameResultDAO, stateHistoryDAO, apiMonitorDAO, cardShoeDAO;
  const testPrefix = `pipeline-test-${Date.now()}`;
  const testData = {
    shoeId: `${testPrefix}-shoe-001`,
    roundIds: [],
    merchantCode: 'PIPELINE_TEST',
    tableNo: 'PT001',
    hall: 'Pipeline Integration Hall'
  };

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }

    // Initialize all DAOs
    gameLogDAO = new ScannerGameLogDAO();
    gameResultDAO = new ScannerGameResultDAO();
    stateHistoryDAO = new ScannerGameStateHistoryDAO();
    apiMonitorDAO = new ScannerApiMonitorDAO();
    cardShoeDAO = new ScannerCardShoeDAO();
  });

  afterAll(async () => {
    // Clean up all test data in reverse dependency order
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

  describe('Complete Game Flow - Single Round', () => {
    test('should process a complete game round through all tables', async () => {
      const roundId = `${testPrefix}-complete-round-1`;
      const startTime = new Date(Date.now() - 300000); // 5 minutes ago

      // Step 1: Initialize Card Shoe
      console.log('Step 1: Creating card shoe...');
      const shoe = await cardShoeDAO.create({
        shoe_id: testData.shoeId,
        merchant_code: testData.merchantCode,
        table_no: testData.tableNo,
        total_rounds: 0,
        banker_wins: 0,
        player_wins: 0,
        ties: 0,
        avg_latency: 0,
        error_count: 0,
        is_active: true,
        status: 'active',
        start_time: startTime
      });
      expect(shoe).toBeDefined();
      expect(shoe.shoe_id).toBe(testData.shoeId);

      // Step 2: Create Game Log Entry
      console.log('Step 2: Creating game log entry...');
      const gameLog = await gameLogDAO.create({
        round_id: roundId,
        shoe_id: testData.shoeId,
        merchant_code: testData.merchantCode,
        hall: testData.hall,
        table_no: testData.tableNo,
        state_sequence: '',
        start_time: startTime,
        has_error: false,
        is_completed: false
      });
      expect(gameLog).toBeDefined();
      expect(gameLog.round_id).toBe(roundId);
      testData.roundIds.push(roundId);

      // Step 3: Track State History - Game Start
      console.log('Step 3: Recording game start state...');
      const startState = await stateHistoryDAO.createState({
        round_id: roundId,
        sequence_no: 1,
        status: 'S',
        status_message: 'Game Started',
        push_attempted: false,
        push_success: false,
        created_at: new Date(startTime.getTime() + 1000)
      });
      expect(startState).toBeDefined();
      expect(startState.status).toBe('S');

      // Step 4: API Monitor - Game Start Notification
      console.log('Step 4: Recording API interaction for game start...');
      const startApiCall = await apiMonitorDAO.create({
        round_id: roundId,
        api_type: 'game_start',
        url: 'https://api.test.com/game/start',
        request_method: 'POST',
        response_status: 200,
        latency: 65,
        is_success: true,
        request_body: JSON.stringify({ round_id: roundId, shoe_id: testData.shoeId }),
        response_body: JSON.stringify({ success: true, message: 'Game started' }),
        created_at: new Date(startTime.getTime() + 2000)
      });
      expect(startApiCall).toBeDefined();
      expect(startApiCall.api_type).toBe('game_start');

      // Step 5: Player Cards Dealt
      console.log('Step 5: Recording player cards dealt...');
      const playerCards = [
        { suit: 'Hearts', rank: 'A', value: 1 },
        { suit: 'Spades', rank: '8', value: 8 }
      ];
      const playerState = await stateHistoryDAO.createState({
        round_id: roundId,
        sequence_no: 2,
        status: 'P',
        status_message: 'Player Cards Dealt',
        card_info: {
          cards: playerCards,
          total: 9
        },
        push_attempted: true,
        push_success: true,
        push_url: 'https://push.test.com/player',
        push_response_code: 200,
        push_latency: 45,
        created_at: new Date(startTime.getTime() + 10000)
      });
      expect(playerState).toBeDefined();
      expect(playerState.status).toBe('P');
      expect(playerState.card_info.total).toBe(9);

      // Step 6: API Monitor - Player Cards Push
      const playerApiCall = await apiMonitorDAO.create({
        round_id: roundId,
        api_type: 'player_cards',
        url: 'https://push.test.com/player',
        request_method: 'POST',
        response_status: 200,
        latency: 45,
        is_success: true,
        created_at: new Date(startTime.getTime() + 11000)
      });
      expect(playerApiCall.is_success).toBe(true);

      // Step 7: Dealer Cards Dealt
      console.log('Step 7: Recording dealer cards dealt...');
      const dealerCards = [
        { suit: 'Diamonds', rank: '7', value: 7 },
        { suit: 'Clubs', rank: '2', value: 2 }
      ];
      const dealerState = await stateHistoryDAO.createState({
        round_id: roundId,
        sequence_no: 3,
        status: 'D',
        status_message: 'Dealer Cards Dealt',
        card_info: {
          cards: dealerCards,
          total: 9
        },
        push_attempted: true,
        push_success: true,
        push_url: 'https://push.test.com/dealer',
        push_response_code: 200,
        push_latency: 52,
        created_at: new Date(startTime.getTime() + 20000)
      });
      expect(dealerState.status).toBe('D');

      // Step 8: API Monitor - Dealer Cards Push
      const dealerApiCall = await apiMonitorDAO.create({
        round_id: roundId,
        api_type: 'dealer_cards',
        url: 'https://push.test.com/dealer',
        request_method: 'POST',
        response_status: 200,
        latency: 52,
        is_success: true,
        created_at: new Date(startTime.getTime() + 21000)
      });
      expect(dealerApiCall.is_success).toBe(true);

      // Step 9: Game Result Determination
      console.log('Step 9: Creating game result...');
      const gameResult = await gameResultDAO.createResult({
        round_id: roundId,
        result: 'Tie',
        banker_cards: dealerCards,
        player_cards: playerCards,
        banker_points: 9,
        player_points: 9,
        is_natural: true,
        banker_natural: true,
        player_natural: true,
        third_card_drawn: false,
        created_at: new Date(startTime.getTime() + 25000)
      });
      expect(gameResult).toBeDefined();
      expect(gameResult.result).toBe('Tie');
      expect(gameResult.banker_points).toBe(9);
      expect(gameResult.player_points).toBe(9);

      // Step 10: Game Complete State
      console.log('Step 10: Recording game complete state...');
      const completeState = await stateHistoryDAO.createState({
        round_id: roundId,
        sequence_no: 4,
        status: 'G',
        status_message: 'Game Complete',
        card_info: {
          result: 'Tie',
          banker_points: 9,
          player_points: 9
        },
        push_attempted: true,
        push_success: true,
        push_url: 'https://api.test.com/result',
        push_response_code: 200,
        push_latency: 38,
        created_at: new Date(startTime.getTime() + 30000)
      });
      expect(completeState.status).toBe('G');

      // Step 11: API Monitor - Final Result Push
      const resultApiCall = await apiMonitorDAO.create({
        round_id: roundId,
        api_type: 'game_result',
        url: 'https://api.test.com/result',
        request_method: 'POST',
        response_status: 200,
        latency: 38,
        is_success: true,
        request_body: JSON.stringify({
          round_id: roundId,
          result: 'Tie',
          banker_points: 9,
          player_points: 9
        }),
        response_body: JSON.stringify({ success: true, processed: true }),
        created_at: new Date(startTime.getTime() + 31000)
      });
      expect(resultApiCall.api_type).toBe('game_result');

      // Step 12: Update Game Log Completion
      console.log('Step 12: Completing game log...');
      const endTime = new Date(startTime.getTime() + 35000);
      const completedGame = await gameLogDAO.markGameCompleted(roundId, {
        end_time: endTime,
        state_sequence: 'S->P->D->G',
        is_completed: true
      });
      expect(completedGame.is_completed).toBe(true);
      expect(completedGame.state_sequence).toBe('S->P->D->G');

      // Step 13: Update Card Shoe Statistics
      console.log('Step 13: Updating shoe statistics...');
      const avgLatency = (65 + 45 + 52 + 38) / 4; // Average of all API calls
      const updatedShoe = await cardShoeDAO.updateShoeStats(testData.shoeId, {
        result: 'Tie',
        latency: avgLatency,
        has_error: false
      });
      expect(updatedShoe.total_rounds).toBe(1);
      expect(updatedShoe.ties).toBe(1);
      expect(updatedShoe.banker_wins).toBe(0);
      expect(updatedShoe.player_wins).toBe(0);

      console.log('✅ Complete game round processed successfully through all tables');
    }, 30000);
  });

  describe('Data Consistency Verification', () => {
    test('should verify data consistency across all tables', async () => {
      const roundId = testData.roundIds[0];

      // Verify Game Log
      const gameLog = await gameLogDAO.findById(roundId);
      expect(gameLog).toBeDefined();
      expect(gameLog.is_completed).toBe(true);

      // Verify Game Result
      const gameResult = await gameResultDAO.getResultByRoundId(roundId);
      expect(gameResult).toBeDefined();
      expect(gameResult.result).toBe('Tie');

      // Verify State History
      const stateHistory = await stateHistoryDAO.getGameStateHistory(roundId);
      expect(Array.isArray(stateHistory)).toBe(true);
      expect(stateHistory.length).toBe(4); // S, P, D, G

      // Verify API Monitor
      const apiCalls = await apiMonitorDAO.getApiMonitorData(roundId);
      expect(Array.isArray(apiCalls)).toBe(true);
      expect(apiCalls.length).toBe(4); // game_start, player_cards, dealer_cards, game_result

      // Verify Card Shoe
      const shoe = await cardShoeDAO.findById(testData.shoeId);
      expect(shoe).toBeDefined();
      expect(shoe.total_rounds).toBe(1);
      expect(shoe.ties).toBe(1);

      // Cross-verify data consistency
      expect(gameLog.round_id).toBe(gameResult.round_id);
      expect(gameLog.shoe_id).toBe(shoe.shoe_id);
      expect(stateHistory[0].round_id).toBe(roundId);
      expect(apiCalls[0].round_id).toBe(roundId);

      console.log('✅ Data consistency verified across all tables');
    }, 15000);

    test('should verify referential integrity with complex queries', async () => {
      // Test complex join query through GameLogDAO
      const gameDetails = await gameLogDAO.getGameByRoundId(testData.roundIds[0]);

      expect(gameDetails).toBeDefined();
      expect(gameDetails.round_id).toBe(testData.roundIds[0]);
      expect(gameDetails.result).toBe('Tie');
      expect(gameDetails.banker_points).toBe(9);
      expect(gameDetails.player_points).toBe(9);
      expect(gameDetails.shoe_total_rounds).toBe(1);
      expect(gameDetails.shoe_ties).toBe(1);

      console.log('✅ Referential integrity verified with complex queries');
    }, 10000);
  });

  describe('Multi-Round Game Flow', () => {
    test('should process multiple rounds in the same shoe', async () => {
      const rounds = [
        {
          id: `${testPrefix}-multi-round-1`,
          result: 'Banker Win',
          bankerCards: [
            { suit: 'Hearts', rank: '9', value: 9 },
            { suit: 'Spades', rank: '2', value: 2 }
          ],
          playerCards: [
            { suit: 'Diamonds', rank: '8', value: 8 },
            { suit: 'Clubs', rank: '7', value: 7 }
          ],
          bankerPoints: 1,
          playerPoints: 5
        },
        {
          id: `${testPrefix}-multi-round-2`,
          result: 'Player Win',
          bankerCards: [
            { suit: 'Hearts', rank: '5', value: 5 },
            { suit: 'Spades', rank: '4', value: 4 }
          ],
          playerCards: [
            { suit: 'Diamonds', rank: 'K', value: 0 },
            { suit: 'Clubs', rank: '9', value: 9 }
          ],
          bankerPoints: 9,
          playerPoints: 9
        }
      ];

      for (let i = 0; i < rounds.length; i++) {
        const round = rounds[i];
        const startTime = new Date(Date.now() - 240000 + (i * 60000)); // Stagger by 1 minute

        console.log(`Processing round ${i + 1}: ${round.id}`);

        // Create game log
        const gameLog = await gameLogDAO.create({
          round_id: round.id,
          shoe_id: testData.shoeId,
          merchant_code: testData.merchantCode,
          hall: testData.hall,
          table_no: testData.tableNo,
          state_sequence: 'S->P->D->G',
          start_time: startTime,
          end_time: new Date(startTime.getTime() + 45000),
          duration: 45,
          has_error: false,
          is_completed: true
        });
        expect(gameLog).toBeDefined();
        testData.roundIds.push(round.id);

        // Create game result
        const gameResult = await gameResultDAO.createResult({
          round_id: round.id,
          result: round.result,
          banker_cards: round.bankerCards,
          player_cards: round.playerCards,
          banker_points: round.bankerPoints,
          player_points: round.playerPoints,
          is_natural: false,
          banker_natural: false,
          player_natural: false,
          third_card_drawn: false
        });
        expect(gameResult.result).toBe(round.result);

        // Create state history
        const states = ['S', 'P', 'D', 'G'];
        for (let j = 0; j < states.length; j++) {
          await stateHistoryDAO.createState({
            round_id: round.id,
            sequence_no: j + 1,
            status: states[j],
            status_message: `State ${states[j]}`,
            push_attempted: j > 0, // Skip push for start state
            push_success: j > 0,
            created_at: new Date(startTime.getTime() + (j * 10000))
          });
        }

        // Create API monitor records
        const apiTypes = ['game_start', 'player_cards', 'dealer_cards', 'game_result'];
        for (let j = 0; j < apiTypes.length; j++) {
          await apiMonitorDAO.create({
            round_id: round.id,
            api_type: apiTypes[j],
            url: `https://api.test.com/${apiTypes[j]}`,
            request_method: 'POST',
            response_status: 200,
            latency: 40 + (j * 5),
            is_success: true,
            created_at: new Date(startTime.getTime() + (j * 10000) + 1000)
          });
        }

        // Update shoe statistics
        await cardShoeDAO.updateShoeStats(testData.shoeId, {
          result: round.result,
          latency: 50,
          has_error: false
        });
      }

      // Verify final shoe state
      const finalShoe = await cardShoeDAO.findById(testData.shoeId);
      expect(finalShoe.total_rounds).toBe(3); // 1 from previous test + 2 new
      expect(finalShoe.banker_wins).toBe(1);
      expect(finalShoe.player_wins).toBe(1);
      expect(finalShoe.ties).toBe(1);

      console.log('✅ Multiple rounds processed successfully');
    }, 45000);
  });

  describe('Error Handling in Pipeline', () => {
    test('should handle API failure during game processing', async () => {
      const errorRoundId = `${testPrefix}-error-round`;
      const startTime = new Date(Date.now() - 180000);

      // Create game log
      const gameLog = await gameLogDAO.create({
        round_id: errorRoundId,
        shoe_id: testData.shoeId,
        merchant_code: testData.merchantCode,
        hall: testData.hall,
        table_no: testData.tableNo,
        state_sequence: 'S->P->E',
        start_time: startTime,
        has_error: true,
        error_message: 'API push failed',
        is_completed: false
      });
      expect(gameLog.has_error).toBe(true);

      // Create initial states
      await stateHistoryDAO.createState({
        round_id: errorRoundId,
        sequence_no: 1,
        status: 'S',
        status_message: 'Game Started',
        push_attempted: false,
        push_success: false,
        created_at: startTime
      });

      await stateHistoryDAO.createState({
        round_id: errorRoundId,
        sequence_no: 2,
        status: 'P',
        status_message: 'Player Cards Dealt',
        push_attempted: true,
        push_success: false,
        push_url: 'https://api.test.com/player',
        push_response_code: 500,
        push_error: 'Internal server error',
        created_at: new Date(startTime.getTime() + 10000)
      });

      // Error state
      await stateHistoryDAO.createState({
        round_id: errorRoundId,
        sequence_no: 3,
        status: 'E',
        status_message: 'Error State - API Push Failed',
        error_details: 'Failed to push player cards to external API',
        push_attempted: false,
        push_success: false,
        created_at: new Date(startTime.getTime() + 15000)
      });

      // Failed API call
      await apiMonitorDAO.create({
        round_id: errorRoundId,
        api_type: 'player_cards',
        url: 'https://api.test.com/player',
        request_method: 'POST',
        response_status: 500,
        latency: 5000, // Long latency due to timeout
        is_success: false,
        error_type: 'server_error',
        error_message: 'Internal server error',
        retry_count: 3,
        created_at: new Date(startTime.getTime() + 12000)
      });

      // Update shoe with error
      await cardShoeDAO.updateShoeStats(testData.shoeId, {
        result: null,
        latency: 5000,
        has_error: true
      });

      // Verify error handling
      const errorGame = await gameLogDAO.findById(errorRoundId);
      expect(errorGame.has_error).toBe(true);
      expect(errorGame.is_completed).toBe(false);

      const errorStates = await stateHistoryDAO.getGameStateHistory(errorRoundId);
      expect(errorStates.length).toBe(3);
      expect(errorStates[2].status).toBe('E');

      const errorApis = await apiMonitorDAO.getApiMonitorData(errorRoundId);
      expect(errorApis.length).toBe(1);
      expect(errorApis[0].is_success).toBe(false);

      const shoeWithError = await cardShoeDAO.findById(testData.shoeId);
      expect(shoeWithError.error_count).toBeGreaterThan(0);

      console.log('✅ Error handling verified in pipeline');
    }, 20000);
  });

  describe('Performance Validation', () => {
    test('should execute complete pipeline within performance requirements', async () => {
      const performanceRoundId = `${testPrefix}-performance-test`;
      const startTime = Date.now();

      // Execute a simplified complete pipeline
      const gameLog = await gameLogDAO.create({
        round_id: performanceRoundId,
        shoe_id: testData.shoeId,
        merchant_code: testData.merchantCode,
        hall: testData.hall,
        table_no: testData.tableNo,
        state_sequence: 'S->P->D->G',
        start_time: new Date(),
        end_time: new Date(),
        duration: 30,
        has_error: false,
        is_completed: true
      });

      const gameResult = await gameResultDAO.createResult({
        round_id: performanceRoundId,
        result: 'Banker Win',
        banker_cards: [
          { suit: 'Hearts', rank: 'K', value: 0 },
          { suit: 'Spades', rank: '7', value: 7 }
        ],
        player_cards: [
          { suit: 'Diamonds', rank: '6', value: 6 },
          { suit: 'Clubs', rank: '5', value: 5 }
        ],
        banker_points: 7,
        player_points: 1,
        is_natural: false,
        third_card_drawn: false
      });

      await cardShoeDAO.updateShoeStats(testData.shoeId, {
        result: 'Banker Win',
        latency: 45,
        has_error: false
      });

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Verify performance requirement (should be much less than 100ms per operation)
      expect(totalTime).toBeLessThan(300); // 300ms for complete pipeline
      expect(gameLog).toBeDefined();
      expect(gameResult).toBeDefined();

      console.log(`✅ Complete pipeline executed in ${totalTime}ms`);
    }, 10000);
  });

  describe('Analytics Across All Tables', () => {
    test('should generate comprehensive analytics across all tables', async () => {
      const analyticsFilters = {
        start_date: new Date(Date.now() - 3600000), // Last hour
        end_date: new Date(),
        merchant_code: testData.merchantCode
      };

      // Game statistics
      const gameStats = await gameLogDAO.getGameStats(analyticsFilters);
      expect(gameStats.total_games).toBeGreaterThan(0);

      // Result statistics
      const resultStats = await gameResultDAO.getResultStatistics(analyticsFilters);
      expect(resultStats.total_games).toBeGreaterThan(0);

      // State push statistics
      const pushStats = await stateHistoryDAO.getPushStatistics(analyticsFilters);
      expect(pushStats.total_push_attempts).toBeGreaterThan(0);

      // API performance statistics
      const apiStats = await apiMonitorDAO.getApiPerformanceStats(analyticsFilters);
      expect(apiStats.total_requests).toBeGreaterThan(0);

      // Shoe performance analytics
      const shoeAnalytics = await cardShoeDAO.getShoePerformanceAnalytics(analyticsFilters);
      expect(shoeAnalytics.total_shoes).toBeGreaterThan(0);

      // Cross-validate totals
      expect(gameStats.total_games).toBe(resultStats.total_games);
      expect(gameStats.total_games).toBeLessThanOrEqual(shoeAnalytics.total_rounds);

      console.log('✅ Comprehensive analytics generated and validated');
      console.log(`Games: ${gameStats.total_games}, API Calls: ${apiStats.total_requests}, Push Attempts: ${pushStats.total_push_attempts}`);
    }, 15000);
  });
});