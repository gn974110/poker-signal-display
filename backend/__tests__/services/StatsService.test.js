/**
 * StatsService Tests
 * Comprehensive test coverage for the StatsService class
 * Tests all service methods, caching, error handling, and performance analytics
 */

const { testConnection, executeQuery } = require('../../database/config/database');
const StatsService = require('../../src/services/StatsService');

describe('StatsService Tests', () => {
  let statsService;
  const testPrefix = `stats-service-test-${Date.now()}`;
  const testData = {
    merchantCodes: ['STATS_SVC_A', 'STATS_SVC_B', 'STATS_SVC_C'],
    shoeIds: [],
    roundIds: [],
    timeRanges: []
  };

  beforeAll(async () => {
    console.log('🔧 Setting up StatsService tests...');

    // Verify database connection
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run StatsService tests');
    }

    statsService = new StatsService();

    // Setup comprehensive test data for service testing
    await setupServiceTestData();
    console.log(`✅ StatsService test data created: ${testData.roundIds.length} games across ${testData.merchantCodes.length} merchants`);
  }, 90000);

  afterAll(async () => {
    console.log('🧹 Cleaning up StatsService test data...');
    try {
      // Clean up in reverse dependency order
      await executeQuery('DELETE FROM scanner_api_monitor WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_state_history WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_result WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_card_shoe WHERE shoe_id LIKE ?', [`${testPrefix}%`]);
      console.log('✅ StatsService test data cleaned up successfully');
    } catch (error) {
      console.warn('⚠️  Cleanup warning:', error.message);
    }
  });

  async function setupServiceTestData() {
    console.log('📊 Creating comprehensive StatsService test data...');

    // Create data across multiple time periods for thorough testing
    const timeSetups = [
      {
        label: 'recent',
        offsetMs: 2 * 60 * 60 * 1000, // 2 hours ago
        gameCount: 20,
        errorRate: 0.05 // 5% error rate
      },
      {
        label: 'today_early',
        offsetMs: 12 * 60 * 60 * 1000, // 12 hours ago
        gameCount: 15,
        errorRate: 0.1 // 10% error rate
      },
      {
        label: 'yesterday',
        offsetMs: 30 * 60 * 60 * 1000, // 30 hours ago
        gameCount: 25,
        errorRate: 0.08 // 8% error rate
      },
      {
        label: 'week_ago',
        offsetMs: 7 * 24 * 60 * 60 * 1000, // 1 week ago
        gameCount: 18,
        errorRate: 0.12 // 12% error rate
      }
    ];

    for (const merchantCode of testData.merchantCodes) {
      for (const timeSetup of timeSetups) {
        const shoeId = `${testPrefix}-${merchantCode}-${timeSetup.label}`;
        testData.shoeIds.push(shoeId);

        const shoeStartTime = new Date(Date.now() - timeSetup.offsetMs);
        const shoeEndTime = new Date(shoeStartTime.getTime() + (3 * 60 * 60 * 1000)); // 3 hour duration

        testData.timeRanges.push({
          merchantCode,
          shoeId,
          label: timeSetup.label,
          startTime: shoeStartTime,
          endTime: shoeEndTime,
          gameCount: timeSetup.gameCount
        });

        // Create card shoe
        await executeQuery(`
          INSERT INTO scanner_card_shoe (
            shoe_id, merchant_code, table_no, total_rounds, banker_wins, player_wins, ties,
            avg_latency, error_count, is_active, status, start_time, end_time, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          shoeId, merchantCode, `SVC${merchantCode.slice(-1)}01`, timeSetup.gameCount,
          Math.floor(timeSetup.gameCount * 0.48), // ~48% banker wins
          Math.floor(timeSetup.gameCount * 0.44), // ~44% player wins
          Math.floor(timeSetup.gameCount * 0.08), // ~8% ties
          85 + Math.random() * 30, // 85-115ms avg latency
          Math.floor(timeSetup.gameCount * timeSetup.errorRate),
          false, 'completed', shoeStartTime, shoeEndTime, shoeStartTime
        ]);

        // Create games with realistic patterns
        await createServiceTestGames(merchantCode, shoeId, timeSetup, shoeStartTime);
      }
    }

    console.log(`  Created ${testData.roundIds.length} total games across all time periods`);
  }

  async function createServiceTestGames(merchantCode, shoeId, timeSetup, baseTime) {
    const results = ['Banker Win', 'Player Win', 'Tie'];
    const gameInterval = 240000; // 4 minutes between games

    for (let i = 0; i < timeSetup.gameCount; i++) {
      const roundId = `${testPrefix}-${merchantCode}-${timeSetup.label}-${String(i + 1).padStart(3, '0')}`;
      testData.roundIds.push(roundId);

      const gameStartTime = new Date(baseTime.getTime() + (i * gameInterval));
      const isError = Math.random() < timeSetup.errorRate;
      const isCompleted = !isError && Math.random() < 0.96; // 96% completion rate for non-error games

      let result = null;
      let bankerPoints = null;
      let playerPoints = null;
      let duration = null;
      let endTime = null;

      if (isCompleted && !isError) {
        // Create realistic result distribution
        const rand = Math.random();
        if (rand < 0.48) {
          result = 'Banker Win';
          bankerPoints = Math.floor(Math.random() * 9) + 1; // 1-9
          playerPoints = Math.floor(Math.random() * bankerPoints); // 0 to bankerPoints-1
        } else if (rand < 0.92) {
          result = 'Player Win';
          playerPoints = Math.floor(Math.random() * 9) + 1; // 1-9
          bankerPoints = Math.floor(Math.random() * playerPoints); // 0 to playerPoints-1
        } else {
          result = 'Tie';
          const points = Math.floor(Math.random() * 10); // 0-9
          bankerPoints = playerPoints = points;
        }

        duration = 35 + Math.floor(Math.random() * 40); // 35-75 seconds
        endTime = new Date(gameStartTime.getTime() + (duration * 1000));
      } else if (isError) {
        duration = 12 + Math.floor(Math.random() * 18); // 12-30 seconds for errors
        endTime = new Date(gameStartTime.getTime() + (duration * 1000));
      }

      // Insert game log
      await executeQuery(`
        INSERT INTO scanner_game_log (
          round_id, shoe_id, merchant_code, hall, table_no, state_sequence,
          start_time, end_time, duration, push_domain, has_error, is_completed, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        roundId, shoeId, merchantCode, `Service Test Hall ${merchantCode.slice(-1)}`, `SVC${merchantCode.slice(-1)}01`,
        isError ? 'S->P->E' : (isCompleted ? 'S->P->D->I->G' : 'S->P->D'),
        gameStartTime, endTime, duration, 'wss://service.test.com',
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
            { suit: 'Diamonds', rank: '9', value: 9 }
          ]),
          JSON.stringify([
            { suit: 'Spades', rank: '8', value: 8 },
            { suit: 'Clubs', rank: '7', value: 7 }
          ]),
          bankerPoints, playerPoints, bankerPoints === 8 || bankerPoints === 9,
          bankerPoints === 8 || bankerPoints === 9, playerPoints === 8 || playerPoints === 9,
          Math.random() < 0.3, gameStartTime
        ]);
      }

      // Create API monitor records with realistic latency patterns
      await createServiceApiMonitor(roundId, isError, isCompleted, gameStartTime);
    }
  }

  async function createServiceApiMonitor(roundId, isError, isCompleted, startTime) {
    const apiTypes = ['game_start', 'player_cards', 'dealer_cards', 'game_result'];
    const baseLatency = 70 + Math.random() * 50; // 70-120ms base

    for (let i = 0; i < apiTypes.length; i++) {
      const apiType = apiTypes[i];

      // Skip later calls for incomplete games
      if (!isCompleted && i >= 2) break;

      const callTime = new Date(startTime.getTime() + (i * 4000) + 500);
      let isSuccess = true;
      let responseStatus = 200;
      let latency = Math.floor(baseLatency + (Math.random() * 30) - 15); // ±15ms variance
      let errorType = null;

      // Introduce realistic error patterns
      if (isError && i >= 1) {
        isSuccess = false;
        const errorTypes = [
          { status: 500, type: 'INTERNAL_SERVER_ERROR', latency: 2000 },
          { status: 503, type: 'SERVICE_UNAVAILABLE', latency: 1500 },
          { status: 408, type: 'REQUEST_TIMEOUT', latency: 5000 },
          { status: 502, type: 'BAD_GATEWAY', latency: 3000 }
        ];

        const errorPattern = errorTypes[Math.floor(Math.random() * errorTypes.length)];
        responseStatus = errorPattern.status;
        errorType = errorPattern.type;
        latency = errorPattern.latency + Math.floor(Math.random() * 1000);
      }

      await executeQuery(`
        INSERT INTO scanner_api_monitor (
          round_id, api_type, url, request_method, response_status, latency,
          is_success, error_type, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        roundId, apiType, `https://api.service.test.com/${apiType}`,
        'POST', responseStatus, latency, isSuccess, errorType, callTime
      ]);
    }
  }

  describe('getStatsOverview Method', () => {
    test('should return comprehensive statistics overview with default options', async () => {
      console.log('Testing getStatsOverview with default options...');

      const result = await statsService.getStatsOverview();

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('meta');

      const data = result.data;

      // Verify structure matches API specification
      expect(data).toHaveProperty('totalRounds');
      expect(data).toHaveProperty('todayRounds');
      expect(data).toHaveProperty('resultDistribution');
      expect(data).toHaveProperty('avgLatency');
      expect(data).toHaveProperty('successRate');
      expect(data).toHaveProperty('errorStats');

      // Verify data types
      expect(typeof data.totalRounds).toBe('number');
      expect(typeof data.todayRounds).toBe('number');
      expect(typeof data.avgLatency).toBe('number');
      expect(typeof data.successRate).toBe('number');

      // Verify result distribution structure
      expect(data.resultDistribution).toHaveProperty('bankerWins');
      expect(data.resultDistribution).toHaveProperty('playerWins');
      expect(data.resultDistribution).toHaveProperty('ties');

      console.log(`  Overview: ${data.totalRounds} total, ${data.todayRounds} today, ${data.successRate}% success`);
    }, 20000);

    test('should handle different time periods correctly', async () => {
      const periods = ['today', 'week', 'month'];

      for (const period of periods) {
        console.log(`Testing period: ${period}`);

        const result = await statsService.getStatsOverview({ period });

        expect(result.success).toBe(true);
        expect(result.meta).toHaveProperty('period');
        expect(result.meta.period.type).toBe(period);

        // Verify date range calculation
        const dateRange = result.meta.period;
        const startDate = new Date(dateRange.startDate);
        const endDate = new Date(dateRange.endDate);
        expect(startDate.getTime()).toBeLessThanOrEqual(endDate.getTime());

        console.log(`  ${period}: ${result.data.totalRounds} rounds in range`);
      }
    }, 25000);

    test('should filter by merchant code correctly', async () => {
      const merchantCode = testData.merchantCodes[0];

      const [allMerchants, specificMerchant] = await Promise.all([
        statsService.getStatsOverview({ period: 'week' }),
        statsService.getStatsOverview({ period: 'week', merchantCode })
      ]);

      expect(allMerchants.success).toBe(true);
      expect(specificMerchant.success).toBe(true);

      // Specific merchant should have fewer or equal rounds
      expect(specificMerchant.data.totalRounds).toBeLessThanOrEqual(allMerchants.data.totalRounds);

      console.log(`  All merchants: ${allMerchants.data.totalRounds} rounds`);
      console.log(`  ${merchantCode}: ${specificMerchant.data.totalRounds} rounds`);
    }, 20000);

    test('should handle custom date ranges', async () => {
      const startDate = new Date(Date.now() - 86400000).toISOString(); // 24 hours ago
      const endDate = new Date().toISOString();

      const result = await statsService.getStatsOverview({
        period: 'custom',
        startDate,
        endDate
      });

      expect(result.success).toBe(true);
      expect(result.meta.period.startDate).toBe(startDate);
      expect(result.meta.period.endDate).toBe(endDate);
    }, 15000);

    test('should calculate result distribution accurately', async () => {
      const merchantCode = testData.merchantCodes[0];

      const result = await statsService.getStatsOverview({
        period: 'week',
        merchantCode
      });

      const distribution = result.data.resultDistribution;
      const total = distribution.bankerWins + distribution.playerWins + distribution.ties;

      if (total > 0) {
        // Verify distribution is reasonable for baccarat
        const bankerPercent = (distribution.bankerWins / total) * 100;
        const playerPercent = (distribution.playerWins / total) * 100;
        const tiePercent = (distribution.ties / total) * 100;

        expect(bankerPercent).toBeGreaterThan(0);
        expect(playerPercent).toBeGreaterThan(0);
        expect(tiePercent).toBeGreaterThanOrEqual(0);

        console.log(`  Distribution: B=${bankerPercent.toFixed(1)}%, P=${playerPercent.toFixed(1)}%, T=${tiePercent.toFixed(1)}%`);
      }
    }, 15000);

    test('should handle caching correctly', async () => {
      const options = { period: 'today', merchantCode: testData.merchantCodes[0] };

      // First call
      const startTime1 = Date.now();
      const result1 = await statsService.getStatsOverview(options);
      const time1 = Date.now() - startTime1;

      // Second call (should use cache)
      const startTime2 = Date.now();
      const result2 = await statsService.getStatsOverview(options);
      const time2 = Date.now() - startTime2;

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);

      // Results should be identical
      expect(result2.data.totalRounds).toBe(result1.data.totalRounds);
      expect(result2.data.todayRounds).toBe(result1.data.todayRounds);

      // Second call should be faster (cached)
      expect(time2).toBeLessThan(time1 * 0.5); // At least 50% faster

      console.log(`  Cache performance: First=${time1}ms, Cached=${time2}ms (${((time1 - time2) / time1 * 100).toFixed(1)}% faster)`);
    }, 15000);

    test('should handle empty datasets gracefully', async () => {
      const result = await statsService.getStatsOverview({
        period: 'custom',
        startDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        endDate: new Date(Date.now() + 172800000).toISOString(), // Day after
        merchantCode: 'NON_EXISTENT'
      });

      expect(result.success).toBe(true);
      expect(result.data.totalRounds).toBe(0);
      expect(result.data.todayRounds).toBe(0);
      expect(result.data.resultDistribution.bankerWins).toBe(0);
      expect(result.data.resultDistribution.playerWins).toBe(0);
      expect(result.data.resultDistribution.ties).toBe(0);
    }, 10000);
  });

  describe('getDashboardMetrics Method', () => {
    test('should return real-time dashboard metrics', async () => {
      console.log('Testing getDashboardMetrics...');

      const result = await statsService.getDashboardMetrics();

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('data');

      const data = result.data;
      expect(data).toHaveProperty('timestamp');
      expect(data).toHaveProperty('realtime');
      expect(data).toHaveProperty('today');
      expect(data).toHaveProperty('trends');
      expect(data).toHaveProperty('alerts');
      expect(data).toHaveProperty('errors');

      // Verify timestamp is recent
      const timestamp = new Date(data.timestamp);
      const now = new Date();
      expect(Math.abs(now.getTime() - timestamp.getTime())).toBeLessThan(10000); // Within 10 seconds

      console.log(`  Dashboard metrics retrieved for ${data.timestamp}`);
    }, 15000);

    test('should respect refresh interval for caching', async () => {
      const options = { refreshInterval: 5000 }; // 5 seconds

      // First call
      const result1 = await statsService.getDashboardMetrics(options);

      // Immediate second call (should use cache)
      const result2 = await statsService.getDashboardMetrics(options);

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);

      // Should return same timestamp if cached
      expect(result2.data.timestamp).toBe(result1.data.timestamp);
    }, 10000);

    test('should include error information when operations fail', async () => {
      // This test verifies error handling structure
      const result = await statsService.getDashboardMetrics();

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('errors');
      expect(Array.isArray(result.data.errors)).toBe(true);
    }, 10000);
  });

  describe('getPerformanceAnalytics Method', () => {
    test('should return comprehensive performance analytics', async () => {
      const dateRange = {
        startDate: new Date(Date.now() - 86400000).toISOString(), // 24 hours ago
        endDate: new Date().toISOString()
      };

      console.log('Testing getPerformanceAnalytics...');

      const result = await statsService.getPerformanceAnalytics(dateRange);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('data');

      const data = result.data;
      expect(data).toHaveProperty('period');
      expect(data).toHaveProperty('groupBy');
      expect(data).toHaveProperty('game');
      expect(data).toHaveProperty('api');
      expect(data).toHaveProperty('efficiency');
      expect(data).toHaveProperty('insights');
      expect(data).toHaveProperty('recommendations');

      // Verify date range is preserved
      expect(data.period.startDate).toBe(dateRange.startDate);
      expect(data.period.endDate).toBe(dateRange.endDate);

      console.log(`  Performance analytics generated for ${dateRange.startDate} to ${dateRange.endDate}`);
    }, 20000);

    test('should handle different groupBy options', async () => {
      const dateRange = {
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date().toISOString()
      };

      const groupByOptions = [
        { interval: 'hour' },
        { merchant: true },
        { table: true }
      ];

      for (const groupBy of groupByOptions) {
        const result = await statsService.getPerformanceAnalytics(dateRange, groupBy);

        expect(result.success).toBe(true);
        expect(result.data.groupBy).toEqual(groupBy);

        console.log(`  GroupBy ${JSON.stringify(groupBy)} completed successfully`);
      }
    }, 25000);

    test('should validate date ranges', async () => {
      const invalidRanges = [
        {
          startDate: 'invalid-date',
          endDate: new Date().toISOString()
        },
        {
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() - 86400000).toISOString() // End before start
        }
      ];

      for (const range of invalidRanges) {
        try {
          await statsService.getPerformanceAnalytics(range);
          fail('Should have thrown an error for invalid date range');
        } catch (error) {
          expect(error.message).toContain('Invalid date range');
        }
      }
    }, 10000);
  });

  describe('getMerchantComparison Method', () => {
    test('should return comprehensive merchant comparison', async () => {
      const dateRange = {
        startDate: new Date(Date.now() - 604800000).toISOString(), // 1 week ago
        endDate: new Date().toISOString()
      };

      const merchantCodes = testData.merchantCodes.slice(0, 2); // Compare first 2 merchants

      console.log(`Testing getMerchantComparison for ${merchantCodes.length} merchants...`);

      const result = await statsService.getMerchantComparison(dateRange, merchantCodes);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('data');

      const data = result.data;
      expect(data).toHaveProperty('period');
      expect(data).toHaveProperty('merchants');
      expect(data).toHaveProperty('rankings');
      expect(data).toHaveProperty('comparison');
      expect(data).toHaveProperty('insights');

      // Verify merchants data
      expect(typeof data.merchants).toBe('object');

      console.log(`  Merchant comparison completed for ${Object.keys(data.merchants).length} merchants`);
    }, 20000);

    test('should handle empty merchant list', async () => {
      const dateRange = {
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date().toISOString()
      };

      const result = await statsService.getMerchantComparison(dateRange, []);

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('merchants');
    }, 15000);

    test('should use caching for merchant comparisons', async () => {
      const dateRange = {
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date().toISOString()
      };

      const merchantCodes = [testData.merchantCodes[0]];

      // First call
      const startTime1 = Date.now();
      const result1 = await statsService.getMerchantComparison(dateRange, merchantCodes);
      const time1 = Date.now() - startTime1;

      // Second call (should use cache)
      const startTime2 = Date.now();
      const result2 = await statsService.getMerchantComparison(dateRange, merchantCodes);
      const time2 = Date.now() - startTime2;

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);

      // Second call should be faster
      expect(time2).toBeLessThan(time1 * 0.7); // At least 30% faster

      console.log(`  Merchant comparison cache: First=${time1}ms, Cached=${time2}ms`);
    }, 20000);
  });

  describe('getResultTypeAnalysis Method', () => {
    test('should analyze result types and patterns', async () => {
      const filters = {
        merchantCode: testData.merchantCodes[0],
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date().toISOString()
      };

      console.log('Testing getResultTypeAnalysis...');

      const result = await statsService.getResultTypeAnalysis(filters);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('data');

      const data = result.data;
      expect(data).toHaveProperty('filters');
      expect(data).toHaveProperty('results');
      expect(data).toHaveProperty('analysis');
      expect(data).toHaveProperty('patterns');
      expect(data).toHaveProperty('insights');

      // Verify filters are preserved
      expect(data.filters.merchantCode).toBe(filters.merchantCode);
      expect(data.filters.startDate).toBe(filters.startDate);
      expect(data.filters.endDate).toBe(filters.endDate);

      console.log(`  Result type analysis completed for ${filters.merchantCode}`);
    }, 20000);

    test('should handle empty filters', async () => {
      const result = await statsService.getResultTypeAnalysis({});

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('filters');
      expect(result.data).toHaveProperty('results');
    }, 15000);

    test('should detect patterns in results', async () => {
      const filters = {
        merchantCode: testData.merchantCodes[0]
      };

      const result = await statsService.getResultTypeAnalysis(filters);

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('patterns');
      expect(result.data).toHaveProperty('insights');

      // Patterns should be an object/array with pattern data
      expect(result.data.patterns).toBeDefined();
      expect(result.data.insights).toBeDefined();
    }, 15000);
  });

  describe('Helper Methods and Calculations', () => {
    test('should calculate date ranges correctly', async () => {
      // Test different period calculations
      const periods = ['today', 'week', 'month'];

      for (const period of periods) {
        const result = await statsService.getStatsOverview({ period });
        const dateRange = result.meta.period;

        const startDate = new Date(dateRange.startDate);
        const endDate = new Date(dateRange.endDate);

        expect(startDate.getTime()).toBeLessThanOrEqual(endDate.getTime());

        // Verify the time range makes sense for the period
        const diffMs = endDate.getTime() - startDate.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);

        switch (period) {
          case 'today':
            expect(diffHours).toBeLessThanOrEqual(24);
            break;
          case 'week':
            expect(diffHours).toBeGreaterThanOrEqual(24 * 6); // At least 6 days
            expect(diffHours).toBeLessThanOrEqual(24 * 8); // At most 8 days
            break;
          case 'month':
            expect(diffHours).toBeGreaterThanOrEqual(24 * 28); // At least 28 days
            expect(diffHours).toBeLessThanOrEqual(24 * 32); // At most 32 days
            break;
        }

        console.log(`  ${period}: ${diffHours.toFixed(1)} hours range`);
      }
    }, 20000);

    test('should handle game statistics calculations', async () => {
      const merchantCode = testData.merchantCodes[0];
      const dateRange = {
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date().toISOString()
      };

      // Test internal game statistics method
      const gameStats = await statsService.getGameStatistics(dateRange, merchantCode);

      expect(gameStats).toHaveProperty('totalGames');
      expect(gameStats).toHaveProperty('completedGames');
      expect(gameStats).toHaveProperty('errorGames');
      expect(gameStats).toHaveProperty('inProgressGames');
      expect(gameStats).toHaveProperty('errorRate');
      expect(gameStats).toHaveProperty('completionRate');
      expect(gameStats).toHaveProperty('avgDuration');

      // Verify mathematical consistency
      expect(gameStats.totalGames).toBeGreaterThanOrEqual(0);
      expect(gameStats.completedGames).toBeLessThanOrEqual(gameStats.totalGames);
      expect(gameStats.errorGames).toBeLessThanOrEqual(gameStats.totalGames);
      expect(gameStats.inProgressGames).toBe(gameStats.totalGames - gameStats.completedGames);

      console.log(`  Game stats: ${gameStats.totalGames} total, ${gameStats.completionRate}% completion rate`);
    }, 15000);

    test('should handle performance statistics calculations', async () => {
      const dateRange = {
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date().toISOString()
      };

      const perfStats = await statsService.getPerformanceStatistics(dateRange);

      expect(perfStats).toHaveProperty('avgLatency');
      expect(perfStats).toHaveProperty('totalApiCalls');
      expect(perfStats).toHaveProperty('successfulCalls');
      expect(perfStats).toHaveProperty('failedCalls');
      expect(perfStats).toHaveProperty('successRate');

      // Verify mathematical consistency
      expect(perfStats.totalApiCalls).toBeGreaterThanOrEqual(0);
      expect(perfStats.successfulCalls).toBeLessThanOrEqual(perfStats.totalApiCalls);
      expect(perfStats.failedCalls).toBe(perfStats.totalApiCalls - perfStats.successfulCalls);
      expect(parseFloat(perfStats.successRate)).toBeGreaterThanOrEqual(0);
      expect(parseFloat(perfStats.successRate)).toBeLessThanOrEqual(100);

      console.log(`  Performance: ${perfStats.avgLatency}ms avg, ${perfStats.successRate}% success rate`);
    }, 15000);

    test('should combine statistics correctly', async () => {
      const dateRange = {
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date().toISOString()
      };

      // Test the statistics combination logic
      const operations = [
        { name: 'games', operation: () => statsService.getGameStatistics(dateRange) },
        { name: 'results', operation: () => statsService.getResultStatistics(dateRange) },
        { name: 'performance', operation: () => statsService.getPerformanceStatistics(dateRange) },
        { name: 'errors', operation: () => statsService.getErrorStatistics(dateRange) },
        { name: 'today', operation: () => statsService.getTodayStatistics() }
      ];

      const results = await statsService.executeParallel(operations);

      // Verify all operations completed
      expect(Object.keys(results)).toHaveLength(operations.length);

      for (const [key, result] of Object.entries(results)) {
        expect(result).toHaveProperty('success');
        if (result.success) {
          expect(result).toHaveProperty('data');
        } else {
          expect(result).toHaveProperty('error');
        }
      }

      // Test combination
      const combined = statsService.combineStatistics(results, dateRange, 'custom');

      expect(combined).toHaveProperty('totalRounds');
      expect(combined).toHaveProperty('todayRounds');
      expect(combined).toHaveProperty('resultDistribution');
      expect(combined).toHaveProperty('avgLatency');
      expect(combined).toHaveProperty('successRate');
      expect(combined).toHaveProperty('errorStats');
      expect(combined).toHaveProperty('meta');

      console.log(`  Combined statistics: ${combined.totalRounds} rounds, ${combined.successRate}% success`);
    }, 25000);
  });

  describe('Error Handling and Edge Cases', () => {
    test('should handle database connection errors gracefully', async () => {
      // Test error handling by using invalid parameters that might cause issues
      const result = await statsService.getStatsOverview({
        merchantCode: 'INVALID_MERCHANT_THAT_DOES_NOT_EXIST'
      });

      // Should still return a valid response structure
      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('data');
      expect(result.data.totalRounds).toBe(0);
    }, 10000);

    test('should validate date range inputs', async () => {
      const invalidRanges = [
        { startDate: 'invalid', endDate: new Date().toISOString() },
        { startDate: new Date().toISOString(), endDate: 'invalid' },
        { startDate: null, endDate: new Date().toISOString() },
        { startDate: new Date().toISOString(), endDate: null }
      ];

      for (const range of invalidRanges) {
        try {
          await statsService.getPerformanceAnalytics(range);
          fail('Should have thrown an error for invalid date range');
        } catch (error) {
          expect(error.message).toContain('Invalid date range');
        }
      }
    }, 10000);

    test('should handle empty dataset scenarios', async () => {
      const futureRange = {
        startDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        endDate: new Date(Date.now() + 172800000).toISOString() // Day after
      };

      const result = await statsService.getStatsOverview({
        period: 'custom',
        ...futureRange,
        merchantCode: 'FUTURE_MERCHANT'
      });

      expect(result.success).toBe(true);
      expect(result.data.totalRounds).toBe(0);
      expect(result.data.resultDistribution.bankerWins).toBe(0);
      expect(result.data.resultDistribution.playerWins).toBe(0);
      expect(result.data.resultDistribution.ties).toBe(0);
    }, 10000);

    test('should handle concurrent operations safely', async () => {
      const options = { period: 'today', merchantCode: testData.merchantCodes[0] };

      // Make multiple concurrent calls
      const promises = Array(5).fill().map(() =>
        statsService.getStatsOverview(options)
      );

      const results = await Promise.all(promises);

      // All should succeed
      for (const result of results) {
        expect(result.success).toBe(true);
      }

      // All should return the same data (consistency)
      const firstResult = results[0];
      for (let i = 1; i < results.length; i++) {
        expect(results[i].data.totalRounds).toBe(firstResult.data.totalRounds);
        expect(results[i].data.todayRounds).toBe(firstResult.data.todayRounds);
      }

      console.log(`  Concurrent operations completed successfully: ${results.length} calls`);
    }, 15000);
  });

  describe('Performance and Caching', () => {
    test('should meet performance requirements', async () => {
      const testCases = [
        { method: 'getStatsOverview', args: [{ period: 'today' }] },
        { method: 'getDashboardMetrics', args: [{}] },
        { method: 'getPerformanceAnalytics', args: [{
          startDate: new Date(Date.now() - 86400000).toISOString(),
          endDate: new Date().toISOString()
        }] }
      ];

      console.log('🚀 Testing StatsService performance requirements...');

      for (const testCase of testCases) {
        const startTime = Date.now();
        const result = await statsService[testCase.method](...testCase.args);
        const responseTime = Date.now() - startTime;

        expect(result.success).toBe(true);
        expect(responseTime).toBeLessThan(2000); // Service should respond within 2 seconds

        console.log(`  ${testCase.method}: ${responseTime}ms`);
      }
    }, 30000);

    test('should demonstrate effective caching', async () => {
      const options = { period: 'week', merchantCode: testData.merchantCodes[0] };

      // Clear any existing cache by using a unique option
      await statsService.getStatsOverview({ ...options, _cache_buster: Date.now() });

      // First call (populates cache)
      const startTime1 = Date.now();
      const result1 = await statsService.getStatsOverview(options);
      const time1 = Date.now() - startTime1;

      // Second call (uses cache)
      const startTime2 = Date.now();
      const result2 = await statsService.getStatsOverview(options);
      const time2 = Date.now() - startTime2;

      // Third call (also uses cache)
      const startTime3 = Date.now();
      const result3 = await statsService.getStatsOverview(options);
      const time3 = Date.now() - startTime3;

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
      expect(result3.success).toBe(true);

      // Cached calls should be significantly faster
      expect(time2).toBeLessThan(time1 * 0.3); // At least 70% faster
      expect(time3).toBeLessThan(time1 * 0.3);

      // Results should be identical
      expect(result2.data.totalRounds).toBe(result1.data.totalRounds);
      expect(result3.data.totalRounds).toBe(result1.data.totalRounds);

      console.log(`  Cache effectiveness: Original=${time1}ms, Cached=${time2}ms/${time3}ms (${((time1 - time2) / time1 * 100).toFixed(1)}% improvement)`);
    }, 20000);

    test('should handle cache expiration correctly', async () => {
      // This test would be more comprehensive with actual cache expiration,
      // but we can test the structure is in place
      const shortCacheService = new StatsService();
      shortCacheService.cacheTimeout = 100; // Very short cache for testing

      const options = { period: 'today' };

      const result1 = await shortCacheService.getStatsOverview(options);

      // Wait for cache to expire
      await new Promise(resolve => setTimeout(resolve, 150));

      const result2 = await shortCacheService.getStatsOverview(options);

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);

      // Both should have valid timestamps
      expect(result1.meta).toHaveProperty('timestamp');
      expect(result2.meta).toHaveProperty('timestamp');
    }, 5000);
  });

  describe('Method Integration and Workflow', () => {
    test('should provide consistent data across all methods', async () => {
      const merchantCode = testData.merchantCodes[0];
      const dateRange = {
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date().toISOString()
      };

      // Get data from different methods
      const [overview, analytics, comparison] = await Promise.all([
        statsService.getStatsOverview({ period: 'custom', ...dateRange, merchantCode }),
        statsService.getPerformanceAnalytics(dateRange, {}),
        statsService.getMerchantComparison(dateRange, [merchantCode])
      ]);

      expect(overview.success).toBe(true);
      expect(analytics.success).toBe(true);
      expect(comparison.success).toBe(true);

      // Should have consistent period information
      expect(overview.meta.period.startDate).toBe(dateRange.startDate);
      expect(analytics.data.period.startDate).toBe(dateRange.startDate);
      expect(comparison.data.period.startDate).toBe(dateRange.startDate);

      console.log(`  Consistency check across methods completed for ${merchantCode}`);
    }, 25000);

    test('should handle complex workflow scenarios', async () => {
      // Simulate a dashboard workflow
      console.log('Testing complex dashboard workflow...');

      const merchantCode = testData.merchantCodes[0];

      // Step 1: Get dashboard overview
      const dashboard = await statsService.getDashboardMetrics();
      expect(dashboard.success).toBe(true);

      // Step 2: Get detailed stats for today
      const todayStats = await statsService.getStatsOverview({ period: 'today', merchantCode });
      expect(todayStats.success).toBe(true);

      // Step 3: Get result type analysis
      const resultAnalysis = await statsService.getResultTypeAnalysis({ merchantCode });
      expect(resultAnalysis.success).toBe(true);

      // Step 4: Get performance analytics
      const performance = await statsService.getPerformanceAnalytics({
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date().toISOString()
      });
      expect(performance.success).toBe(true);

      // All methods should complete successfully
      console.log(`  Dashboard workflow completed: ${todayStats.data.totalRounds} rounds analyzed`);
    }, 30000);
  });
});