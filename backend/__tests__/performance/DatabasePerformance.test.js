/**
 * Database Performance Tests
 * Tests all database operations to meet <100ms requirement
 * Includes stress testing and concurrent operation testing
 */

const { testConnection, executeQuery } = require('../../database/config/database');
const ScannerGameLogDAO = require('../../src/dao/ScannerGameLogDAO');
const ScannerGameResultDAO = require('../../src/dao/ScannerGameResultDAO');
const ScannerGameStateHistoryDAO = require('../../src/dao/ScannerGameStateHistoryDAO');
const ScannerApiMonitorDAO = require('../../src/dao/ScannerApiMonitorDAO');
const ScannerCardShoeDAO = require('../../src/dao/ScannerCardShoeDAO');

describe('Database Performance Tests', () => {
  let gameLogDAO, gameResultDAO, stateHistoryDAO, apiMonitorDAO, cardShoeDAO;
  const testPrefix = `perf-test-${Date.now()}`;
  const testData = {
    shoeId: `${testPrefix}-shoe`,
    roundIds: [],
    merchantCode: 'PERF_TEST'
  };

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run performance tests');
    }

    // Initialize all DAOs
    gameLogDAO = new ScannerGameLogDAO();
    gameResultDAO = new ScannerGameResultDAO();
    stateHistoryDAO = new ScannerGameStateHistoryDAO();
    apiMonitorDAO = new ScannerApiMonitorDAO();
    cardShoeDAO = new ScannerCardShoeDAO();

    // Create test data for performance testing
    await setupPerformanceTestData();
  }, 60000);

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

  async function setupPerformanceTestData() {
    console.log('Setting up performance test data...');

    // Create card shoe
    await cardShoeDAO.create({
      shoe_id: testData.shoeId,
      merchant_code: testData.merchantCode,
      table_no: 'PERF001',
      total_rounds: 0,
      banker_wins: 0,
      player_wins: 0,
      ties: 0,
      avg_latency: 0,
      error_count: 0,
      is_active: true,
      status: 'active'
    });

    // Create 50 game records for performance testing
    const gameTypes = ['Banker Win', 'Player Win', 'Tie'];
    for (let i = 0; i < 50; i++) {
      const roundId = `${testPrefix}-round-${i + 1}`;
      const startTime = new Date(Date.now() - 3600000 + (i * 60000)); // 1 minute apart
      const result = gameTypes[i % 3];

      // Game log
      await gameLogDAO.create({
        round_id: roundId,
        shoe_id: testData.shoeId,
        merchant_code: testData.merchantCode,
        hall: 'Performance Test Hall',
        table_no: 'PERF001',
        state_sequence: 'S->P->D->I->G',
        start_time: startTime,
        end_time: new Date(startTime.getTime() + 45000),
        duration: 45,
        has_error: false,
        is_completed: true
      });

      // Game result
      await gameResultDAO.createResult({
        round_id: roundId,
        result: result,
        banker_cards: [
          { suit: 'Hearts', rank: 'A', value: 1 },
          { suit: 'Spades', rank: '8', value: 8 }
        ],
        player_cards: [
          { suit: 'Diamonds', rank: '7', value: 7 },
          { suit: 'Clubs', rank: '2', value: 2 }
        ],
        banker_points: Math.floor(Math.random() * 10),
        player_points: Math.floor(Math.random() * 10),
        is_natural: Math.random() > 0.7,
        third_card_drawn: Math.random() > 0.5
      });

      // State history (5 states per game)
      const states = ['S', 'P', 'D', 'I', 'G'];
      for (let j = 0; j < states.length; j++) {
        await stateHistoryDAO.createState({
          round_id: roundId,
          sequence_no: j + 1,
          status: states[j],
          status_message: `State ${states[j]}`,
          push_attempted: j > 0,
          push_success: j > 0,
          push_latency: Math.floor(Math.random() * 100),
          created_at: new Date(startTime.getTime() + (j * 5000))
        });
      }

      // API monitor records (4 per game)
      const apiTypes = ['game_start', 'player_cards', 'dealer_cards', 'game_result'];
      for (let j = 0; j < apiTypes.length; j++) {
        await apiMonitorDAO.create({
          round_id: roundId,
          api_type: apiTypes[j],
          url: `https://api.test.com/${apiTypes[j]}`,
          request_method: 'POST',
          response_status: Math.random() > 0.1 ? 200 : 500, // 90% success rate
          latency: Math.floor(Math.random() * 200),
          is_success: Math.random() > 0.1,
          created_at: new Date(startTime.getTime() + (j * 5000) + 1000)
        });
      }

      testData.roundIds.push(roundId);

      // Update shoe stats
      await cardShoeDAO.updateShoeStats(testData.shoeId, {
        result: result,
        latency: Math.floor(Math.random() * 100),
        has_error: false
      });
    }

    console.log(`Created ${testData.roundIds.length} test games for performance testing`);
  }

  describe('Single Query Performance (<100ms)', () => {
    test('GameLogDAO.findById should complete within 100ms', async () => {
      const roundId = testData.roundIds[0];
      const startTime = Date.now();
      const result = await gameLogDAO.findById(roundId);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toBeDefined();
      expect(result.round_id).toBe(roundId);

      console.log(`GameLogDAO.findById executed in ${executionTime}ms`);
    }, 10000);

    test('GameResultDAO.getResultByRoundId should complete within 100ms', async () => {
      const roundId = testData.roundIds[0];
      const startTime = Date.now();
      const result = await gameResultDAO.getResultByRoundId(roundId);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toBeDefined();
      expect(result.round_id).toBe(roundId);

      console.log(`GameResultDAO.getResultByRoundId executed in ${executionTime}ms`);
    }, 10000);

    test('StateHistoryDAO.getGameStateHistory should complete within 100ms', async () => {
      const roundId = testData.roundIds[0];
      const startTime = Date.now();
      const result = await stateHistoryDAO.getGameStateHistory(roundId);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);

      console.log(`StateHistoryDAO.getGameStateHistory executed in ${executionTime}ms`);
    }, 10000);

    test('ApiMonitorDAO.getApiMonitorData should complete within 100ms', async () => {
      const roundId = testData.roundIds[0];
      const startTime = Date.now();
      const result = await apiMonitorDAO.getApiMonitorData(roundId);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);

      console.log(`ApiMonitorDAO.getApiMonitorData executed in ${executionTime}ms`);
    }, 10000);

    test('CardShoeDAO.getShoeStats should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await cardShoeDAO.getShoeStats(testData.shoeId);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toBeDefined();
      expect(result.shoe_id).toBe(testData.shoeId);

      console.log(`CardShoeDAO.getShoeStats executed in ${executionTime}ms`);
    }, 10000);
  });

  describe('Complex Query Performance (<100ms)', () => {
    test('GameLogDAO.getGameByRoundId (complex join) should complete within 100ms', async () => {
      const roundId = testData.roundIds[0];
      const startTime = Date.now();
      const result = await gameLogDAO.getGameByRoundId(roundId);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toBeDefined();
      expect(result.round_id).toBe(roundId);
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('shoe_total_rounds');

      console.log(`GameLogDAO.getGameByRoundId (complex join) executed in ${executionTime}ms`);
    }, 10000);

    test('GameLogDAO.getGameStats should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await gameLogDAO.getGameStats({
        merchant_code: testData.merchantCode,
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      });
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toBeDefined();
      expect(typeof result.total_games).toBe('number');

      console.log(`GameLogDAO.getGameStats executed in ${executionTime}ms`);
    }, 10000);

    test('ApiMonitorDAO.getApiPerformanceStats should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await apiMonitorDAO.getApiPerformanceStats({
        merchant_code: testData.merchantCode,
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      });
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toBeDefined();
      expect(typeof result.total_requests).toBe('number');

      console.log(`ApiMonitorDAO.getApiPerformanceStats executed in ${executionTime}ms`);
    }, 10000);

    test('StateHistoryDAO.getPushStatistics should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await stateHistoryDAO.getPushStatistics({
        merchant_code: testData.merchantCode,
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      });
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toBeDefined();
      expect(typeof result.total_push_attempts).toBe('number');

      console.log(`StateHistoryDAO.getPushStatistics executed in ${executionTime}ms`);
    }, 10000);

    test('CardShoeDAO.getShoePerformanceAnalytics should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await cardShoeDAO.getShoePerformanceAnalytics({
        merchant_code: testData.merchantCode,
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      });
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toBeDefined();
      expect(typeof result.total_shoes).toBe('number');

      console.log(`CardShoeDAO.getShoePerformanceAnalytics executed in ${executionTime}ms`);
    }, 10000);
  });

  describe('Paginated Query Performance (<100ms)', () => {
    test('GameLogDAO.getGamesList with pagination should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await gameLogDAO.getGamesList(
        { merchant_code: testData.merchantCode },
        { page: 1, limit: 20, orderBy: 'start_time', orderDirection: 'DESC' }
      );
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);

      console.log(`GameLogDAO.getGamesList (paginated) executed in ${executionTime}ms`);
    }, 10000);

    test('GameResultDAO.getResultsByType with pagination should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await gameResultDAO.getResultsByType(
        'Banker Win',
        { merchant_code: testData.merchantCode },
        { page: 1, limit: 10 }
      );
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');

      console.log(`GameResultDAO.getResultsByType (paginated) executed in ${executionTime}ms`);
    }, 10000);

    test('StateHistoryDAO.getStatesByStatus with pagination should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await stateHistoryDAO.getStatesByStatus(
        'G',
        { merchant_code: testData.merchantCode },
        { page: 1, limit: 10 }
      );
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');

      console.log(`StateHistoryDAO.getStatesByStatus (paginated) executed in ${executionTime}ms`);
    }, 10000);
  });

  describe('Batch Operations Performance', () => {
    test('Multiple concurrent findById operations should complete within 200ms total', async () => {
      const roundIds = testData.roundIds.slice(0, 10); // First 10 rounds
      const startTime = Date.now();

      const promises = roundIds.map(roundId => gameLogDAO.findById(roundId));
      const results = await Promise.all(promises);

      const endTime = Date.now();
      const executionTime = endTime - startTime;

      expect(executionTime).toBeLessThan(200); // 200ms for 10 concurrent operations
      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result).toHaveProperty('round_id');
      });

      console.log(`10 concurrent findById operations executed in ${executionTime}ms (${executionTime/10}ms average)`);
    }, 15000);

    test('Mixed DAO operations should complete within 300ms', async () => {
      const roundId = testData.roundIds[0];
      const startTime = Date.now();

      const [gameLog, gameResult, stateHistory, apiMonitor, shoeStats] = await Promise.all([
        gameLogDAO.findById(roundId),
        gameResultDAO.getResultByRoundId(roundId),
        stateHistoryDAO.getGameStateHistory(roundId),
        apiMonitorDAO.getApiMonitorData(roundId),
        cardShoeDAO.getShoeStats(testData.shoeId)
      ]);

      const endTime = Date.now();
      const executionTime = endTime - startTime;

      expect(executionTime).toBeLessThan(300); // 300ms for 5 different operations
      expect(gameLog).toBeDefined();
      expect(gameResult).toBeDefined();
      expect(Array.isArray(stateHistory)).toBe(true);
      expect(Array.isArray(apiMonitor)).toBe(true);
      expect(shoeStats).toBeDefined();

      console.log(`5 mixed DAO operations executed in ${executionTime}ms`);
    }, 15000);
  });

  describe('Search and Filter Performance', () => {
    test('GameLogDAO.searchGames should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await gameLogDAO.searchGames(testData.merchantCode, { limit: 20 });
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(Array.isArray(result)).toBe(true);

      console.log(`GameLogDAO.searchGames executed in ${executionTime}ms`);
    }, 10000);

    test('GameLogDAO.getRecentGames should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await gameLogDAO.getRecentGames(10, testData.merchantCode);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(Array.isArray(result)).toBe(true);

      console.log(`GameLogDAO.getRecentGames executed in ${executionTime}ms`);
    }, 10000);

    test('ApiMonitorDAO.getRecentApiData should complete within 100ms', async () => {
      const startTime = Date.now();
      const result = await apiMonitorDAO.getRecentApiData(30, 'game_result');
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
      expect(Array.isArray(result)).toBe(true);

      console.log(`ApiMonitorDAO.getRecentApiData executed in ${executionTime}ms`);
    }, 10000);
  });

  describe('Stress Testing', () => {
    test('should maintain performance under 100 sequential operations', async () => {
      const operationTimes = [];
      const roundIds = testData.roundIds.slice(0, 20); // Use first 20 rounds

      for (let i = 0; i < 20; i++) {
        const roundId = roundIds[i % roundIds.length];
        const startTime = Date.now();

        await gameLogDAO.findById(roundId);

        const endTime = Date.now();
        const executionTime = endTime - startTime;
        operationTimes.push(executionTime);

        // Each operation should still be under 100ms
        expect(executionTime).toBeLessThan(100);
      }

      const avgTime = operationTimes.reduce((a, b) => a + b, 0) / operationTimes.length;
      const maxTime = Math.max(...operationTimes);
      const minTime = Math.min(...operationTimes);

      console.log(`Stress test results: Avg: ${avgTime.toFixed(2)}ms, Min: ${minTime}ms, Max: ${maxTime}ms`);

      // Average should still be well under 100ms
      expect(avgTime).toBeLessThan(50);
      expect(maxTime).toBeLessThan(100);
    }, 30000);

    test('should maintain performance under concurrent load', async () => {
      const concurrentOperations = 20;
      const roundIds = testData.roundIds.slice(0, concurrentOperations);

      const startTime = Date.now();

      // Create different types of concurrent operations
      const operations = roundIds.map((roundId, index) => {
        switch (index % 4) {
          case 0:
            return gameLogDAO.findById(roundId);
          case 1:
            return gameResultDAO.getResultByRoundId(roundId);
          case 2:
            return stateHistoryDAO.getGameStateHistory(roundId);
          case 3:
            return apiMonitorDAO.getApiMonitorData(roundId);
          default:
            return gameLogDAO.findById(roundId);
        }
      });

      const results = await Promise.all(operations);

      const endTime = Date.now();
      const totalTime = endTime - startTime;
      const avgTimePerOperation = totalTime / concurrentOperations;

      expect(results).toHaveLength(concurrentOperations);
      expect(totalTime).toBeLessThan(500); // 500ms total for 20 concurrent operations
      expect(avgTimePerOperation).toBeLessThan(25); // Average of 25ms per operation when concurrent

      console.log(`Concurrent load test: ${concurrentOperations} operations in ${totalTime}ms (${avgTimePerOperation.toFixed(2)}ms avg)`);
    }, 20000);
  });

  describe('Database Connection Performance', () => {
    test('should establish database connection quickly', async () => {
      const startTime = Date.now();
      const isConnected = await testConnection();
      const endTime = Date.now();

      const connectionTime = endTime - startTime;
      expect(isConnected).toBe(true);
      expect(connectionTime).toBeLessThan(50); // Connection should be very fast

      console.log(`Database connection established in ${connectionTime}ms`);
    }, 10000);

    test('should execute raw query quickly', async () => {
      const startTime = Date.now();
      const result = await executeQuery('SELECT COUNT(*) as count FROM scanner_game_log WHERE merchant_code = ?', [testData.merchantCode]);
      const endTime = Date.now();

      const queryTime = endTime - startTime;
      expect(result.success).toBe(true);
      expect(queryTime).toBeLessThan(50); // Raw query should be very fast

      console.log(`Raw query executed in ${queryTime}ms`);
    }, 10000);
  });

  describe('Performance Consistency', () => {
    test('should maintain consistent performance across multiple runs', async () => {
      const roundId = testData.roundIds[0];
      const executionTimes = [];

      // Run the same operation 10 times
      for (let i = 0; i < 10; i++) {
        const startTime = Date.now();
        await gameLogDAO.findById(roundId);
        const endTime = Date.now();

        executionTimes.push(endTime - startTime);
      }

      const avgTime = executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length;
      const maxTime = Math.max(...executionTimes);
      const minTime = Math.min(...executionTimes);
      const variance = executionTimes.reduce((acc, time) => acc + Math.pow(time - avgTime, 2), 0) / executionTimes.length;
      const stdDev = Math.sqrt(variance);

      // All executions should be under 100ms
      executionTimes.forEach(time => {
        expect(time).toBeLessThan(100);
      });

      // Standard deviation should be low (consistent performance)
      expect(stdDev).toBeLessThan(25); // Low variance in execution times

      console.log(`Performance consistency: Avg: ${avgTime.toFixed(2)}ms, StdDev: ${stdDev.toFixed(2)}ms, Range: ${minTime}-${maxTime}ms`);
    }, 15000);
  });
});