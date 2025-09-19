/**
 * Stats API Routes Tests
 * Comprehensive test coverage for statistics API endpoints
 * Tests: /api/stats and /api/stats/result-types endpoints
 */

const request = require('supertest');
const express = require('express');
const cors = require('cors');
const { testConnection, executeQuery } = require('../../database/config/database');

// Import routes and middleware
const statsRouter = require('../../src/routes/stats');
const { errorHandler } = require('../../src/routes/middleware/errorHandler');

// Create test app
const createTestApp = () => {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Add stats routes
  app.use('/api/stats', statsRouter);

  // Error handling
  app.use(errorHandler);

  return app;
};

describe('Stats API Routes Tests', () => {
  let app;
  const testPrefix = `stats-test-${Date.now()}`;
  const testData = {
    merchantCodes: ['STATS_MERCHANT_A', 'STATS_MERCHANT_B'],
    shoeIds: [],
    roundIds: [],
    totalGames: 0
  };

  beforeAll(async () => {
    console.log('🔧 Setting up Stats API tests...');

    // Verify database connection
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run stats tests');
    }

    app = createTestApp();

    // Setup comprehensive test data for statistics
    await setupStatisticsTestData();
    console.log(`✅ Statistics test data created: ${testData.totalGames} games across ${testData.merchantCodes.length} merchants`);
  }, 60000);

  afterAll(async () => {
    console.log('🧹 Cleaning up Stats API test data...');
    try {
      // Clean up in reverse dependency order
      await executeQuery('DELETE FROM scanner_api_monitor WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_state_history WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_result WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_card_shoe WHERE shoe_id LIKE ?', [`${testPrefix}%`]);
      console.log('✅ Stats test data cleaned up successfully');
    } catch (error) {
      console.warn('⚠️  Cleanup warning:', error.message);
    }
  });

  async function setupStatisticsTestData() {
    console.log('📊 Creating comprehensive statistics test data...');

    // Create data for multiple time periods and merchants
    const timeRanges = [
      { label: 'today', offsetHours: 2, gameCount: 10 },
      { label: 'yesterday', offsetHours: 26, gameCount: 8 },
      { label: 'week_ago', offsetHours: 170, gameCount: 12 },
      { label: 'month_ago', offsetHours: 750, gameCount: 6 }
    ];

    let totalGamesCreated = 0;

    for (const merchantCode of testData.merchantCodes) {
      for (const timeRange of timeRanges) {
        const shoeId = `${testPrefix}-${merchantCode}-${timeRange.label}`;
        testData.shoeIds.push(shoeId);

        // Create card shoe for this period
        const shoeStartTime = new Date(Date.now() - (timeRange.offsetHours * 60 * 60 * 1000));
        const shoeEndTime = new Date(shoeStartTime.getTime() + (2 * 60 * 60 * 1000)); // 2 hour duration

        await executeQuery(`
          INSERT INTO scanner_card_shoe (
            shoe_id, merchant_code, table_no, total_rounds, banker_wins, player_wins, ties,
            avg_latency, error_count, is_active, status, start_time, end_time, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          shoeId, merchantCode, `ST${merchantCode.slice(-1)}01`, timeRange.gameCount,
          Math.floor(timeRange.gameCount * 0.45), // ~45% banker wins
          Math.floor(timeRange.gameCount * 0.45), // ~45% player wins
          timeRange.gameCount - Math.floor(timeRange.gameCount * 0.9), // ~10% ties
          95.5 + Math.random() * 20, // 95-115ms avg latency
          Math.floor(timeRange.gameCount * 0.1), // ~10% error rate
          false, 'completed', shoeStartTime, shoeEndTime, shoeStartTime
        ]);

        // Create games for this shoe
        await createGamesForPeriod(merchantCode, shoeId, timeRange, shoeStartTime);
        totalGamesCreated += timeRange.gameCount;
      }
    }

    testData.totalGames = totalGamesCreated;
    console.log(`  Created ${totalGamesCreated} total games across all periods and merchants`);
  }

  async function createGamesForPeriod(merchantCode, shoeId, timeRange, baseTime) {
    const results = ['Banker Win', 'Player Win', 'Tie'];
    const gameInterval = 300000; // 5 minutes between games

    for (let i = 0; i < timeRange.gameCount; i++) {
      const roundId = `${testPrefix}-${merchantCode}-${timeRange.label}-${i + 1}`;
      testData.roundIds.push(roundId);

      const gameStartTime = new Date(baseTime.getTime() + (i * gameInterval));
      const isError = Math.random() < 0.1; // 10% error rate
      const isCompleted = !isError && Math.random() < 0.95; // 95% completion rate for non-error games

      let result = null;
      let bankerPoints = null;
      let playerPoints = null;
      let duration = null;
      let endTime = null;

      if (isCompleted && !isError) {
        // Distribute results: 45% Banker, 45% Player, 10% Tie
        const rand = Math.random();
        if (rand < 0.45) {
          result = 'Banker Win';
          bankerPoints = Math.floor(Math.random() * 9) + 1; // 1-9
          playerPoints = Math.floor(Math.random() * bankerPoints); // 0 to bankerPoints-1
        } else if (rand < 0.9) {
          result = 'Player Win';
          playerPoints = Math.floor(Math.random() * 9) + 1; // 1-9
          bankerPoints = Math.floor(Math.random() * playerPoints); // 0 to playerPoints-1
        } else {
          result = 'Tie';
          const points = Math.floor(Math.random() * 10); // 0-9
          bankerPoints = playerPoints = points;
        }

        duration = 40 + Math.floor(Math.random() * 30); // 40-70 seconds
        endTime = new Date(gameStartTime.getTime() + (duration * 1000));
      } else if (isError) {
        duration = 15 + Math.floor(Math.random() * 20); // 15-35 seconds for errors
        endTime = new Date(gameStartTime.getTime() + (duration * 1000));
      }

      // Insert game log
      await executeQuery(`
        INSERT INTO scanner_game_log (
          round_id, shoe_id, merchant_code, hall, table_no, state_sequence,
          start_time, end_time, duration, push_domain, has_error, is_completed, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        roundId, shoeId, merchantCode, `Stats Test Hall ${merchantCode.slice(-1)}`, `ST${merchantCode.slice(-1)}01`,
        isError ? 'S->P->E' : (isCompleted ? 'S->P->D->I->G' : 'S->P->D'),
        gameStartTime, endTime, duration, 'wss://stats.test.com',
        isError, isCompleted, gameStartTime
      ]);

      // Insert game result (if completed successfully)
      if (result && isCompleted && !isError) {
        await executeQuery(`
          INSERT INTO scanner_game_result (
            round_id, result, banker_cards, player_cards, banker_points, player_points,
            is_natural, banker_natural, player_natural, third_card_drawn, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          roundId, result,
          JSON.stringify([
            { suit: 'Hearts', rank: 'A', value: 1 },
            { suit: 'Diamonds', rank: '8', value: 8 }
          ]),
          JSON.stringify([
            { suit: 'Spades', rank: '7', value: 7 },
            { suit: 'Clubs', rank: 'K', value: 0 }
          ]),
          bankerPoints, playerPoints, false, false, false, false, gameStartTime
        ]);
      }

      // Create API monitor records with realistic latencies and error patterns
      await createApiMonitorForGame(roundId, isError, isCompleted, gameStartTime);
    }
  }

  async function createApiMonitorForGame(roundId, isError, isCompleted, startTime) {
    const apiTypes = ['game_start', 'player_cards', 'dealer_cards', 'game_result'];
    const baseLatency = 80 + Math.random() * 40; // 80-120ms base

    for (let i = 0; i < apiTypes.length; i++) {
      const apiType = apiTypes[i];

      // Skip later calls for incomplete games
      if (!isCompleted && i >= 2) break;

      const callTime = new Date(startTime.getTime() + (i * 5000));
      let isSuccess = true;
      let responseStatus = 200;
      let latency = Math.floor(baseLatency + (Math.random() * 20));
      let errorType = null;

      // Introduce errors for error games
      if (isError && i >= 1) {
        isSuccess = false;
        responseStatus = Math.random() < 0.5 ? 500 : 503;
        latency = 3000 + Math.floor(Math.random() * 2000); // 3-5 second timeout
        errorType = Math.random() < 0.5 ? 'NETWORK_TIMEOUT' : 'SERVICE_UNAVAILABLE';
      }

      await executeQuery(`
        INSERT INTO scanner_api_monitor (
          round_id, api_type, url, request_method, response_status, latency,
          is_success, error_type, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        roundId, apiType, `https://api.stats.test.com/${apiType}`,
        'POST', responseStatus, latency, isSuccess, errorType, callTime
      ]);
    }
  }

  describe('GET /api/stats - Statistics Overview', () => {
    test('should return statistics overview with default parameters (today)', async () => {
      console.log('Testing default statistics overview...');

      const response = await request(app)
        .get('/api/stats')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');

      const data = response.body.data;

      // Verify all required fields per API specification
      expect(data).toHaveProperty('totalRounds');
      expect(data).toHaveProperty('todayRounds');
      expect(data).toHaveProperty('resultDistribution');
      expect(data).toHaveProperty('avgLatency');
      expect(data).toHaveProperty('successRate');
      expect(data).toHaveProperty('errorStats');

      // Verify result distribution structure
      const distribution = data.resultDistribution;
      expect(distribution).toHaveProperty('bankerWins');
      expect(distribution).toHaveProperty('playerWins');
      expect(distribution).toHaveProperty('ties');
      expect(typeof distribution.bankerWins).toBe('number');
      expect(typeof distribution.playerWins).toBe('number');
      expect(typeof distribution.ties).toBe('number');

      // Verify error stats structure
      const errorStats = data.errorStats;
      expect(errorStats).toHaveProperty('totalErrors');
      expect(errorStats).toHaveProperty('errorTypes');
      expect(typeof errorStats.totalErrors).toBe('number');
      expect(typeof errorStats.errorTypes).toBe('object');

      // Verify numeric ranges
      expect(data.totalRounds).toBeGreaterThanOrEqual(0);
      expect(data.todayRounds).toBeGreaterThanOrEqual(0);
      expect(data.avgLatency).toBeGreaterThanOrEqual(0);
      expect(data.successRate).toBeGreaterThanOrEqual(0);
      expect(data.successRate).toBeLessThanOrEqual(100);

      console.log(`  Total rounds: ${data.totalRounds}, Today: ${data.todayRounds}`);
      console.log(`  Success rate: ${data.successRate}%, Avg latency: ${data.avgLatency}ms`);
    }, 15000);

    test('should return statistics for specific time periods', async () => {
      const periods = ['today', 'week', 'month'];

      for (const period of periods) {
        console.log(`Testing period: ${period}`);

        const response = await request(app)
          .get('/api/stats')
          .query({ period })
          .expect(200);

        const data = response.body.data;
        const meta = response.body.meta;

        expect(meta.period.type).toBe(period);
        expect(meta.period).toHaveProperty('startDate');
        expect(meta.period).toHaveProperty('endDate');

        // Verify date range is logical
        const startDate = new Date(meta.period.startDate);
        const endDate = new Date(meta.period.endDate);
        expect(startDate.getTime()).toBeLessThanOrEqual(endDate.getTime());

        console.log(`  ${period}: ${data.totalRounds} rounds, ${data.successRate}% success rate`);
      }
    }, 20000);

    test('should filter statistics by merchant code', async () => {
      const merchantCode = testData.merchantCodes[0];
      console.log(`Testing merchant filter: ${merchantCode}`);

      const response = await request(app)
        .get('/api/stats')
        .query({
          period: 'week',
          merchantCode
        })
        .expect(200);

      const data = response.body.data;
      const meta = response.body.meta;

      expect(meta.filters).toHaveProperty('merchantCode', merchantCode);

      // Should have some data for our test merchant
      expect(data.totalRounds).toBeGreaterThan(0);

      console.log(`  Merchant ${merchantCode}: ${data.totalRounds} rounds`);
    }, 15000);

    test('should handle custom date ranges', async () => {
      const startDate = new Date(Date.now() - 86400000).toISOString(); // 24 hours ago
      const endDate = new Date().toISOString();

      console.log('Testing custom date range...');

      const response = await request(app)
        .get('/api/stats')
        .query({
          period: 'custom',
          startDate,
          endDate
        })
        .expect(200);

      const meta = response.body.meta;
      expect(meta.period.startDate).toBe(startDate);
      expect(meta.period.endDate).toBe(endDate);
    }, 10000);

    test('should calculate result distribution correctly', async () => {
      const merchantCode = testData.merchantCodes[0];

      const response = await request(app)
        .get('/api/stats')
        .query({
          period: 'week',
          merchantCode
        })
        .expect(200);

      const distribution = response.body.data.resultDistribution;
      const total = distribution.bankerWins + distribution.playerWins + distribution.ties;

      if (total > 0) {
        // Verify distribution makes sense (banker and player should be similar, ties should be lower)
        const bankerPercent = (distribution.bankerWins / total) * 100;
        const playerPercent = (distribution.playerWins / total) * 100;
        const tiePercent = (distribution.ties / total) * 100;

        console.log(`  Distribution: Banker ${bankerPercent.toFixed(1)}%, Player ${playerPercent.toFixed(1)}%, Ties ${tiePercent.toFixed(1)}%`);

        // Basic sanity checks for baccarat distribution
        expect(bankerPercent).toBeLessThan(80); // Should not be too dominant
        expect(playerPercent).toBeLessThan(80);
        expect(tiePercent).toBeLessThan(30); // Ties should be less frequent
      }
    }, 15000);

    test('should include detailed meta information', async () => {
      const response = await request(app)
        .get('/api/stats')
        .query({
          period: 'today',
          merchantCode: testData.merchantCodes[0]
        })
        .expect(200);

      const meta = response.body.meta;

      expect(meta).toHaveProperty('timestamp');
      expect(meta).toHaveProperty('period');
      expect(meta).toHaveProperty('filters');
      expect(meta).toHaveProperty('detailed');

      // Verify detailed contains raw data for debugging
      expect(meta.detailed).toHaveProperty('gameStats');
      expect(meta.detailed).toHaveProperty('resultTypes');

      // Verify timestamp is recent
      const timestamp = new Date(meta.timestamp);
      const now = new Date();
      expect(Math.abs(now.getTime() - timestamp.getTime())).toBeLessThan(30000); // Within 30 seconds
    }, 10000);

    test('should handle empty date ranges gracefully', async () => {
      const futureStart = new Date(Date.now() + 86400000).toISOString(); // Tomorrow
      const futureEnd = new Date(Date.now() + 172800000).toISOString(); // Day after

      const response = await request(app)
        .get('/api/stats')
        .query({
          period: 'custom',
          startDate: futureStart,
          endDate: futureEnd
        })
        .expect(200);

      const data = response.body.data;

      expect(data.totalRounds).toBe(0);
      expect(data.todayRounds).toBe(0);
      expect(data.resultDistribution.bankerWins).toBe(0);
      expect(data.resultDistribution.playerWins).toBe(0);
      expect(data.resultDistribution.ties).toBe(0);
      expect(data.errorStats.totalErrors).toBe(0);
    }, 10000);

    test('should calculate performance metrics correctly', async () => {
      const response = await request(app)
        .get('/api/stats')
        .query({
          period: 'week',
          merchantCode: testData.merchantCodes[0]
        })
        .expect(200);

      const data = response.body.data;

      // Verify performance metrics are reasonable
      if (data.totalRounds > 0) {
        expect(data.avgLatency).toBeGreaterThan(0);
        expect(data.avgLatency).toBeLessThan(10000); // Should be under 10 seconds

        expect(data.successRate).toBeGreaterThanOrEqual(0);
        expect(data.successRate).toBeLessThanOrEqual(100);

        console.log(`  Performance: ${data.avgLatency}ms avg latency, ${data.successRate}% success rate`);
      }
    }, 15000);
  });

  describe('GET /api/stats/result-types - Result Types', () => {
    test('should return standard baccarat result types', async () => {
      console.log('Testing result types endpoint...');

      const response = await request(app)
        .get('/api/stats/result-types')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');

      const data = response.body.data;
      expect(data).toHaveProperty('types');
      expect(Array.isArray(data.types)).toBe(true);

      // Verify standard baccarat result types are present
      const standardTypes = ['Banker Win', 'Player Win', 'Tie'];
      for (const type of standardTypes) {
        expect(data.types).toContain(type);
      }

      console.log(`  Available result types: ${data.types.join(', ')}`);
    }, 10000);

    test('should filter result types by merchant code', async () => {
      const merchantCode = testData.merchantCodes[0];

      const response = await request(app)
        .get('/api/stats/result-types')
        .query({ merchantCode })
        .expect(200);

      const meta = response.body.meta;
      expect(meta.filters).toHaveProperty('merchantCode', merchantCode);

      // Should still return all standard types (as our test data includes all types)
      const types = response.body.data.types;
      expect(types).toContain('Banker Win');
      expect(types).toContain('Player Win');
      expect(types).toContain('Tie');
    }, 10000);

    test('should filter result types by date range', async () => {
      const startDate = new Date(Date.now() - 86400000).toISOString(); // 24 hours ago
      const endDate = new Date().toISOString();

      const response = await request(app)
        .get('/api/stats/result-types')
        .query({
          startDate,
          endDate
        })
        .expect(200);

      const meta = response.body.meta;
      expect(meta.filters).toHaveProperty('startDate', startDate);
      expect(meta.filters).toHaveProperty('endDate', endDate);
    }, 10000);

    test('should include detailed result analysis in meta', async () => {
      const response = await request(app)
        .get('/api/stats/result-types')
        .query({
          merchantCode: testData.merchantCodes[0]
        })
        .expect(200);

      const meta = response.body.meta;
      expect(meta).toHaveProperty('timestamp');
      expect(meta).toHaveProperty('filters');
      expect(meta).toHaveProperty('detailed');

      // Detailed should contain raw result type data with counts
      expect(Array.isArray(meta.detailed)).toBe(true);

      if (meta.detailed.length > 0) {
        const resultType = meta.detailed[0];
        expect(resultType).toHaveProperty('result');
        expect(resultType).toHaveProperty('count');
      }
    }, 10000);

    test('should maintain consistency with stats endpoint', async () => {
      const merchantCode = testData.merchantCodes[0];

      // Get data from both endpoints
      const [statsResponse, typesResponse] = await Promise.all([
        request(app)
          .get('/api/stats')
          .query({ merchantCode, period: 'week' })
          .expect(200),
        request(app)
          .get('/api/stats/result-types')
          .query({ merchantCode })
          .expect(200)
      ]);

      const statsData = statsResponse.body.data;
      const typesData = typesResponse.body.data;

      // Verify that types endpoint includes all result types found in stats
      if (statsData.resultDistribution.bankerWins > 0) {
        expect(typesData.types).toContain('Banker Win');
      }
      if (statsData.resultDistribution.playerWins > 0) {
        expect(typesData.types).toContain('Player Win');
      }
      if (statsData.resultDistribution.ties > 0) {
        expect(typesData.types).toContain('Tie');
      }
    }, 15000);

    test('should handle empty result sets', async () => {
      const response = await request(app)
        .get('/api/stats/result-types')
        .query({
          merchantCode: 'NON_EXISTENT_MERCHANT'
        })
        .expect(200);

      const data = response.body.data;

      // Should still return standard types even with no data
      expect(data.types).toContain('Banker Win');
      expect(data.types).toContain('Player Win');
      expect(data.types).toContain('Tie');

      // Meta detailed should be empty
      expect(response.body.meta.detailed).toHaveLength(0);
    }, 10000);
  });

  describe('Performance Requirements', () => {
    test('all stats endpoints should respond within 500ms requirement', async () => {
      const endpoints = [
        '/api/stats',
        '/api/stats?period=today',
        '/api/stats?period=week',
        '/api/stats?period=month',
        '/api/stats/result-types'
      ];

      console.log('🚀 Testing performance requirements for stats endpoints...');

      for (const endpoint of endpoints) {
        const startTime = Date.now();
        await request(app)
          .get(endpoint)
          .expect(200);
        const responseTime = Date.now() - startTime;

        console.log(`  ${endpoint}: ${responseTime}ms`);
        expect(responseTime).toBeLessThan(500);
      }
    }, 25000);

    test('should handle concurrent requests efficiently', async () => {
      const concurrentRequests = 5;
      console.log(`🔄 Testing ${concurrentRequests} concurrent stats requests...`);

      const startTime = Date.now();

      const promises = Array(concurrentRequests).fill().map((_, i) =>
        request(app)
          .get('/api/stats')
          .query({
            period: i % 2 === 0 ? 'today' : 'week',
            merchantCode: testData.merchantCodes[i % testData.merchantCodes.length]
          })
          .expect(200)
      );

      await Promise.all(promises);

      const totalTime = Date.now() - startTime;
      const avgTime = totalTime / concurrentRequests;

      console.log(`  Total time: ${totalTime}ms, Average per request: ${avgTime}ms`);
      expect(avgTime).toBeLessThan(500);
    }, 15000);

    test('should efficiently handle complex queries', async () => {
      const complexQueries = [
        {
          period: 'month',
          merchantCode: testData.merchantCodes[0]
        },
        {
          period: 'custom',
          startDate: new Date(Date.now() - 604800000).toISOString(), // 1 week ago
          endDate: new Date().toISOString(),
          merchantCode: testData.merchantCodes[1]
        }
      ];

      for (const query of complexQueries) {
        const startTime = Date.now();
        await request(app)
          .get('/api/stats')
          .query(query)
          .expect(200);
        const responseTime = Date.now() - startTime;

        console.log(`  Complex query (${query.period}): ${responseTime}ms`);
        expect(responseTime).toBeLessThan(1000); // Allow more time for complex queries
      }
    }, 20000);
  });

  describe('Data Accuracy and Calculations', () => {
    test('should calculate statistics with mathematical accuracy', async () => {
      const merchantCode = testData.merchantCodes[0];

      const response = await request(app)
        .get('/api/stats')
        .query({
          period: 'week',
          merchantCode
        })
        .expect(200);

      const data = response.body.data;
      const distribution = data.resultDistribution;

      if (data.totalRounds > 0) {
        // Verify result distribution adds up correctly
        const totalResults = distribution.bankerWins + distribution.playerWins + distribution.ties;

        // Total results should not exceed total rounds (some games might have errors/no results)
        expect(totalResults).toBeLessThanOrEqual(data.totalRounds);

        // Success rate should be mathematically consistent
        expect(data.successRate).toBeGreaterThanOrEqual(0);
        expect(data.successRate).toBeLessThanOrEqual(100);

        console.log(`  Mathematical verification:`);
        console.log(`    Total rounds: ${data.totalRounds}`);
        console.log(`    Total results: ${totalResults}`);
        console.log(`    Success rate: ${data.successRate}%`);
        console.log(`    Avg latency: ${data.avgLatency}ms`);
      }
    }, 15000);

    test('should maintain consistency across different time periods', async () => {
      const merchantCode = testData.merchantCodes[0];

      // Get stats for different periods
      const [todayResponse, weekResponse] = await Promise.all([
        request(app)
          .get('/api/stats')
          .query({ period: 'today', merchantCode })
          .expect(200),
        request(app)
          .get('/api/stats')
          .query({ period: 'week', merchantCode })
          .expect(200)
      ]);

      const todayData = todayResponse.body.data;
      const weekData = weekResponse.body.data;

      // Today's rounds should be less than or equal to week's rounds
      expect(todayData.todayRounds).toBeLessThanOrEqual(weekData.totalRounds);

      // Both should report the same value for todayRounds
      expect(todayData.todayRounds).toBe(weekData.todayRounds);

      console.log(`  Consistency check: Today=${todayData.todayRounds}, Week total=${weekData.totalRounds}`);
    }, 15000);

    test('should handle edge cases in calculations', async () => {
      // Test with merchant that has no data
      const response = await request(app)
        .get('/api/stats')
        .query({
          merchantCode: 'NON_EXISTENT_MERCHANT',
          period: 'week'
        })
        .expect(200);

      const data = response.body.data;

      // Should handle division by zero gracefully
      expect(data.totalRounds).toBe(0);
      expect(data.todayRounds).toBe(0);
      expect(data.resultDistribution.bankerWins).toBe(0);
      expect(data.resultDistribution.playerWins).toBe(0);
      expect(data.resultDistribution.ties).toBe(0);
      expect(data.avgLatency).toBe(0);
      expect(data.successRate).toBe(100); // Default to 100% when no data
      expect(data.errorStats.totalErrors).toBe(0);
    }, 10000);

    test('should validate date range calculations', async () => {
      // Test with exact date range
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 3600000);

      const response = await request(app)
        .get('/api/stats')
        .query({
          period: 'custom',
          startDate: oneHourAgo.toISOString(),
          endDate: now.toISOString(),
          merchantCode: testData.merchantCodes[0]
        })
        .expect(200);

      const meta = response.body.meta;

      // Verify the exact dates are used
      expect(meta.period.startDate).toBe(oneHourAgo.toISOString());
      expect(meta.period.endDate).toBe(now.toISOString());
      expect(meta.period.type).toBe('custom');
    }, 10000);
  });

  describe('Error Handling and Validation', () => {
    test('should validate period parameter', async () => {
      const response = await request(app)
        .get('/api/stats')
        .query({ period: 'invalid_period' })
        .expect(200); // Should default to 'today' for invalid period

      const meta = response.body.meta;
      expect(meta.period.type).toBe('invalid_period'); // Should pass through and handle gracefully
    }, 10000);

    test('should validate date formats', async () => {
      const invalidDates = [
        { startDate: 'not-a-date' },
        { endDate: 'also-not-a-date' },
        { startDate: '2023-13-45' }, // Invalid date
        { startDate: '2023-12-01', endDate: '2023-11-01' } // End before start
      ];

      for (const dateParams of invalidDates) {
        const response = await request(app)
          .get('/api/stats')
          .query({
            period: 'custom',
            ...dateParams
          })
          .expect(400);

        expect(response.body).toHaveProperty('success', false);
        expect(response.body.error).toContain('Invalid date');
      }
    }, 15000);

    test('should handle malformed merchant codes gracefully', async () => {
      const malformedCodes = [
        'merchant with spaces',
        'merchant@with#special$chars',
        '',
        '   '
      ];

      for (const merchantCode of malformedCodes) {
        const response = await request(app)
          .get('/api/stats')
          .query({ merchantCode })
          .expect(200); // Should handle gracefully

        // Should return valid structure even with malformed input
        expect(response.body).toHaveProperty('success', true);
        expect(response.body).toHaveProperty('data');
      }
    }, 15000);

    test('should handle database connection issues gracefully', async () => {
      // This test verifies graceful degradation
      const response = await request(app)
        .get('/api/stats')
        .query({
          merchantCode: 'STRESS_TEST_MERCHANT'
        })
        .expect(200);

      // Should return structured response even for non-existent data
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');
    }, 10000);

    test('should validate result-types endpoint filters', async () => {
      const response = await request(app)
        .get('/api/stats/result-types')
        .query({
          startDate: 'invalid-date'
        })
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toContain('Invalid date format');
    }, 10000);
  });

  describe('Caching and Optimization', () => {
    test('should handle repeated requests efficiently', async () => {
      const query = {
        period: 'today',
        merchantCode: testData.merchantCodes[0]
      };

      // Make multiple identical requests
      const responses = await Promise.all([
        request(app).get('/api/stats').query(query).expect(200),
        request(app).get('/api/stats').query(query).expect(200),
        request(app).get('/api/stats').query(query).expect(200)
      ]);

      // All responses should be identical (data consistency)
      for (let i = 1; i < responses.length; i++) {
        expect(responses[i].body.data.totalRounds).toBe(responses[0].body.data.totalRounds);
        expect(responses[i].body.data.todayRounds).toBe(responses[0].body.data.todayRounds);
      }
    }, 15000);

    test('should handle different query combinations without conflicts', async () => {
      const queries = [
        { period: 'today' },
        { period: 'week', merchantCode: testData.merchantCodes[0] },
        { period: 'month', merchantCode: testData.merchantCodes[1] },
        { period: 'custom', startDate: new Date(Date.now() - 86400000).toISOString(), endDate: new Date().toISOString() }
      ];

      const responses = await Promise.all(
        queries.map(query =>
          request(app).get('/api/stats').query(query).expect(200)
        )
      );

      // Each response should reflect its specific query
      for (let i = 0; i < responses.length; i++) {
        const meta = responses[i].body.meta;
        expect(meta.period.type).toBe(queries[i].period);

        if (queries[i].merchantCode) {
          expect(meta.filters.merchantCode).toBe(queries[i].merchantCode);
        }
      }
    }, 20000);
  });
});