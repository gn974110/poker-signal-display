/**
 * ScannerGameResultDAO Tests
 * Integration tests for game result management and analysis
 * Tests all business logic and complex query functionality
 */

const ScannerGameResultDAO = require('../../src/dao/ScannerGameResultDAO');
const ScannerGameLogDAO = require('../../src/dao/ScannerGameLogDAO');
const { testConnection, executeQuery } = require('../../database/config/database');

describe('ScannerGameResultDAO Integration Tests', () => {
  let gameResultDAO;
  let gameLogDAO;
  const testPrefix = `game-result-test-${Date.now()}`;
  const testRoundIds = [];
  const testResultIds = [];

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }

    gameResultDAO = new ScannerGameResultDAO();
    gameLogDAO = new ScannerGameLogDAO();
  });

  afterAll(async () => {
    // Clean up all test data
    try {
      await executeQuery('DELETE FROM scanner_game_result WHERE round_id LIKE ?', [`${testPrefix}%`]);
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
          merchant_code: 'RESULT_TEST',
          hall: 'Result Test Hall',
          table_no: 'RT001',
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
          merchant_code: 'RESULT_TEST',
          hall: 'Result Test Hall',
          table_no: 'RT001',
          state_sequence: 'S->P->D->I->G',
          start_time: new Date(Date.now() - 3000000),
          end_time: new Date(Date.now() - 2980000),
          duration: 1100,
          has_error: false,
          is_completed: true
        },
        {
          round_id: `${testPrefix}-round-3`,
          shoe_id: `${testPrefix}-shoe`,
          merchant_code: 'RESULT_TEST',
          hall: 'Result Test Hall',
          table_no: 'RT001',
          state_sequence: 'S->P->D->I->G',
          start_time: new Date(Date.now() - 2400000),
          end_time: new Date(Date.now() - 2380000),
          duration: 1050,
          has_error: false,
          is_completed: true
        }
      ];

      for (const game of testGames) {
        const created = await gameLogDAO.create(game);
        expect(created).toBeDefined();
        testRoundIds.push(created.round_id);
      }

      expect(testRoundIds).toHaveLength(3);
    }, 15000);

    test('should create test game results', async () => {
      const testResults = [
        {
          round_id: testRoundIds[0],
          result: 'Banker Win',
          banker_cards: [
            { suit: 'Hearts', rank: 'A', value: 1 },
            { suit: 'Spades', rank: '8', value: 8 }
          ],
          player_cards: [
            { suit: 'Diamonds', rank: '7', value: 7 },
            { suit: 'Clubs', rank: '2', value: 2 }
          ],
          banker_points: 9,
          player_points: 9,
          is_natural: true,
          banker_natural: true,
          player_natural: false,
          third_card_drawn: false,
          created_at: new Date(Date.now() - 3570000)
        },
        {
          round_id: testRoundIds[1],
          result: 'Player Win',
          banker_cards: [
            { suit: 'Hearts', rank: '6', value: 6 },
            { suit: 'Spades', rank: '3', value: 3 },
            { suit: 'Diamonds', rank: '5', value: 5 }
          ],
          player_cards: [
            { suit: 'Clubs', rank: '9', value: 9 },
            { suit: 'Hearts', rank: 'A', value: 1 }
          ],
          banker_points: 4,
          player_points: 0,
          is_natural: true,
          banker_natural: false,
          player_natural: true,
          third_card_drawn: true,
          banker_third_card: { suit: 'Diamonds', rank: '5', value: 5 },
          created_at: new Date(Date.now() - 2970000)
        },
        {
          round_id: testRoundIds[2],
          result: 'Tie',
          banker_cards: [
            { suit: 'Hearts', rank: 'K', value: 0 },
            { suit: 'Spades', rank: '7', value: 7 }
          ],
          player_cards: [
            { suit: 'Diamonds', rank: '4', value: 4 },
            { suit: 'Clubs', rank: '3', value: 3 }
          ],
          banker_points: 7,
          player_points: 7,
          is_natural: false,
          banker_natural: false,
          player_natural: false,
          third_card_drawn: false,
          created_at: new Date(Date.now() - 2370000)
        }
      ];

      for (const result of testResults) {
        const created = await gameResultDAO.createResult(result);
        expect(created).toBeDefined();
        testResultIds.push(created.id);
      }

      expect(testResultIds).toHaveLength(3);
    }, 15000);
  });

  describe('Basic CRUD Operations', () => {
    test('should find game result by round ID', async () => {
      const result = await gameResultDAO.getResultByRoundId(testRoundIds[0]);

      expect(result).toBeDefined();
      expect(result.round_id).toBe(testRoundIds[0]);
      expect(result.result).toBe('Banker Win');
      expect(result.banker_points).toBe(9);
      expect(result.player_points).toBe(9);
      expect(result.is_natural).toBe(true);
      expect(Array.isArray(result.banker_cards)).toBe(true);
      expect(Array.isArray(result.player_cards)).toBe(true);
    }, 10000);

    test('should find game result by ID', async () => {
      const result = await gameResultDAO.findById(testResultIds[0]);

      expect(result).toBeDefined();
      expect(result.round_id).toBe(testRoundIds[0]);
      expect(result.result).toBe('Banker Win');
    }, 10000);

    test('should create new game result', async () => {
      const newGame = {
        round_id: `${testPrefix}-round-new`,
        shoe_id: `${testPrefix}-shoe`,
        merchant_code: 'RESULT_TEST',
        hall: 'Result Test Hall',
        table_no: 'RT002',
        state_sequence: 'S->P->D->I->G',
        start_time: new Date(Date.now() - 1800000),
        end_time: new Date(Date.now() - 1780000),
        duration: 1000,
        has_error: false,
        is_completed: true
      };

      const createdGame = await gameLogDAO.create(newGame);
      expect(createdGame).toBeDefined();

      const newResult = {
        round_id: createdGame.round_id,
        result: 'Banker Win',
        banker_cards: [
          { suit: 'Hearts', rank: 'Q', value: 0 },
          { suit: 'Spades', rank: '6', value: 6 }
        ],
        player_cards: [
          { suit: 'Diamonds', rank: '5', value: 5 },
          { suit: 'Clubs', rank: 'J', value: 0 }
        ],
        banker_points: 6,
        player_points: 5,
        is_natural: false,
        banker_natural: false,
        player_natural: false,
        third_card_drawn: false
      };

      const created = await gameResultDAO.createResult(newResult);
      expect(created).toBeDefined();
      expect(created.result).toBe('Banker Win');
      expect(created.banker_points).toBe(6);
    }, 10000);

    test('should update game result', async () => {
      const updateData = {
        verified: true,
        verification_time: new Date()
      };

      const updated = await gameResultDAO.update(testResultIds[0], updateData);
      expect(updated).toBeDefined();
      expect(updated.verified).toBe(true);
    }, 10000);
  });

  describe('Result Analysis Queries', () => {
    test('should get results by type with pagination', async () => {
      const result = await gameResultDAO.getResultsByType('Banker Win', {}, {
        page: 1,
        limit: 10,
        orderBy: 'created_at',
        orderDirection: 'DESC'
      });

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);

      for (const gameResult of result.data) {
        expect(gameResult.result).toBe('Banker Win');
      }

      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
    }, 10000);

    test('should get result statistics', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'RESULT_TEST'
      };

      const stats = await gameResultDAO.getResultStatistics(filters);

      expect(stats).toBeDefined();
      expect(typeof stats.total_games).toBe('number');
      expect(typeof stats.banker_wins).toBe('number');
      expect(typeof stats.player_wins).toBe('number');
      expect(typeof stats.ties).toBe('number');
      expect(typeof stats.banker_win_rate).toBe('string');
      expect(typeof stats.player_win_rate).toBe('string');
      expect(typeof stats.tie_rate).toBe('string');
      expect(typeof stats.natural_wins).toBe('number');
      expect(typeof stats.natural_rate).toBe('string');
      expect(typeof stats.avg_banker_points).toBe('number');
      expect(typeof stats.avg_player_points).toBe('number');

      expect(stats.total_games).toBeGreaterThan(0);
    }, 10000);

    test('should get card distribution analysis', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'RESULT_TEST'
      };

      const distribution = await gameResultDAO.getCardDistribution(filters);

      expect(distribution).toBeDefined();
      expect(distribution).toHaveProperty('by_suit');
      expect(distribution).toHaveProperty('by_rank');
      expect(distribution).toHaveProperty('by_value');

      expect(Array.isArray(distribution.by_suit)).toBe(true);
      expect(Array.isArray(distribution.by_rank)).toBe(true);
      expect(Array.isArray(distribution.by_value)).toBe(true);

      for (const suitData of distribution.by_suit) {
        expect(suitData).toHaveProperty('suit');
        expect(suitData).toHaveProperty('count');
        expect(suitData).toHaveProperty('percentage');
        expect(['Hearts', 'Diamonds', 'Clubs', 'Spades']).toContain(suitData.suit);
      }
    }, 10000);

    test('should get winning streaks analysis', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'RESULT_TEST'
      };

      const streaks = await gameResultDAO.getWinningStreaks(filters);

      expect(Array.isArray(streaks)).toBe(true);

      for (const streak of streaks) {
        expect(streak).toHaveProperty('result_type');
        expect(streak).toHaveProperty('streak_length');
        expect(streak).toHaveProperty('start_time');
        expect(streak).toHaveProperty('end_time');
        expect(streak).toHaveProperty('rounds_in_streak');
        expect(['Banker Win', 'Player Win', 'Tie']).toContain(streak.result_type);
        expect(typeof streak.streak_length).toBe('number');
        expect(streak.streak_length).toBeGreaterThan(0);
      }
    }, 10000);

    test('should get results by points', async () => {
      const results = await gameResultDAO.getResultsByPoints(9, null, {
        limit: 10,
        orderBy: 'created_at',
        orderDirection: 'DESC'
      });

      expect(Array.isArray(results)).toBe(true);

      for (const result of results) {
        expect(result.banker_points).toBe(9);
        expect(result).toHaveProperty('player_points');
        expect(result).toHaveProperty('result');
      }
    }, 10000);

    test('should get natural wins', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'RESULT_TEST'
      };

      const result = await gameResultDAO.getNaturalWins(filters, {
        page: 1,
        limit: 10
      });

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);

      for (const natural of result.data) {
        expect(natural.is_natural).toBe(true);
        expect(natural).toHaveProperty('natural_type');
        expect(natural).toHaveProperty('natural_points');
      }
    }, 10000);

    test('should get card patterns analysis', async () => {
      const options = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'RESULT_TEST',
        analyzeSequences: true
      };

      const patterns = await gameResultDAO.getCardPatterns(options);

      expect(patterns).toBeDefined();
      expect(patterns).toHaveProperty('common_patterns');
      expect(patterns).toHaveProperty('rare_patterns');
      expect(patterns).toHaveProperty('sequence_analysis');

      expect(Array.isArray(patterns.common_patterns)).toBe(true);
      expect(Array.isArray(patterns.rare_patterns)).toBe(true);

      if (patterns.sequence_analysis) {
        expect(patterns.sequence_analysis).toHaveProperty('total_sequences');
        expect(patterns.sequence_analysis).toHaveProperty('unique_patterns');
      }
    }, 10000);

    test('should get recent results', async () => {
      const recentResults = await gameResultDAO.getRecentResults(60, 'RESULT_TEST'); // Last 60 minutes

      expect(Array.isArray(recentResults)).toBe(true);

      for (const result of recentResults) {
        expect(result).toHaveProperty('round_id');
        expect(result).toHaveProperty('result');
        expect(result).toHaveProperty('banker_points');
        expect(result).toHaveProperty('player_points');
        expect(result).toHaveProperty('created_at');
        expect(['Banker Win', 'Player Win', 'Tie']).toContain(result.result);

        // Verify it's recent (within last 60 minutes)
        const timeDiff = Date.now() - new Date(result.created_at).getTime();
        expect(timeDiff).toBeLessThanOrEqual(60 * 60 * 1000); // 60 minutes in ms
      }
    }, 10000);
  });

  describe('Error Handling', () => {
    test('should handle non-existent round ID gracefully', async () => {
      const result = await gameResultDAO.getResultByRoundId('non-existent-round');
      expect(result).toBeNull();
    }, 10000);

    test('should handle invalid result type gracefully', async () => {
      const result = await gameResultDAO.getResultsByType('INVALID_TYPE');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(result.data).toHaveLength(0);
    }, 10000);

    test('should handle empty date range in statistics', async () => {
      const stats = await gameResultDAO.getResultStatistics({
        start_date: new Date(Date.now() + 86400000), // Tomorrow
        end_date: new Date(Date.now() + 172800000)   // Day after tomorrow
      });

      expect(stats).toBeDefined();
      expect(stats.total_games).toBe(0);
      expect(stats.banker_win_rate).toBe('0.00');
    }, 10000);

    test('should handle invalid points in getResultsByPoints', async () => {
      const results = await gameResultDAO.getResultsByPoints(15, 12); // Invalid points (>9)
      expect(Array.isArray(results)).toBe(true);
      expect(results).toHaveLength(0);
    }, 10000);
  });

  describe('Data Validation', () => {
    test('should validate result creation data', async () => {
      const invalidResult = {
        round_id: testRoundIds[0], // Duplicate round_id
        result: 'Invalid Result', // Invalid result type
        banker_points: 15, // Invalid points (>9)
        player_points: -1, // Invalid points (<0)
        banker_cards: [], // Empty cards array
        player_cards: []  // Empty cards array
      };

      await expect(gameResultDAO.createResult(invalidResult))
        .rejects.toThrow();
    }, 10000);

    test('should validate card data structure', async () => {
      const invalidCardResult = {
        round_id: `${testPrefix}-invalid-cards`,
        result: 'Banker Win',
        banker_cards: [
          { suit: 'Invalid', rank: 'XX', value: 99 } // Invalid card data
        ],
        player_cards: [
          { suit: 'Hearts', rank: 'A', value: 1 }
        ],
        banker_points: 6,
        player_points: 1
      };

      // First create the game log
      const newGame = {
        round_id: `${testPrefix}-invalid-cards`,
        shoe_id: `${testPrefix}-shoe`,
        merchant_code: 'RESULT_TEST',
        hall: 'Result Test Hall',
        table_no: 'RT003',
        state_sequence: 'S->P->D->I->G',
        start_time: new Date(Date.now() - 1200000),
        end_time: new Date(Date.now() - 1180000),
        duration: 1000,
        has_error: false,
        is_completed: true
      };

      await gameLogDAO.create(newGame);

      await expect(gameResultDAO.createResult(invalidCardResult))
        .rejects.toThrow();
    }, 10000);

    test('should validate points consistency', async () => {
      const inconsistentResult = {
        round_id: `${testPrefix}-inconsistent`,
        result: 'Banker Win',
        banker_cards: [
          { suit: 'Hearts', rank: 'A', value: 1 },
          { suit: 'Spades', rank: '5', value: 5 }
        ],
        player_cards: [
          { suit: 'Diamonds', rank: '9', value: 9 },
          { suit: 'Clubs', rank: '8', value: 8 }
        ],
        banker_points: 3, // Should be 6 based on cards
        player_points: 5  // Should be 7 based on cards
      };

      // First create the game log
      const newGame = {
        round_id: `${testPrefix}-inconsistent`,
        shoe_id: `${testPrefix}-shoe`,
        merchant_code: 'RESULT_TEST',
        hall: 'Result Test Hall',
        table_no: 'RT004',
        state_sequence: 'S->P->D->I->G',
        start_time: new Date(Date.now() - 900000),
        end_time: new Date(Date.now() - 880000),
        duration: 1000,
        has_error: false,
        is_completed: true
      };

      await gameLogDAO.create(newGame);

      await expect(gameResultDAO.createResult(inconsistentResult))
        .rejects.toThrow();
    }, 10000);
  });

  describe('Performance Requirements', () => {
    test('should execute getResultByRoundId within 100ms', async () => {
      const startTime = Date.now();
      await gameResultDAO.getResultByRoundId(testRoundIds[0]);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);

    test('should execute getResultStatistics within 100ms', async () => {
      const startTime = Date.now();
      await gameResultDAO.getResultStatistics({ merchant_code: 'RESULT_TEST' });
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);

    test('should execute getRecentResults within 100ms', async () => {
      const startTime = Date.now();
      await gameResultDAO.getRecentResults(30, 'RESULT_TEST');
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);
  });
});