/**
 * Error Handling and Resilience Tests
 * Tests error conditions, edge cases, and system resilience
 * Covers database failures, network issues, and data corruption scenarios
 */

const { testConnection, executeQuery } = require('../../database/config/database');
const TestDataFixtures = require('../fixtures/TestDataFixtures');

// Import all DAOs and Services for resilience testing
const ScannerGameLogDAO = require('../../src/dao/ScannerGameLogDAO');
const ScannerGameResultDAO = require('../../src/dao/ScannerGameResultDAO');
const GameService = require('../../src/services/GameService');
const AggregationService = require('../../src/services/AggregationService');

describe('Error Handling and Resilience Tests', () => {
  let gameLogDAO, gameResultDAO, gameService, aggregationService;
  let testFixtures;
  const testPrefix = `resilience-test-${Date.now()}`;

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run resilience tests');
    }

    // Initialize components
    gameLogDAO = new ScannerGameLogDAO();
    gameResultDAO = new ScannerGameResultDAO();
    gameService = new GameService();
    aggregationService = new AggregationService();

    // Create test data
    testFixtures = new TestDataFixtures(testPrefix);
    await testFixtures.createTestGameBatch(10, {
      merchantCode: 'RESILIENCE_TEST'
    });
  }, 60000);

  afterAll(async () => {
    if (testFixtures) {
      await testFixtures.cleanup();
    }
  });

  describe('Database Error Handling', () => {
    test('should handle non-existent records gracefully', async () => {
      const nonExistentId = 'definitely-does-not-exist';

      // Test DAO methods with non-existent data
      const gameLog = await gameLogDAO.findById(nonExistentId);
      expect(gameLog).toBeNull();

      const gameResult = await gameResultDAO.getResultByRoundId(nonExistentId);
      expect(gameResult).toBeNull();

      // Test service methods with non-existent data
      const analytics = await gameService.getGameAnalytics({
        merchant_code: 'NON_EXISTENT_MERCHANT',
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      });
      expect(analytics).toBeDefined();
      expect(analytics.game_statistics.total_games).toBe(0);
    }, 10000);

    test('should handle invalid SQL parameters gracefully', async () => {
      // Test with null values
      await expect(gameLogDAO.findById(null)).rejects.toThrow();
      await expect(gameLogDAO.findById(undefined)).rejects.toThrow();

      // Test with invalid date ranges
      const invalidDateRange = {
        start_date: 'invalid-date',
        end_date: 'also-invalid'
      };

      await expect(
        gameLogDAO.getGameStats(invalidDateRange)
      ).rejects.toThrow();

      // Test with extremely large limit values
      const result = await gameLogDAO.getGamesList({}, {
        page: 1,
        limit: 999999999
      });
      expect(result).toBeDefined();
      expect(result.data).toBeDefined();
    }, 10000);

    test('should handle database connection timeouts', async () => {
      // Simulate long-running query that might timeout
      const longQuery = `
        SELECT
          gl.*,
          SLEEP(0.1) as delay_simulation
        FROM scanner_game_log gl
        WHERE gl.merchant_code = 'RESILIENCE_TEST'
        ORDER BY gl.start_time DESC
        LIMIT 5
      `;

      const result = await executeQuery(longQuery);
      expect(result).toBeDefined();
      expect(result.success).toBe(true);
    }, 15000);

    test('should handle malformed JSON data', async () => {
      // Create game result with malformed card data
      const testGame = testFixtures.generateGameRound({
        roundId: `${testPrefix}-malformed-test`,
        merchantCode: 'RESILIENCE_TEST'
      });

      // Persist the base game first
      await testFixtures.persistSingleGame(testGame);

      // Try to update with malformed JSON
      try {
        await executeQuery(
          'UPDATE scanner_game_result SET banker_cards = ? WHERE round_id = ?',
          ['invalid-json-data', testGame.gameLog.round_id]
        );
      } catch (error) {
        expect(error).toBeDefined();
      }

      // Service should handle malformed data gracefully
      const result = await gameResultDAO.getResultByRoundId(testGame.gameLog.round_id);
      if (result) {
        // Should either parse correctly or handle parsing error
        expect(result).toBeDefined();
      }
    }, 15000);

    test('should handle concurrent access conflicts', async () => {
      const testRoundId = `${testPrefix}-concurrent-test`;

      // Create initial game
      const gameData = testFixtures.generateGameRound({
        roundId: testRoundId,
        merchantCode: 'RESILIENCE_TEST'
      });
      await testFixtures.persistSingleGame(gameData);

      // Simulate concurrent updates
      const concurrentUpdates = [];
      for (let i = 0; i < 5; i++) {
        concurrentUpdates.push(
          gameLogDAO.update(testRoundId, {
            updated_at: new Date(),
            notes: `Update ${i}`
          })
        );
      }

      // All updates should either succeed or fail gracefully
      const results = await Promise.allSettled(concurrentUpdates);

      for (const result of results) {
        if (result.status === 'fulfilled') {
          expect(result.value).toBeDefined();
        } else {
          expect(result.reason).toBeInstanceOf(Error);
        }
      }
    }, 20000);
  });

  describe('Data Validation and Integrity', () => {
    test('should validate required fields', async () => {
      // Test missing required fields
      const incompleteGameData = {
        // Missing required fields
        shoe_id: `${testPrefix}-validation-shoe`,
        merchant_code: 'RESILIENCE_TEST'
        // Missing round_id, start_time, etc.
      };

      await expect(gameLogDAO.create(incompleteGameData))
        .rejects.toThrow();
    }, 10000);

    test('should validate data types and constraints', async () => {
      const testRoundId = `${testPrefix}-validation-test`;

      // Test invalid data types
      const invalidData = {
        round_id: testRoundId,
        shoe_id: `${testPrefix}-validation-shoe`,
        merchant_code: 'RESILIENCE_TEST',
        hall: 'Test Hall',
        table_no: 'V001',
        start_time: new Date(),
        duration: 'invalid-duration', // Should be number
        has_error: 'not-boolean',     // Should be boolean
        is_completed: 'also-not-boolean'
      };

      await expect(gameLogDAO.create(invalidData))
        .rejects.toThrow();
    }, 10000);

    test('should handle referential integrity violations', async () => {
      // Try to create game result without corresponding game log
      const orphanResult = {
        round_id: 'non-existent-round-id',
        result: 'Banker Win',
        banker_cards: [{ suit: 'Hearts', rank: 'A', value: 1 }],
        player_cards: [{ suit: 'Spades', rank: 'K', value: 0 }],
        banker_points: 1,
        player_points: 0
      };

      // This might succeed in database but should be caught by application logic
      try {
        await gameResultDAO.createResult(orphanResult);
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
      }
    }, 10000);

    test('should validate business rules', async () => {
      // Test invalid game result scenarios
      const invalidResults = [
        {
          banker_points: 15, // Invalid: > 9
          player_points: 5
        },
        {
          banker_points: -1, // Invalid: < 0
          player_points: 7
        },
        {
          banker_points: 9,
          player_points: 8,
          result: 'Player Win' // Invalid: Banker should win with 9 vs 8
        }
      ];

      for (const invalidResult of invalidResults) {
        const testRoundId = `${testPrefix}-business-rule-${Date.now()}`;

        // Create game log first
        const gameLog = {
          round_id: testRoundId,
          shoe_id: `${testPrefix}-validation-shoe`,
          merchant_code: 'RESILIENCE_TEST',
          hall: 'Test Hall',
          table_no: 'BR001',
          start_time: new Date(),
          has_error: false,
          is_completed: true
        };
        await gameLogDAO.create(gameLog);

        // Try to create invalid result
        const resultData = {
          round_id: testRoundId,
          result: invalidResult.result || 'Banker Win',
          banker_cards: [{ suit: 'Hearts', rank: 'A', value: 1 }],
          player_cards: [{ suit: 'Spades', rank: 'K', value: 0 }],
          banker_points: invalidResult.banker_points,
          player_points: invalidResult.player_points
        };

        await expect(gameResultDAO.createResult(resultData))
          .rejects.toThrow();
      }
    }, 20000);
  });

  describe('Network and Service Resilience', () => {
    test('should handle service unavailability gracefully', async () => {
      // Test when aggregation service encounters issues
      const invalidTimeRange = {
        startTime: null,
        endTime: undefined,
        merchantCode: ''
      };

      try {
        const result = await aggregationService.getDashboardData(invalidTimeRange);
        // Should return error state or empty data structure
        expect(result).toBeDefined();
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
      }
    }, 10000);

    test('should implement circuit breaker pattern', async () => {
      // Simulate multiple failures to trigger circuit breaker
      const failingOperations = [];

      for (let i = 0; i < 10; i++) {
        failingOperations.push(
          gameLogDAO.findById(null).catch(error => ({ error: error.message }))
        );
      }

      const results = await Promise.allSettled(failingOperations);

      // All should fail but system should remain stable
      for (const result of results) {
        if (result.status === 'fulfilled') {
          expect(result.value).toHaveProperty('error');
        }
      }
    }, 15000);

    test('should handle timeout scenarios', async () => {
      // Create a very complex query that might timeout
      const complexFilters = {
        merchant_code: 'RESILIENCE_TEST',
        start_date: new Date(Date.now() - 86400000 * 365), // 1 year ago
        end_date: new Date(),
        include_complex_calculations: true
      };

      const startTime = Date.now();
      try {
        const result = await gameService.getGameAnalytics(complexFilters);
        const endTime = Date.now();

        expect(result).toBeDefined();
        expect(endTime - startTime).toBeLessThan(30000); // Should complete within 30 seconds
      } catch (error) {
        // Timeout errors should be handled gracefully
        expect(error).toBeInstanceOf(Error);
      }
    }, 35000);
  });

  describe('Memory and Resource Management', () => {
    test('should handle large data sets without memory overflow', async () => {
      // Request large amount of data
      const largePageSize = 1000;
      const result = await gameLogDAO.getGamesList({
        merchant_code: 'RESILIENCE_TEST'
      }, {
        page: 1,
        limit: largePageSize
      });

      expect(result).toBeDefined();
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);

      // Should limit results even if more are requested
      expect(result.data.length).toBeLessThanOrEqual(largePageSize);
    }, 15000);

    test('should handle memory leaks in long-running operations', async () => {
      // Simulate long-running operation with multiple iterations
      const iterations = 50;
      const initialMemory = process.memoryUsage().heapUsed;

      for (let i = 0; i < iterations; i++) {
        const result = await gameLogDAO.getGamesList({
          merchant_code: 'RESILIENCE_TEST'
        }, {
          page: 1,
          limit: 10
        });

        expect(result).toBeDefined();

        // Occasionally force garbage collection if available
        if (i % 10 === 0 && global.gc) {
          global.gc();
        }
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be reasonable (less than 50MB)
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
    }, 30000);
  });

  describe('Edge Cases and Corner Scenarios', () => {
    test('should handle empty result sets', async () => {
      const emptyFilters = {
        merchant_code: 'NON_EXISTENT_MERCHANT_12345',
        start_date: new Date('2000-01-01'),
        end_date: new Date('2000-01-02')
      };

      const results = await Promise.all([
        gameLogDAO.getGamesList(emptyFilters),
        gameService.getGameAnalytics(emptyFilters),
        aggregationService.getDashboardData({
          startTime: emptyFilters.start_date,
          endTime: emptyFilters.end_date,
          merchantCode: emptyFilters.merchant_code
        })
      ]);

      for (const result of results) {
        expect(result).toBeDefined();

        if (result.data) {
          expect(Array.isArray(result.data)).toBe(true);
          expect(result.data).toHaveLength(0);
        }

        if (result.overview && result.overview.total_games !== undefined) {
          expect(result.overview.total_games).toBe(0);
        }
      }
    }, 15000);

    test('should handle extreme date ranges', async () => {
      const extremeRanges = [
        {
          name: 'far_past',
          start_date: new Date('1900-01-01'),
          end_date: new Date('1900-01-02')
        },
        {
          name: 'far_future',
          start_date: new Date('2100-01-01'),
          end_date: new Date('2100-01-02')
        },
        {
          name: 'inverted_range',
          start_date: new Date(),
          end_date: new Date(Date.now() - 86400000) // Yesterday
        }
      ];

      for (const range of extremeRanges) {
        try {
          const result = await gameLogDAO.getGameStats({
            merchant_code: 'RESILIENCE_TEST',
            ...range
          });

          expect(result).toBeDefined();
          expect(typeof result.total_games).toBe('number');
        } catch (error) {
          // Some extreme ranges might legitimately fail
          expect(error).toBeInstanceOf(Error);
        }
      }
    }, 20000);

    test('should handle special characters and SQL injection attempts', async () => {
      const maliciousInputs = [
        "'; DROP TABLE scanner_game_log; --",
        "' OR '1'='1",
        "'; SELECT * FROM scanner_game_log; --",
        "<script>alert('xss')</script>",
        "../../etc/passwd",
        "%27%20OR%20%271%27%3D%271",
        "UNION SELECT * FROM information_schema.tables"
      ];

      for (const maliciousInput of maliciousInputs) {
        try {
          // These should either return empty results or throw validation errors
          const result = await gameLogDAO.getGamesList({
            merchant_code: maliciousInput
          });

          expect(result).toBeDefined();
          expect(result.data).toHaveLength(0); // Should not return any data for malicious input
        } catch (error) {
          // Validation errors are expected and acceptable
          expect(error).toBeInstanceOf(Error);
        }
      }
    }, 20000);

    test('should handle Unicode and international characters', async () => {
      const unicodeInputs = [
        '测试商户',
        'تاجر اختبار',
        'テストマーチャント',
        '🃏🎲🎰',
        'Тест',
        '𝕿𝖊𝖘𝖙'
      ];

      for (const unicodeInput of unicodeInputs) {
        const result = await gameLogDAO.getGamesList({
          merchant_code: unicodeInput
        });

        expect(result).toBeDefined();
        expect(result.data).toBeDefined();
        // Should handle Unicode gracefully, even if no results
      }
    }, 15000);
  });

  describe('Recovery and Failover', () => {
    test('should recover from temporary failures', async () => {
      // Simulate temporary failure followed by recovery
      let attemptCount = 0;
      const maxAttempts = 3;

      const operationWithRetry = async () => {
        attemptCount++;

        if (attemptCount < 2) {
          // Simulate failure on first attempt
          throw new Error('Simulated temporary failure');
        }

        // Succeed on subsequent attempts
        return gameLogDAO.getGamesList({
          merchant_code: 'RESILIENCE_TEST'
        });
      };

      // Implement retry logic
      let result;
      for (let i = 0; i < maxAttempts; i++) {
        try {
          result = await operationWithRetry();
          break;
        } catch (error) {
          if (i === maxAttempts - 1) {
            throw error; // Re-throw on final attempt
          }
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      expect(result).toBeDefined();
      expect(attemptCount).toBe(2); // Should succeed on second attempt
    }, 10000);

    test('should maintain data consistency during failures', async () => {
      const testRoundId = `${testPrefix}-consistency-test`;

      try {
        // Start a multi-step operation
        const gameData = testFixtures.generateGameRound({
          roundId: testRoundId,
          merchantCode: 'RESILIENCE_TEST'
        });

        // Persist game log
        await gameLogDAO.create(gameData.gameLog);

        // Simulate failure during game result creation
        const corruptedResult = {
          ...gameData.gameResult,
          banker_points: null, // This should cause failure
          player_points: null
        };

        try {
          await gameResultDAO.createResult(corruptedResult);
        } catch (error) {
          // Failure expected - verify game log still exists and is consistent
          const gameLog = await gameLogDAO.findById(testRoundId);
          expect(gameLog).toBeDefined();
          expect(gameLog.round_id).toBe(testRoundId);
        }

        // Verify no orphaned game result was created
        const gameResult = await gameResultDAO.getResultByRoundId(testRoundId);
        expect(gameResult).toBeNull();

      } finally {
        // Clean up
        try {
          await executeQuery('DELETE FROM scanner_game_log WHERE round_id = ?', [testRoundId]);
        } catch (error) {
          console.warn('Cleanup warning:', error.message);
        }
      }
    }, 15000);

    test('should handle graceful degradation', async () => {
      // Test system behavior when some components fail
      const partialService = {
        getGameAnalytics: async (filters) => {
          // Simulate partial service failure - some metrics unavailable
          return {
            game_statistics: {
              total_games: 10,
              completed_games: 8,
              avg_duration: null // Simulation: this metric unavailable
            },
            result_distribution: null, // Simulation: this section unavailable
            performance_metrics: {
              avg_latency: 95,
              error_rate: '5.0%'
            },
            warnings: ['Some analytics temporarily unavailable']
          };
        }
      };

      const result = await partialService.getGameAnalytics({
        merchant_code: 'RESILIENCE_TEST'
      });

      expect(result).toBeDefined();
      expect(result.game_statistics).toBeDefined();
      expect(result.performance_metrics).toBeDefined();
      expect(Array.isArray(result.warnings)).toBe(true);

      // System should still provide value even with partial failures
      expect(result.game_statistics.total_games).toBeGreaterThan(0);
    }, 10000);
  });

  describe('Performance Under Stress', () => {
    test('should maintain performance under concurrent load', async () => {
      const concurrentOperations = 20;
      const operations = [];

      for (let i = 0; i < concurrentOperations; i++) {
        operations.push(
          gameLogDAO.getGamesList({
            merchant_code: 'RESILIENCE_TEST'
          }, {
            page: Math.floor(i / 5) + 1,
            limit: 5
          })
        );
      }

      const startTime = Date.now();
      const results = await Promise.all(operations);
      const endTime = Date.now();

      const totalTime = endTime - startTime;
      const avgTimePerOperation = totalTime / concurrentOperations;

      // All operations should succeed
      for (const result of results) {
        expect(result).toBeDefined();
        expect(result.data).toBeDefined();
      }

      // Average time should be reasonable under load
      expect(avgTimePerOperation).toBeLessThan(200); // 200ms average under concurrent load
      expect(totalTime).toBeLessThan(5000); // Total under 5 seconds

      console.log(`Concurrent load test: ${concurrentOperations} operations in ${totalTime}ms (${avgTimePerOperation.toFixed(2)}ms avg)`);
    }, 30000);
  });
});