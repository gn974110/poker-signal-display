/**
 * ScannerGameStateHistoryDAO Tests
 * Integration tests for game state tracking and monitoring
 * Tests all business logic and complex query functionality
 */

const ScannerGameStateHistoryDAO = require('../../src/dao/ScannerGameStateHistoryDAO');
const ScannerGameLogDAO = require('../../src/dao/ScannerGameLogDAO');
const { testConnection, executeQuery } = require('../../database/config/database');

describe('ScannerGameStateHistoryDAO Integration Tests', () => {
  let gameStateDAO;
  let gameLogDAO;
  const testPrefix = `state-history-test-${Date.now()}`;
  const testRoundIds = [];
  const testStateIds = [];

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }

    gameStateDAO = new ScannerGameStateHistoryDAO();
    gameLogDAO = new ScannerGameLogDAO();
  });

  afterAll(async () => {
    // Clean up all test data
    try {
      await executeQuery('DELETE FROM scanner_game_state_history WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', [`${testPrefix}%`]);
    } catch (error) {
      console.warn('Cleanup warning:', error.message);
    }
  });

  describe('Setup Test Data', () => {
    test('should create test game logs', async () => {
      const testGames = [
        {
          round_id: `${testPrefix}-round-1`,
          shoe_id: `${testPrefix}-shoe`,
          merchant_code: 'STATE_TEST',
          hall: 'State Test Hall',
          table_no: 'ST001',
          state_sequence: 'S->P->D->I->G',
          start_time: new Date(Date.now() - 3600000),
          end_time: new Date(Date.now() - 3580000),
          duration: 1200,
          has_error: false,
          is_completed: true
        },
        {
          round_id: `${testPrefix}-round-2`,
          shoe_id: `${testPrefix}-shoe`,
          merchant_code: 'STATE_TEST',
          hall: 'State Test Hall',
          table_no: 'ST002',
          state_sequence: 'S->P->D->E',
          start_time: new Date(Date.now() - 3000000),
          has_error: true,
          error_message: 'State transition error',
          is_completed: false
        }
      ];

      for (const game of testGames) {
        const created = await gameLogDAO.create(game);
        expect(created).toBeDefined();
        testRoundIds.push(created.round_id);
      }

      expect(testRoundIds).toHaveLength(2);
    }, 15000);

    test('should create test game state history records', async () => {
      const testStates = [
        {
          round_id: testRoundIds[0],
          sequence_no: 1,
          status: 'S',
          status_message: 'Game Started',
          card_info: null,
          push_attempted: false,
          push_success: false,
          created_at: new Date(Date.now() - 3595000)
        },
        {
          round_id: testRoundIds[0],
          sequence_no: 2,
          status: 'P',
          status_message: 'Player Cards Dealt',
          card_info: {
            cards: [
              { suit: 'Hearts', rank: 'A', value: 1 },
              { suit: 'Spades', rank: '8', value: 8 }
            ],
            total: 9
          },
          push_attempted: true,
          push_success: true,
          push_url: 'https://api.test.com/push/player',
          push_response_code: 200,
          push_latency: 85,
          created_at: new Date(Date.now() - 3590000)
        },
        {
          round_id: testRoundIds[0],
          sequence_no: 3,
          status: 'D',
          status_message: 'Dealer Cards Dealt',
          card_info: {
            cards: [
              { suit: 'Diamonds', rank: '7', value: 7 },
              { suit: 'Clubs', rank: '2', value: 2 }
            ],
            total: 9
          },
          push_attempted: true,
          push_success: true,
          push_url: 'https://api.test.com/push/dealer',
          push_response_code: 200,
          push_latency: 92,
          created_at: new Date(Date.now() - 3585000)
        },
        {
          round_id: testRoundIds[0],
          sequence_no: 4,
          status: 'I',
          status_message: 'Inspection Phase',
          card_info: null,
          push_attempted: false,
          push_success: false,
          created_at: new Date(Date.now() - 3583000)
        },
        {
          round_id: testRoundIds[0],
          sequence_no: 5,
          status: 'G',
          status_message: 'Game Complete',
          card_info: {
            result: 'Tie',
            banker_points: 9,
            player_points: 9
          },
          push_attempted: true,
          push_success: true,
          push_url: 'https://api.test.com/push/result',
          push_response_code: 200,
          push_latency: 78,
          created_at: new Date(Date.now() - 3580000)
        },
        // Error case for round 2
        {
          round_id: testRoundIds[1],
          sequence_no: 1,
          status: 'S',
          status_message: 'Game Started',
          card_info: null,
          push_attempted: false,
          push_success: false,
          created_at: new Date(Date.now() - 2995000)
        },
        {
          round_id: testRoundIds[1],
          sequence_no: 2,
          status: 'P',
          status_message: 'Player Cards Dealt',
          card_info: {
            cards: [
              { suit: 'Hearts', rank: 'K', value: 0 },
              { suit: 'Spades', rank: '5', value: 5 }
            ],
            total: 5
          },
          push_attempted: true,
          push_success: false,
          push_url: 'https://api.test.com/push/player',
          push_response_code: 500,
          push_error: 'Internal server error',
          push_latency: 250,
          created_at: new Date(Date.now() - 2990000)
        },
        {
          round_id: testRoundIds[1],
          sequence_no: 3,
          status: 'E',
          status_message: 'Error State - Push Failed',
          card_info: null,
          push_attempted: false,
          push_success: false,
          error_details: 'Failed to push player cards to external API',
          created_at: new Date(Date.now() - 2985000)
        }
      ];

      for (const state of testStates) {
        const created = await gameStateDAO.createState(state);
        expect(created).toBeDefined();
        testStateIds.push(created.id);
      }

      expect(testStateIds).toHaveLength(8);
    }, 15000);
  });

  describe('Basic CRUD Operations', () => {
    test('should get complete game state history by round ID', async () => {
      const history = await gameStateDAO.getGameStateHistory(testRoundIds[0]);

      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBe(5); // S, P, D, I, G

      // Check sequence order
      for (let i = 0; i < history.length; i++) {
        expect(history[i].sequence_no).toBe(i + 1);
        expect(history[i].round_id).toBe(testRoundIds[0]);
      }

      // Check specific states
      expect(history[0].status).toBe('S');
      expect(history[1].status).toBe('P');
      expect(history[2].status).toBe('D');
      expect(history[3].status).toBe('I');
      expect(history[4].status).toBe('G');
    }, 10000);

    test('should get latest state for a round', async () => {
      const latestState = await gameStateDAO.getLatestState(testRoundIds[0]);

      expect(latestState).toBeDefined();
      expect(latestState.round_id).toBe(testRoundIds[0]);
      expect(latestState.status).toBe('G'); // Should be the last state
      expect(latestState.sequence_no).toBe(5);
      expect(latestState.status_message).toBe('Game Complete');
    }, 10000);

    test('should find state by ID', async () => {
      const state = await gameStateDAO.findById(testStateIds[0]);

      expect(state).toBeDefined();
      expect(state.round_id).toBe(testRoundIds[0]);
      expect(state.status).toBe('S');
      expect(state.sequence_no).toBe(1);
    }, 10000);

    test('should create new state', async () => {
      const newState = {
        round_id: testRoundIds[0],
        sequence_no: 6,
        status: 'C',
        status_message: 'Cleanup Complete',
        push_attempted: false,
        push_success: false
      };

      const created = await gameStateDAO.createState(newState);
      expect(created).toBeDefined();
      expect(created.status).toBe('C');
      expect(created.sequence_no).toBe(6);
    }, 10000);

    test('should update state', async () => {
      const updateData = {
        verified: true,
        verification_time: new Date()
      };

      const updated = await gameStateDAO.update(testStateIds[0], updateData);
      expect(updated).toBeDefined();
      expect(updated.verified).toBe(true);
    }, 10000);
  });

  describe('State Analysis Queries', () => {
    test('should get states by status with pagination', async () => {
      const result = await gameStateDAO.getStatesByStatus('P', {}, {
        page: 1,
        limit: 10,
        orderBy: 'created_at',
        orderDirection: 'DESC'
      });

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);

      for (const state of result.data) {
        expect(state.status).toBe('P');
      }

      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
    }, 10000);

    test('should get push statistics', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'STATE_TEST'
      };

      const stats = await gameStateDAO.getPushStatistics(filters);

      expect(stats).toBeDefined();
      expect(typeof stats.total_push_attempts).toBe('number');
      expect(typeof stats.successful_pushes).toBe('number');
      expect(typeof stats.failed_pushes).toBe('number');
      expect(typeof stats.success_rate).toBe('string');
      expect(typeof stats.avg_push_latency).toBe('number');
      expect(typeof stats.total_rounds_with_pushes).toBe('number');

      expect(stats.total_push_attempts).toBeGreaterThan(0);
    }, 10000);

    test('should get state transitions analysis', async () => {
      const options = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'STATE_TEST'
      };

      const transitions = await gameStateDAO.getStateTransitions(options);

      expect(Array.isArray(transitions)).toBe(true);

      for (const transition of transitions) {
        expect(transition).toHaveProperty('from_status');
        expect(transition).toHaveProperty('to_status');
        expect(transition).toHaveProperty('transition_count');
        expect(transition).toHaveProperty('avg_transition_time');
        expect(typeof transition.transition_count).toBe('number');
        expect(typeof transition.avg_transition_time).toBe('number');
      }
    }, 10000);

    test('should get problematic states', async () => {
      const options = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        includeErrorStates: true,
        includePushFailures: true
      };

      const problematic = await gameStateDAO.getProblematicStates(options);

      expect(Array.isArray(problematic)).toBe(true);

      for (const state of problematic) {
        expect(state).toHaveProperty('round_id');
        expect(state).toHaveProperty('status');
        expect(state).toHaveProperty('issue_type');
        expect(state).toHaveProperty('issue_description');
        expect(['error_state', 'push_failure', 'timeout', 'sequence_gap']).toContain(state.issue_type);
      }
    }, 10000);

    test('should get state timing analysis', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'STATE_TEST'
      };

      const timing = await gameStateDAO.getStateTimingAnalysis(filters);

      expect(timing).toBeDefined();
      expect(Array.isArray(timing.by_status)).toBe(true);
      expect(timing).toHaveProperty('overall_stats');

      for (const statusTiming of timing.by_status) {
        expect(statusTiming).toHaveProperty('status');
        expect(statusTiming).toHaveProperty('avg_duration');
        expect(statusTiming).toHaveProperty('min_duration');
        expect(statusTiming).toHaveProperty('max_duration');
        expect(statusTiming).toHaveProperty('state_count');
        expect(typeof statusTiming.avg_duration).toBe('number');
      }

      expect(timing.overall_stats).toHaveProperty('avg_game_duration');
      expect(timing.overall_stats).toHaveProperty('total_games_analyzed');
    }, 10000);

    test('should get card info history', async () => {
      const options = {
        includeCardDetails: true,
        orderBy: 'sequence_no',
        orderDirection: 'ASC'
      };

      const cardHistory = await gameStateDAO.getCardInfoHistory(testRoundIds[0], options);

      expect(Array.isArray(cardHistory)).toBe(true);

      for (const cardState of cardHistory) {
        expect(cardState).toHaveProperty('sequence_no');
        expect(cardState).toHaveProperty('status');
        if (cardState.card_info) {
          expect(cardState.card_info).toHaveProperty('cards');
          expect(Array.isArray(cardState.card_info.cards)).toBe(true);
        }
      }
    }, 10000);

    test('should get push failures', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'STATE_TEST'
      };

      const result = await gameStateDAO.getPushFailures(filters, {
        page: 1,
        limit: 10
      });

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);

      for (const failure of result.data) {
        expect(failure.push_success).toBe(false);
        expect(failure.push_attempted).toBe(true);
        expect(failure).toHaveProperty('push_response_code');
        expect(failure).toHaveProperty('push_error');
      }
    }, 10000);

    test('should get state count statistics', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'STATE_TEST'
      };

      const stats = await gameStateDAO.getStateCountStats(filters);

      expect(Array.isArray(stats)).toBe(true);

      for (const statusStats of stats) {
        expect(statusStats).toHaveProperty('status');
        expect(statusStats).toHaveProperty('count');
        expect(statusStats).toHaveProperty('percentage');
        expect(statusStats).toHaveProperty('avg_duration');
        expect(typeof statusStats.count).toBe('number');
        expect(typeof statusStats.percentage).toBe('string');
      }
    }, 10000);

    test('should get recent state changes', async () => {
      const recentChanges = await gameStateDAO.getRecentStateChanges(60, 'STATE_TEST'); // Last 60 minutes

      expect(Array.isArray(recentChanges)).toBe(true);

      for (const change of recentChanges) {
        expect(change).toHaveProperty('round_id');
        expect(change).toHaveProperty('status');
        expect(change).toHaveProperty('status_message');
        expect(change).toHaveProperty('created_at');

        // Verify it's recent (within last 60 minutes)
        const timeDiff = Date.now() - new Date(change.created_at).getTime();
        expect(timeDiff).toBeLessThanOrEqual(60 * 60 * 1000); // 60 minutes in ms
      }
    }, 10000);
  });

  describe('Error Handling', () => {
    test('should handle non-existent round ID gracefully', async () => {
      const history = await gameStateDAO.getGameStateHistory('non-existent-round');
      expect(Array.isArray(history)).toBe(true);
      expect(history).toHaveLength(0);
    }, 10000);

    test('should handle invalid status gracefully', async () => {
      const result = await gameStateDAO.getStatesByStatus('INVALID_STATUS');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(result.data).toHaveLength(0);
    }, 10000);

    test('should handle empty date range in statistics', async () => {
      const stats = await gameStateDAO.getPushStatistics({
        start_date: new Date(Date.now() + 86400000), // Tomorrow
        end_date: new Date(Date.now() + 172800000)   // Day after tomorrow
      });

      expect(stats).toBeDefined();
      expect(stats.total_push_attempts).toBe(0);
      expect(stats.success_rate).toBe('0.00');
    }, 10000);

    test('should handle round with no latest state', async () => {
      const latestState = await gameStateDAO.getLatestState('non-existent-round');
      expect(latestState).toBeNull();
    }, 10000);
  });

  describe('Data Validation', () => {
    test('should validate state creation data', async () => {
      const invalidState = {
        round_id: '', // Empty round ID
        sequence_no: -1, // Invalid sequence number
        status: 'INVALID', // Invalid status
        push_attempted: 'not_boolean' // Should be boolean
      };

      await expect(gameStateDAO.createState(invalidState))
        .rejects.toThrow();
    }, 10000);

    test('should validate card info structure', async () => {
      const invalidCardState = {
        round_id: testRoundIds[0],
        sequence_no: 10,
        status: 'P',
        status_message: 'Invalid card test',
        card_info: {
          cards: [
            { suit: 'Invalid', rank: 'XX', value: 99 } // Invalid card
          ]
        },
        push_attempted: false,
        push_success: false
      };

      await expect(gameStateDAO.createState(invalidCardState))
        .rejects.toThrow();
    }, 10000);

    test('should validate sequence number uniqueness', async () => {
      const duplicateSequence = {
        round_id: testRoundIds[0],
        sequence_no: 1, // Duplicate sequence number
        status: 'X',
        status_message: 'Duplicate sequence test',
        push_attempted: false,
        push_success: false
      };

      await expect(gameStateDAO.createState(duplicateSequence))
        .rejects.toThrow();
    }, 10000);

    test('should validate push data consistency', async () => {
      const inconsistentPush = {
        round_id: testRoundIds[0],
        sequence_no: 11,
        status: 'T',
        status_message: 'Test push inconsistency',
        push_attempted: false, // Says not attempted
        push_success: true,    // But claims success
        push_response_code: 200, // And has response code
        push_latency: 50
      };

      await expect(gameStateDAO.createState(inconsistentPush))
        .rejects.toThrow();
    }, 10000);
  });

  describe('Performance Requirements', () => {
    test('should execute getGameStateHistory within 100ms', async () => {
      const startTime = Date.now();
      await gameStateDAO.getGameStateHistory(testRoundIds[0]);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);

    test('should execute getLatestState within 100ms', async () => {
      const startTime = Date.now();
      await gameStateDAO.getLatestState(testRoundIds[0]);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);

    test('should execute getPushStatistics within 100ms', async () => {
      const startTime = Date.now();
      await gameStateDAO.getPushStatistics({ merchant_code: 'STATE_TEST' });
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);

    test('should execute getRecentStateChanges within 100ms', async () => {
      const startTime = Date.now();
      await gameStateDAO.getRecentStateChanges(30, 'STATE_TEST');
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);
  });
});