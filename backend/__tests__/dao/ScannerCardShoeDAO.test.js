/**
 * ScannerCardShoeDAO Tests
 * Integration tests for card shoe management and analytics
 * Tests all business logic and complex query functionality
 */

const ScannerCardShoeDAO = require('../../src/dao/ScannerCardShoeDAO');
const ScannerGameLogDAO = require('../../src/dao/ScannerGameLogDAO');
const ScannerGameResultDAO = require('../../src/dao/ScannerGameResultDAO');
const { testConnection, executeQuery } = require('../../database/config/database');

describe('ScannerCardShoeDAO Integration Tests', () => {
  let cardShoeDAO;
  let gameLogDAO;
  let gameResultDAO;
  const testPrefix = `card-shoe-test-${Date.now()}`;
  const testShoeIds = [];
  const testRoundIds = [];

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }

    cardShoeDAO = new ScannerCardShoeDAO();
    gameLogDAO = new ScannerGameLogDAO();
    gameResultDAO = new ScannerGameResultDAO();
  });

  afterAll(async () => {
    // Clean up all test data
    try {
      await executeQuery('DELETE FROM scanner_game_result WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_card_shoe WHERE shoe_id LIKE ?', [`${testPrefix}%`]);
    } catch (error) {
      console.warn('Cleanup warning:', error.message);
    }
  });

  describe('Setup Test Data', () => {
    test('should create test card shoes', async () => {
      const testShoes = [
        {
          shoe_id: `${testPrefix}-shoe-1`,
          merchant_code: 'SHOE_TEST',
          table_no: 'SH001',
          total_rounds: 45,
          banker_wins: 20,
          player_wins: 22,
          ties: 3,
          avg_latency: 85.5,
          max_latency: 150,
          min_latency: 45,
          error_count: 2,
          start_time: new Date(Date.now() - 7200000), // 2 hours ago
          end_time: new Date(Date.now() - 3600000),   // 1 hour ago
          is_active: false,
          status: 'completed'
        },
        {
          shoe_id: `${testPrefix}-shoe-2`,
          merchant_code: 'SHOE_TEST',
          table_no: 'SH002',
          total_rounds: 30,
          banker_wins: 15,
          player_wins: 13,
          ties: 2,
          avg_latency: 92.3,
          max_latency: 180,
          min_latency: 60,
          error_count: 0,
          start_time: new Date(Date.now() - 5400000), // 1.5 hours ago
          end_time: new Date(Date.now() - 1800000),   // 30 minutes ago
          is_active: false,
          status: 'completed'
        },
        {
          shoe_id: `${testPrefix}-shoe-3`,
          merchant_code: 'SHOE_TEST',
          table_no: 'SH003',
          total_rounds: 12,
          banker_wins: 6,
          player_wins: 5,
          ties: 1,
          avg_latency: 75.8,
          max_latency: 120,
          min_latency: 50,
          error_count: 1,
          start_time: new Date(Date.now() - 1800000), // 30 minutes ago
          is_active: true,
          status: 'active'
        }
      ];

      for (const shoe of testShoes) {
        const created = await cardShoeDAO.create(shoe);
        expect(created).toBeDefined();
        testShoeIds.push(created.shoe_id);
      }

      expect(testShoeIds).toHaveLength(3);
    }, 15000);

    test('should create supporting game logs and results', async () => {
      // Create a few game logs for the first shoe
      const testGames = [
        {
          round_id: `${testPrefix}-round-1`,
          shoe_id: testShoeIds[0],
          merchant_code: 'SHOE_TEST',
          hall: 'Shoe Test Hall',
          table_no: 'SH001',
          state_sequence: 'S->P->D->I->G',
          start_time: new Date(Date.now() - 6900000),
          end_time: new Date(Date.now() - 6880000),
          duration: 1200,
          has_error: false,
          is_completed: true
        },
        {
          round_id: `${testPrefix}-round-2`,
          shoe_id: testShoeIds[0],
          merchant_code: 'SHOE_TEST',
          hall: 'Shoe Test Hall',
          table_no: 'SH001',
          state_sequence: 'S->P->D->I->G',
          start_time: new Date(Date.now() - 6800000),
          end_time: new Date(Date.now() - 6780000),
          duration: 1100,
          has_error: false,
          is_completed: true
        }
      ];

      for (const game of testGames) {
        const created = await gameLogDAO.create(game);
        expect(created).toBeDefined();
        testRoundIds.push(created.round_id);
      }

      // Create game results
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
          player_points: 9
        },
        {
          round_id: testRoundIds[1],
          result: 'Player Win',
          banker_cards: [
            { suit: 'Hearts', rank: '6', value: 6 },
            { suit: 'Spades', rank: '3', value: 3 }
          ],
          player_cards: [
            { suit: 'Diamonds', rank: '9', value: 9 },
            { suit: 'Clubs', rank: 'A', value: 1 }
          ],
          banker_points: 9,
          player_points: 0
        }
      ];

      for (const result of testResults) {
        const created = await gameResultDAO.create(result);
        expect(created).toBeDefined();
      }
    }, 15000);
  });

  describe('Basic CRUD Operations', () => {
    test('should find card shoe by ID', async () => {
      const shoe = await cardShoeDAO.findById(testShoeIds[0]);

      expect(shoe).toBeDefined();
      expect(shoe.shoe_id).toBe(testShoeIds[0]);
      expect(shoe.merchant_code).toBe('SHOE_TEST');
      expect(shoe.total_rounds).toBe(45);
      expect(shoe.banker_wins).toBe(20);
      expect(shoe.player_wins).toBe(22);
      expect(shoe.ties).toBe(3);
    }, 10000);

    test('should update card shoe statistics', async () => {
      const gameData = {
        result: 'Banker Win',
        latency: 95,
        has_error: false
      };

      const updated = await cardShoeDAO.updateShoeStats(testShoeIds[0], gameData);
      expect(updated).toBeDefined();
      expect(updated.total_rounds).toBe(46); // Should increment
      expect(updated.banker_wins).toBe(21);  // Should increment
    }, 10000);

    test('should create new card shoe', async () => {
      const newShoe = {
        shoe_id: `${testPrefix}-shoe-new`,
        merchant_code: 'SHOE_TEST',
        table_no: 'SH004',
        total_rounds: 0,
        banker_wins: 0,
        player_wins: 0,
        ties: 0,
        avg_latency: 0,
        error_count: 0,
        is_active: true,
        status: 'active'
      };

      const created = await cardShoeDAO.create(newShoe);
      expect(created).toBeDefined();
      expect(created.shoe_id).toBe(`${testPrefix}-shoe-new`);
      expect(created.is_active).toBe(true);
    }, 10000);
  });

  describe('Analytics and Statistics', () => {
    test('should get shoe statistics', async () => {
      const stats = await cardShoeDAO.getShoeStats(testShoeIds[0]);

      expect(stats).toBeDefined();
      expect(stats.shoe_id).toBe(testShoeIds[0]);
      expect(stats.total_rounds).toBeGreaterThan(0);
      expect(stats.banker_wins).toBeGreaterThanOrEqual(0);
      expect(stats.player_wins).toBeGreaterThanOrEqual(0);
      expect(stats.ties).toBeGreaterThanOrEqual(0);
      expect(typeof stats.banker_win_rate).toBe('string');
      expect(typeof stats.player_win_rate).toBe('string');
      expect(typeof stats.tie_rate).toBe('string');
      expect(typeof stats.avg_latency).toBe('number');
    }, 10000);

    test('should get shoes by merchant with pagination', async () => {
      const result = await cardShoeDAO.getShoesByMerchant('SHOE_TEST', {}, {
        page: 1,
        limit: 10,
        orderBy: 'start_time',
        orderDirection: 'DESC'
      });

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);

      for (const shoe of result.data) {
        expect(shoe.merchant_code).toBe('SHOE_TEST');
      }

      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
    }, 10000);

    test('should get shoe performance analytics', async () => {
      const filters = {
        start_date: new Date(Date.now() - 86400000), // Last 24 hours
        end_date: new Date(),
        merchant_code: 'SHOE_TEST'
      };

      const analytics = await cardShoeDAO.getShoePerformanceAnalytics(filters);

      expect(analytics).toBeDefined();
      expect(typeof analytics.total_shoes).toBe('number');
      expect(typeof analytics.total_rounds).toBe('number');
      expect(typeof analytics.avg_rounds_per_shoe).toBe('number');
      expect(typeof analytics.overall_banker_win_rate).toBe('string');
      expect(typeof analytics.overall_player_win_rate).toBe('string');
      expect(typeof analytics.overall_tie_rate).toBe('string');
      expect(typeof analytics.avg_latency).toBe('number');
      expect(typeof analytics.avg_errors_per_shoe).toBe('number');
      expect(typeof analytics.completion_rate).toBe('string');

      expect(analytics.total_shoes).toBeGreaterThan(0);
    }, 10000);

    test('should get top performing shoes', async () => {
      const options = {
        metric: 'total_rounds',
        limit: 5,
        start_date: new Date(Date.now() - 86400000), // Last 24 hours
        end_date: new Date()
      };

      const topShoes = await cardShoeDAO.getTopPerformingShoes(options);

      expect(Array.isArray(topShoes)).toBe(true);

      for (const shoe of topShoes) {
        expect(shoe).toHaveProperty('shoe_id');
        expect(shoe).toHaveProperty('merchant_code');
        expect(shoe).toHaveProperty('total_rounds');
        expect(shoe).toHaveProperty('performance_score');
        expect(typeof shoe.total_rounds).toBe('number');
        expect(typeof shoe.performance_score).toBe('number');
      }
    }, 10000);

    test('should get shoe win patterns', async () => {
      const filters = {
        start_date: new Date(Date.now() - 86400000), // Last 24 hours
        end_date: new Date(),
        merchant_code: 'SHOE_TEST'
      };

      const patterns = await cardShoeDAO.getShoeWinPatterns(filters);

      expect(Array.isArray(patterns)).toBe(true);

      for (const pattern of patterns) {
        expect(pattern).toHaveProperty('shoe_id');
        expect(pattern).toHaveProperty('win_pattern_score');
        expect(pattern).toHaveProperty('banker_streak_max');
        expect(pattern).toHaveProperty('player_streak_max');
        expect(pattern).toHaveProperty('pattern_volatility');
        expect(typeof pattern.win_pattern_score).toBe('number');
      }
    }, 10000);

    test('should get shoe latency distribution', async () => {
      const filters = {
        start_date: new Date(Date.now() - 86400000), // Last 24 hours
        end_date: new Date(),
        merchant_code: 'SHOE_TEST'
      };

      const distribution = await cardShoeDAO.getShoeLatencyDistribution(filters);

      expect(Array.isArray(distribution)).toBe(true);

      for (const bucket of distribution) {
        expect(bucket).toHaveProperty('latency_range');
        expect(bucket).toHaveProperty('shoe_count');
        expect(bucket).toHaveProperty('percentage');
        expect(typeof bucket.shoe_count).toBe('number');
        expect(typeof bucket.percentage).toBe('string');
      }
    }, 10000);

    test('should get active shoes', async () => {
      const options = {
        merchant_code: 'SHOE_TEST',
        orderBy: 'start_time',
        orderDirection: 'DESC'
      };

      const activeShoes = await cardShoeDAO.getActiveShoes(options);

      expect(Array.isArray(activeShoes)).toBe(true);

      for (const shoe of activeShoes) {
        expect(shoe.is_active).toBe(true);
        expect(shoe.status).toBe('active');
        expect(shoe.merchant_code).toBe('SHOE_TEST');
      }
    }, 10000);

    test('should compare multiple shoes', async () => {
      const comparison = await cardShoeDAO.compareShoes([testShoeIds[0], testShoeIds[1]]);

      expect(comparison).toBeDefined();
      expect(Array.isArray(comparison.shoes)).toBe(true);
      expect(comparison.shoes).toHaveLength(2);

      expect(comparison).toHaveProperty('summary');
      expect(typeof comparison.summary.total_rounds_combined).toBe('number');
      expect(typeof comparison.summary.avg_banker_win_rate).toBe('string');
      expect(typeof comparison.summary.avg_player_win_rate).toBe('string');
      expect(typeof comparison.summary.performance_variance).toBe('number');

      for (const shoe of comparison.shoes) {
        expect(testShoeIds).toContain(shoe.shoe_id);
        expect(shoe).toHaveProperty('performance_metrics');
      }
    }, 10000);

    test('should get shoe trends', async () => {
      const options = {
        groupBy: 'hour',
        start_date: new Date(Date.now() - 86400000), // Last 24 hours
        end_date: new Date(),
        merchant_code: 'SHOE_TEST'
      };

      const trends = await cardShoeDAO.getShoeTrends(options);

      expect(Array.isArray(trends)).toBe(true);

      for (const trend of trends) {
        expect(trend).toHaveProperty('time_period');
        expect(trend).toHaveProperty('shoes_started');
        expect(trend).toHaveProperty('shoes_completed');
        expect(trend).toHaveProperty('total_rounds');
        expect(trend).toHaveProperty('avg_latency');
        expect(typeof trend.shoes_started).toBe('number');
        expect(typeof trend.total_rounds).toBe('number');
      }
    }, 10000);

    test('should get merchant shoe summary', async () => {
      const options = {
        start_date: new Date(Date.now() - 86400000), // Last 24 hours
        end_date: new Date(),
        includeTableBreakdown: true
      };

      const summary = await cardShoeDAO.getMerchantShoeSummary('SHOE_TEST', options);

      expect(summary).toBeDefined();
      expect(typeof summary.total_shoes).toBe('number');
      expect(typeof summary.active_shoes).toBe('number');
      expect(typeof summary.completed_shoes).toBe('number');
      expect(typeof summary.total_rounds).toBe('number');
      expect(typeof summary.avg_latency).toBe('number');
      expect(typeof summary.overall_banker_win_rate).toBe('string');
      expect(typeof summary.overall_player_win_rate).toBe('string');

      expect(summary.total_shoes).toBeGreaterThan(0);

      if (summary.table_breakdown) {
        expect(Array.isArray(summary.table_breakdown)).toBe(true);
      }
    }, 10000);
  });

  describe('Error Handling', () => {
    test('should handle non-existent shoe ID gracefully', async () => {
      const shoe = await cardShoeDAO.findById('non-existent-shoe');
      expect(shoe).toBeNull();
    }, 10000);

    test('should handle invalid merchant code gracefully', async () => {
      const result = await cardShoeDAO.getShoesByMerchant('NON_EXISTENT_MERCHANT');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(result.data).toHaveLength(0);
    }, 10000);

    test('should handle empty date range in analytics', async () => {
      const analytics = await cardShoeDAO.getShoePerformanceAnalytics({
        start_date: new Date(Date.now() + 86400000), // Tomorrow
        end_date: new Date(Date.now() + 172800000)   // Day after tomorrow
      });

      expect(analytics).toBeDefined();
      expect(analytics.total_shoes).toBe(0);
    }, 10000);

    test('should handle invalid shoe IDs in comparison', async () => {
      const comparison = await cardShoeDAO.compareShoes(['invalid-1', 'invalid-2']);
      expect(comparison).toBeDefined();
      expect(comparison.shoes).toHaveLength(0);
    }, 10000);
  });

  describe('Data Validation', () => {
    test('should validate shoe statistics update data', async () => {
      const invalidGameData = {
        result: 'Invalid Result', // Should be one of: Banker Win, Player Win, Tie
        latency: -10, // Negative latency
        has_error: 'not_boolean' // Should be boolean
      };

      await expect(cardShoeDAO.updateShoeStats(testShoeIds[0], invalidGameData))
        .rejects.toThrow();
    }, 10000);

    test('should validate shoe creation data', async () => {
      const invalidShoe = {
        shoe_id: `${testPrefix}-invalid`,
        merchant_code: '', // Empty merchant code
        total_rounds: -5, // Negative rounds
        banker_wins: -1,  // Negative wins
        player_wins: -1,  // Negative wins
        ties: -1          // Negative ties
      };

      await expect(cardShoeDAO.create(invalidShoe))
        .rejects.toThrow();
    }, 10000);
  });

  describe('Performance Requirements', () => {
    test('should execute getShoeStats within 100ms', async () => {
      const startTime = Date.now();
      await cardShoeDAO.getShoeStats(testShoeIds[0]);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);

    test('should execute getActiveShoes within 100ms', async () => {
      const startTime = Date.now();
      await cardShoeDAO.getActiveShoes({ merchant_code: 'SHOE_TEST' });
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);

    test('should execute getMerchantShoeSummary within 100ms', async () => {
      const startTime = Date.now();
      await cardShoeDAO.getMerchantShoeSummary('SHOE_TEST');
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);
  });
});