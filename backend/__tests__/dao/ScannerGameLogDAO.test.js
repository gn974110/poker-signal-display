/**
 * ScannerGameLogDAO Tests
 * Integration tests for the ScannerGameLogDAO complex operations
 * Tests all business logic and complex query functionality
 */

const ScannerGameLogDAO = require('../../src/dao/ScannerGameLogDAO');
const ScannerGameResultDAO = require('../../src/dao/ScannerGameResultDAO');
const ScannerCardShoeDAO = require('../../src/dao/ScannerCardShoeDAO');
const { testConnection, executeQuery } = require('../../database/config/database');

describe('ScannerGameLogDAO Integration Tests', () => {
  let gameLogDAO;
  let gameResultDAO;
  let cardShoeDAO;
  const testPrefix = `integration-test-${Date.now()}`;
  const testRoundIds = [];
  const testShoeId = `${testPrefix}-shoe`;

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }

    gameLogDAO = new ScannerGameLogDAO();
    gameResultDAO = new ScannerGameResultDAO();
    cardShoeDAO = new ScannerCardShoeDAO();
  });

  afterAll(async () => {
    // Clean up all test data
    try {
      await executeQuery('DELETE FROM scanner_game_result WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_state_history WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_card_shoe WHERE shoe_id LIKE ?', [`${testPrefix}%`]);
    } catch (error) {
      console.warn('Cleanup warning:', error.message);
    }
  });

  describe('Setup Test Data', () => {
    test('should create test game log records', async () => {
      const testGames = [
        {
          round_id: `${testPrefix}-round-1`,
          shoe_id: testShoeId,
          merchant_code: 'INT_TEST',
          hall: 'Integration Hall',
          table_no: 'IT001',
          state_sequence: 'S->P->D->I->G',
          start_time: new Date(Date.now() - 3600000), // 1 hour ago
          end_time: new Date(Date.now() - 3580000),
          duration: 1200,
          has_error: false,
          is_completed: true
        },
        {
          round_id: `${testPrefix}-round-2`,
          shoe_id: testShoeId,
          merchant_code: 'INT_TEST',
          hall: 'Integration Hall',
          table_no: 'IT001',
          state_sequence: 'S->P->D->I->G',
          start_time: new Date(Date.now() - 3000000), // 50 minutes ago
          end_time: new Date(Date.now() - 2980000),
          duration: 1100,
          has_error: true,
          error_message: 'Test error for integration',
          is_completed: true
        },
        {
          round_id: `${testPrefix}-round-3`,
          shoe_id: testShoeId,
          merchant_code: 'INT_TEST',
          hall: 'Integration Hall',
          table_no: 'IT002',
          state_sequence: 'S->P->D',
          start_time: new Date(Date.now() - 1800000), // 30 minutes ago
          has_error: false,
          is_completed: false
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
          round_id: `${testPrefix}-round-1`,
          result: 'Banker Win',
          banker_cards: [
            { suit: 'Hearts', rank: 'A', value: 1 },
            { suit: 'Spades', rank: '8', value: 8 }
          ],
          player_cards: [
            { suit: 'Diamonds', rank: '5', value: 5 },
            { suit: 'Clubs', rank: '3', value: 3 }
          ],
          banker_points: 9,
          player_points: 8
        },
        {
          round_id: `${testPrefix}-round-2`,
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

    test('should create test card shoe', async () => {
      const shoeData = {
        shoe_id: testShoeId,
        merchant_code: 'INT_TEST',
        total_rounds: 2,
        banker_wins: 1,
        player_wins: 1,
        ties: 0,
        avg_latency: 1150,
        error_count: 1
      };

      const created = await cardShoeDAO.create(shoeData);
      expect(created).toBeDefined();
      expect(created.shoe_id).toBe(testShoeId);
    }, 10000);
  });

  describe('Complex Query Operations', () => {
    test('should get complete game information by round ID', async () => {
      const gameDetails = await gameLogDAO.getGameByRoundId(`${testPrefix}-round-1`);

      expect(gameDetails).toBeDefined();
      expect(gameDetails.round_id).toBe(`${testPrefix}-round-1`);
      expect(gameDetails.result).toBe('Banker Win');
      expect(gameDetails.banker_points).toBe(9);
      expect(gameDetails.player_points).toBe(8);
      expect(gameDetails.shoe_total_rounds).toBe(2);
      expect(gameDetails.shoe_banker_wins).toBe(1);
    }, 10000);

    test('should get games list with filtering and pagination', async () => {
      const filters = {
        merchant_code: 'INT_TEST',
        hall: 'Integration Hall'
      };

      const pagination = {
        page: 1,
        limit: 10,
        orderBy: 'start_time',
        orderDirection: 'DESC'
      };

      const result = await gameLogDAO.getGamesList(filters, pagination);

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);

      // Check that all results match filters
      for (const game of result.data) {
        expect(game.merchant_code).toBe('INT_TEST');
        expect(game.hall).toBe('Integration Hall');
      }

      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
    }, 10000);

    test('should get game statistics', async () => {
      const dateRange = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'INT_TEST'
      };

      const stats = await gameLogDAO.getGameStats(dateRange);

      expect(stats).toBeDefined();
      expect(typeof stats.total_games).toBe('number');
      expect(typeof stats.games_with_errors).toBe('number');
      expect(typeof stats.banker_wins).toBe('number');
      expect(typeof stats.player_wins).toBe('number');
      expect(typeof stats.avg_duration).toBe('number');
      expect(typeof stats.error_rate).toBe('string');
      expect(typeof stats.banker_win_rate).toBe('string');

      expect(stats.total_games).toBeGreaterThan(0);
    }, 10000);

    test('should get result types', async () => {
      const resultTypes = await gameLogDAO.getResultTypes();

      expect(Array.isArray(resultTypes)).toBe(true);
      expect(resultTypes.length).toBeGreaterThan(0);
      expect(resultTypes).toContain('Banker Win');
      expect(resultTypes).toContain('Player Win');
    }, 10000);

    test('should get games by shoe', async () => {
      const gamesInShoe = await gameLogDAO.getGamesByShoe(testShoeId, {
        includeResults: true,
        orderBy: 'start_time',
        orderDirection: 'ASC'
      });

      expect(Array.isArray(gamesInShoe)).toBe(true);
      expect(gamesInShoe.length).toBeGreaterThan(0);

      for (const game of gamesInShoe) {
        expect(game.shoe_id).toBe(testShoeId);
        if (game.result) {
          expect(['Banker Win', 'Player Win', 'Tie']).toContain(game.result);
        }
      }
    }, 10000);

    test('should get incomplete games', async () => {
      const incompleteGames = await gameLogDAO.getIncompleteGames(60); // 60 minutes timeout

      expect(Array.isArray(incompleteGames)).toBe(true);

      // Find our test incomplete game
      const testIncompleteGame = incompleteGames.find(
        game => game.round_id === `${testPrefix}-round-3`
      );

      expect(testIncompleteGame).toBeDefined();
      expect(testIncompleteGame.is_completed).toBe(false);
    }, 10000);

    test('should mark game as completed', async () => {
      const completionData = {
        end_time: new Date(),
        is_completed: true
      };

      const updated = await gameLogDAO.markGameCompleted(`${testPrefix}-round-3`, completionData);

      expect(updated).toBeDefined();
      expect(updated.is_completed).toBe(true);
      expect(updated.end_time).toBeDefined();
      expect(updated.duration).toBeGreaterThan(0);
    }, 10000);

    test('should get games with errors', async () => {
      const result = await gameLogDAO.getGamesWithErrors(
        { merchant_code: 'INT_TEST' },
        { page: 1, limit: 10 }
      );

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);

      // All returned games should have errors
      for (const game of result.data) {
        expect(game.has_error).toBe(true);
      }
    }, 10000);

    test('should get recent games', async () => {
      const recentGames = await gameLogDAO.getRecentGames(5, 'INT_TEST');

      expect(Array.isArray(recentGames)).toBe(true);
      expect(recentGames.length).toBeGreaterThan(0);

      for (const game of recentGames) {
        expect(game.merchant_code).toBe('INT_TEST');
        expect(game).toHaveProperty('round_id');
        expect(game).toHaveProperty('start_time');
      }
    }, 10000);

    test('should get game count by merchant and hall', async () => {
      const dateRange = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date()
      };

      const counts = await gameLogDAO.getGameCountByMerchantHall(dateRange);

      expect(Array.isArray(counts)).toBe(true);
      expect(counts.length).toBeGreaterThan(0);

      for (const count of counts) {
        expect(count).toHaveProperty('merchant_code');
        expect(count).toHaveProperty('hall');
        expect(count).toHaveProperty('game_count');
        expect(count).toHaveProperty('error_count');
        expect(count).toHaveProperty('completed_count');
        expect(typeof count.game_count).toBe('number');
      }
    }, 10000);

    test('should get game duration statistics', async () => {
      const durationStats = await gameLogDAO.getGameDurationStats({
        merchant_code: 'INT_TEST'
      });

      expect(durationStats).toBeDefined();
      expect(typeof durationStats.total_games).toBe('number');
      expect(typeof durationStats.avg_duration).toBe('number');
      expect(typeof durationStats.min_duration).toBe('number');
      expect(typeof durationStats.max_duration).toBe('number');

      expect(durationStats.total_games).toBeGreaterThan(0);
    }, 10000);

    test('should get game trends', async () => {
      const trends = await gameLogDAO.getGameTrends({
        groupBy: 'hour',
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        merchant_code: 'INT_TEST'
      });

      expect(Array.isArray(trends)).toBe(true);

      for (const trend of trends) {
        expect(trend).toHaveProperty('time_period');
        expect(trend).toHaveProperty('game_count');
        expect(trend).toHaveProperty('error_count');
        expect(trend).toHaveProperty('completed_count');
        expect(typeof trend.game_count).toBe('number');
      }
    }, 10000);

    test('should search games by text criteria', async () => {
      const searchResults = await gameLogDAO.searchGames('INT_TEST', { limit: 10 });

      expect(Array.isArray(searchResults)).toBe(true);
      expect(searchResults.length).toBeGreaterThan(0);

      // All results should contain the search term in some field
      for (const game of searchResults) {
        const containsSearchTerm =
          game.round_id.includes('INT_TEST') ||
          game.merchant_code.includes('INT_TEST') ||
          game.hall.includes('INT_TEST');
        expect(containsSearchTerm).toBe(true);
      }
    }, 10000);

    test('should get performance metrics', async () => {
      const metrics = await gameLogDAO.getPerformanceMetrics({ hours: 24 });

      expect(metrics).toBeDefined();
      expect(typeof metrics.total_games).toBe('number');
      expect(typeof metrics.error_games).toBe('number');
      expect(typeof metrics.incomplete_games).toBe('number');
      expect(typeof metrics.avg_duration).toBe('number');
      expect(typeof metrics.active_merchants).toBe('number');
      expect(typeof metrics.error_rate).toBe('string');
      expect(typeof metrics.completion_rate).toBe('string');

      expect(metrics.total_games).toBeGreaterThan(0);
    }, 10000);
  });

  describe('Error Handling in Complex Operations', () => {
    test('should handle non-existent round ID gracefully', async () => {
      const result = await gameLogDAO.getGameByRoundId('non-existent-round');
      expect(result).toBeNull();
    }, 10000);

    test('should handle empty results for filters', async () => {
      const result = await gameLogDAO.getGamesList({
        merchant_code: 'NON_EXISTENT_MERCHANT'
      });

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(result.data).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    }, 10000);

    test('should handle invalid search terms gracefully', async () => {
      const results = await gameLogDAO.searchGames('DEFINITELY_NOT_FOUND_TERM');
      expect(Array.isArray(results)).toBe(true);
      expect(results).toHaveLength(0);
    }, 10000);
  });

  describe('Data Consistency Validation', () => {
    test('should maintain referential integrity in complex queries', async () => {
      const gameDetails = await gameLogDAO.getGameByRoundId(`${testPrefix}-round-1`);

      // Verify that the joined data is consistent
      expect(gameDetails.round_id).toBe(`${testPrefix}-round-1`);
      expect(gameDetails.shoe_id).toBe(testShoeId);
      expect(gameDetails.result).toBe('Banker Win');

      // Cross-verify with direct queries
      const directGameLog = await gameLogDAO.findById(`${testPrefix}-round-1`);
      const directGameResult = await gameResultDAO.findById(`${testPrefix}-round-1`);
      const directCardShoe = await cardShoeDAO.findById(testShoeId);

      expect(gameDetails.merchant_code).toBe(directGameLog.merchant_code);
      expect(gameDetails.result).toBe(directGameResult.result);
      expect(gameDetails.shoe_total_rounds).toBe(directCardShoe.total_rounds);
    }, 15000);
  });
});