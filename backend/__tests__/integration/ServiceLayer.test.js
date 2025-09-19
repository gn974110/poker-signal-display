/**
 * Service Layer Integration Tests
 * Tests all service classes with real database integration
 * Covers AggregationService, CacheService, MonitoringService, and GameService
 */

const { testConnection } = require('../../database/config/database');
const TestDataFixtures = require('../fixtures/TestDataFixtures');

// Import services
const AggregationService = require('../../src/services/AggregationService');
const CacheService = require('../../src/services/CacheService');
const MonitoringService = require('../../src/services/MonitoringService');
const GameService = require('../../src/services/GameService');

describe('Service Layer Integration Tests', () => {
  let aggregationService, cacheService, monitoringService, gameService;
  let testFixtures;
  const testPrefix = `service-test-${Date.now()}`;

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }

    // Initialize services
    aggregationService = new AggregationService();
    cacheService = new CacheService();
    monitoringService = new MonitoringService();
    gameService = new GameService();

    // Create test data fixtures
    testFixtures = new TestDataFixtures(testPrefix);
    await testFixtures.createTestGameBatch(25, {
      merchantCode: 'SERVICE_TEST',
      shoeId: `${testPrefix}-shoe-main`,
      hall: 'Service Test Hall'
    });

    console.log('Service layer test data created successfully');
  }, 60000);

  afterAll(async () => {
    // Clean up test data
    if (testFixtures) {
      await testFixtures.cleanup();
    }
  });

  describe('AggregationService', () => {
    test('should get comprehensive dashboard data', async () => {
      const options = {
        startTime: new Date(Date.now() - 3600000), // 1 hour ago
        endTime: new Date(),
        merchantCode: 'SERVICE_TEST'
      };

      const dashboardData = await aggregationService.getDashboardData(options);

      expect(dashboardData).toBeDefined();
      expect(dashboardData).toHaveProperty('timestamp');
      expect(dashboardData).toHaveProperty('period');
      expect(dashboardData).toHaveProperty('overview');
      expect(dashboardData).toHaveProperty('games');
      expect(dashboardData).toHaveProperty('performance');
      expect(dashboardData).toHaveProperty('results');
      expect(dashboardData).toHaveProperty('trends');

      // Verify overview metrics
      expect(dashboardData.overview).toHaveProperty('total_games');
      expect(dashboardData.overview).toHaveProperty('active_tables');
      expect(dashboardData.overview).toHaveProperty('avg_game_duration');

      // Verify games aggregation
      expect(dashboardData.games).toHaveProperty('game_count');
      expect(dashboardData.games).toHaveProperty('completion_rate');

      // Verify performance metrics
      expect(dashboardData.performance).toHaveProperty('avg_latency');
      expect(dashboardData.performance).toHaveProperty('error_rate');

      console.log(`Dashboard data aggregated: ${dashboardData.overview.total_games} games`);
    }, 20000);

    test('should get statistical summary with grouping', async () => {
      const dateRange = {
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      };

      const groupBy = {
        by_hour: true,
        by_table: true,
        by_result: true
      };

      const summary = await aggregationService.getStatisticalSummary(dateRange, groupBy);

      expect(summary).toBeDefined();
      expect(summary).toHaveProperty('total_games');
      expect(summary).toHaveProperty('time_periods');
      expect(summary).toHaveProperty('by_table');
      expect(summary).toHaveProperty('by_result');

      if (summary.time_periods) {
        expect(Array.isArray(summary.time_periods)).toBe(true);
      }

      if (summary.by_table) {
        expect(Array.isArray(summary.by_table)).toBe(true);
      }

      if (summary.by_result) {
        expect(Array.isArray(summary.by_result)).toBe(true);
      }

      console.log(`Statistical summary: ${summary.total_games} games analyzed`);
    }, 15000);

    test('should get merchant comparison analytics', async () => {
      const dateRange = {
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      };

      const merchantCodes = ['SERVICE_TEST'];
      const comparison = await aggregationService.getMerchantComparison(dateRange, merchantCodes);

      expect(comparison).toBeDefined();
      expect(comparison).toHaveProperty('merchants');
      expect(comparison).toHaveProperty('comparison_metrics');
      expect(comparison).toHaveProperty('rankings');

      expect(Array.isArray(comparison.merchants)).toBe(true);

      for (const merchant of comparison.merchants) {
        expect(merchant).toHaveProperty('merchant_code');
        expect(merchant).toHaveProperty('total_games');
        expect(merchant).toHaveProperty('performance_score');
      }

      console.log(`Merchant comparison: ${comparison.merchants.length} merchants analyzed`);
    }, 15000);

    test('should get table analytics', async () => {
      const filters = {
        merchant_code: 'SERVICE_TEST',
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      };

      const tableAnalytics = await aggregationService.getTableAnalytics(filters);

      expect(tableAnalytics).toBeDefined();
      expect(tableAnalytics).toHaveProperty('tables');
      expect(tableAnalytics).toHaveProperty('summary');

      expect(Array.isArray(tableAnalytics.tables)).toBe(true);

      for (const table of tableAnalytics.tables) {
        expect(table).toHaveProperty('table_no');
        expect(table).toHaveProperty('total_games');
        expect(table).toHaveProperty('performance_metrics');
      }

      expect(tableAnalytics.summary).toHaveProperty('total_tables');
      expect(tableAnalytics.summary).toHaveProperty('avg_games_per_table');

      console.log(`Table analytics: ${tableAnalytics.tables.length} tables analyzed`);
    }, 15000);

    test('should get hourly patterns', async () => {
      const dateRange = {
        start_date: new Date(Date.now() - 86400000), // 24 hours ago
        end_date: new Date()
      };

      const patterns = await aggregationService.getHourlyPatterns(dateRange, 'UTC');

      expect(patterns).toBeDefined();
      expect(patterns).toHaveProperty('hourly_data');
      expect(patterns).toHaveProperty('peak_hours');
      expect(patterns).toHaveProperty('patterns_analysis');

      expect(Array.isArray(patterns.hourly_data)).toBe(true);

      for (const hourData of patterns.hourly_data) {
        expect(hourData).toHaveProperty('hour');
        expect(hourData).toHaveProperty('game_count');
        expect(hourData).toHaveProperty('avg_duration');
      }

      expect(patterns.peak_hours).toHaveProperty('busiest_hour');
      expect(patterns.peak_hours).toHaveProperty('quietest_hour');

      console.log(`Hourly patterns: ${patterns.hourly_data.length} hours analyzed`);
    }, 15000);

    test('should calculate revenue impact analysis', async () => {
      const dateRange = {
        start_date: new Date(Date.now() - 86400000), // 24 hours ago
        end_date: new Date()
      };

      const filters = {
        merchant_code: 'SERVICE_TEST'
      };

      const revenueImpact = await aggregationService.getRevenueImpact(dateRange, filters);

      expect(revenueImpact).toBeDefined();
      expect(revenueImpact).toHaveProperty('revenue_metrics');
      expect(revenueImpact).toHaveProperty('impact_factors');
      expect(revenueImpact).toHaveProperty('recommendations');

      expect(revenueImpact.revenue_metrics).toHaveProperty('total_games');
      expect(revenueImpact.revenue_metrics).toHaveProperty('revenue_per_game');

      expect(Array.isArray(revenueImpact.impact_factors)).toBe(true);
      expect(Array.isArray(revenueImpact.recommendations)).toBe(true);

      console.log(`Revenue impact: ${revenueImpact.revenue_metrics.total_games} games analyzed`);
    }, 15000);
  });

  describe('CacheService', () => {
    test('should cache and retrieve data correctly', async () => {
      const testKey = `${testPrefix}-cache-test`;
      const testData = { message: 'test data', timestamp: Date.now() };

      // Set cache
      await cacheService.set(testKey, testData, 60000); // 1 minute

      // Get from cache
      const cachedData = await cacheService.get(testKey);

      expect(cachedData).toBeDefined();
      expect(cachedData.message).toBe(testData.message);
      expect(cachedData.timestamp).toBe(testData.timestamp);

      console.log('Cache set and retrieved successfully');
    }, 10000);

    test('should handle cache expiration', async () => {
      const testKey = `${testPrefix}-cache-expire-test`;
      const testData = { message: 'expiring data' };

      // Set cache with very short expiration
      await cacheService.set(testKey, testData, 100); // 100ms

      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 200));

      // Try to get expired data
      const expiredData = await cacheService.get(testKey);

      expect(expiredData).toBeNull();

      console.log('Cache expiration handled correctly');
    }, 10000);

    test('should invalidate cache patterns', async () => {
      const baseKey = `${testPrefix}-pattern`;
      const keys = [`${baseKey}-1`, `${baseKey}-2`, `${baseKey}-3`];

      // Set multiple cache entries
      for (const key of keys) {
        await cacheService.set(key, { data: key }, 60000);
      }

      // Verify all are cached
      for (const key of keys) {
        const data = await cacheService.get(key);
        expect(data).toBeDefined();
      }

      // Invalidate pattern
      await cacheService.invalidatePattern(`${baseKey}*`);

      // Verify all are invalidated
      for (const key of keys) {
        const data = await cacheService.get(key);
        expect(data).toBeNull();
      }

      console.log('Cache pattern invalidation successful');
    }, 10000);

    test('should handle cache statistics', async () => {
      const stats = await cacheService.getStats();

      expect(stats).toBeDefined();
      expect(stats).toHaveProperty('total_keys');
      expect(stats).toHaveProperty('memory_usage');
      expect(stats).toHaveProperty('hit_rate');
      expect(stats).toHaveProperty('miss_rate');

      expect(typeof stats.total_keys).toBe('number');
      expect(typeof stats.memory_usage).toBe('number');

      console.log(`Cache stats: ${stats.total_keys} keys, ${stats.memory_usage} bytes`);
    }, 10000);

    test('should perform cache health check', async () => {
      const health = await cacheService.healthCheck();

      expect(health).toBeDefined();
      expect(health).toHaveProperty('status');
      expect(health).toHaveProperty('latency');
      expect(health).toHaveProperty('memory_usage');

      expect(['healthy', 'warning', 'critical']).toContain(health.status);
      expect(typeof health.latency).toBe('number');

      console.log(`Cache health: ${health.status}, latency: ${health.latency}ms`);
    }, 10000);
  });

  describe('MonitoringService', () => {
    test('should get real-time system metrics', async () => {
      const metrics = await monitoringService.getSystemMetrics();

      expect(metrics).toBeDefined();
      expect(metrics).toHaveProperty('timestamp');
      expect(metrics).toHaveProperty('database');
      expect(metrics).toHaveProperty('performance');
      expect(metrics).toHaveProperty('errors');

      expect(metrics.database).toHaveProperty('connections');
      expect(metrics.database).toHaveProperty('query_performance');

      expect(metrics.performance).toHaveProperty('avg_response_time');
      expect(metrics.performance).toHaveProperty('throughput');

      expect(Array.isArray(metrics.errors.recent_errors)).toBe(true);

      console.log(`System metrics: DB connections: ${metrics.database.connections.active}`);
    }, 10000);

    test('should monitor API performance', async () => {
      const timeframe = {
        start_time: new Date(Date.now() - 3600000), // 1 hour ago
        end_time: new Date()
      };

      const apiMetrics = await monitoringService.getApiPerformanceMetrics(timeframe);

      expect(apiMetrics).toBeDefined();
      expect(apiMetrics).toHaveProperty('summary');
      expect(apiMetrics).toHaveProperty('by_endpoint');
      expect(apiMetrics).toHaveProperty('performance_trends');

      expect(apiMetrics.summary).toHaveProperty('total_requests');
      expect(apiMetrics.summary).toHaveProperty('avg_response_time');
      expect(apiMetrics.summary).toHaveProperty('error_rate');

      expect(Array.isArray(apiMetrics.by_endpoint)).toBe(true);

      console.log(`API metrics: ${apiMetrics.summary.total_requests} requests monitored`);
    }, 10000);

    test('should detect system alerts', async () => {
      const alerts = await monitoringService.getActiveAlerts();

      expect(alerts).toBeDefined();
      expect(Array.isArray(alerts)).toBe(true);

      for (const alert of alerts) {
        expect(alert).toHaveProperty('type');
        expect(alert).toHaveProperty('severity');
        expect(alert).toHaveProperty('message');
        expect(alert).toHaveProperty('timestamp');
        expect(['info', 'warning', 'error', 'critical']).toContain(alert.severity);
      }

      console.log(`Active alerts: ${alerts.length} alerts detected`);
    }, 10000);

    test('should generate health summary', async () => {
      const healthSummary = await monitoringService.getHealthSummary();

      expect(healthSummary).toBeDefined();
      expect(healthSummary).toHaveProperty('overall_status');
      expect(healthSummary).toHaveProperty('components');
      expect(healthSummary).toHaveProperty('metrics');
      expect(healthSummary).toHaveProperty('recommendations');

      expect(['healthy', 'degraded', 'unhealthy']).toContain(healthSummary.overall_status);
      expect(Array.isArray(healthSummary.components)).toBe(true);
      expect(Array.isArray(healthSummary.recommendations)).toBe(true);

      for (const component of healthSummary.components) {
        expect(component).toHaveProperty('name');
        expect(component).toHaveProperty('status');
        expect(component).toHaveProperty('last_check');
      }

      console.log(`Health summary: ${healthSummary.overall_status} status`);
    }, 10000);

    test('should track resource usage', async () => {
      const resourceUsage = await monitoringService.getResourceUsage();

      expect(resourceUsage).toBeDefined();
      expect(resourceUsage).toHaveProperty('cpu');
      expect(resourceUsage).toHaveProperty('memory');
      expect(resourceUsage).toHaveProperty('disk');
      expect(resourceUsage).toHaveProperty('network');

      expect(resourceUsage.cpu).toHaveProperty('usage_percent');
      expect(resourceUsage.memory).toHaveProperty('used_mb');
      expect(resourceUsage.memory).toHaveProperty('total_mb');

      expect(typeof resourceUsage.cpu.usage_percent).toBe('number');
      expect(typeof resourceUsage.memory.used_mb).toBe('number');

      console.log(`Resource usage: CPU: ${resourceUsage.cpu.usage_percent}%, Memory: ${resourceUsage.memory.used_mb}MB`);
    }, 10000);
  });

  describe('GameService', () => {
    test('should get game analytics', async () => {
      const filters = {
        merchant_code: 'SERVICE_TEST',
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      };

      const analytics = await gameService.getGameAnalytics(filters);

      expect(analytics).toBeDefined();
      expect(analytics).toHaveProperty('game_statistics');
      expect(analytics).toHaveProperty('result_distribution');
      expect(analytics).toHaveProperty('performance_metrics');

      expect(analytics.game_statistics).toHaveProperty('total_games');
      expect(analytics.game_statistics).toHaveProperty('completed_games');
      expect(analytics.game_statistics).toHaveProperty('avg_duration');

      expect(analytics.result_distribution).toHaveProperty('banker_wins');
      expect(analytics.result_distribution).toHaveProperty('player_wins');
      expect(analytics.result_distribution).toHaveProperty('ties');

      console.log(`Game analytics: ${analytics.game_statistics.total_games} games analyzed`);
    }, 15000);

    test('should process game insights', async () => {
      const options = {
        merchant_code: 'SERVICE_TEST',
        analysis_type: 'comprehensive',
        include_predictions: true
      };

      const insights = await gameService.getGameInsights(options);

      expect(insights).toBeDefined();
      expect(insights).toHaveProperty('patterns');
      expect(insights).toHaveProperty('anomalies');
      expect(insights).toHaveProperty('trends');

      if (options.include_predictions) {
        expect(insights).toHaveProperty('predictions');
      }

      expect(Array.isArray(insights.patterns)).toBe(true);
      expect(Array.isArray(insights.anomalies)).toBe(true);

      console.log(`Game insights: ${insights.patterns.length} patterns, ${insights.anomalies.length} anomalies`);
    }, 15000);

    test('should validate game data integrity', async () => {
      const validationOptions = {
        merchant_code: 'SERVICE_TEST',
        check_referential_integrity: true,
        check_data_consistency: true,
        check_business_rules: true
      };

      const validation = await gameService.validateDataIntegrity(validationOptions);

      expect(validation).toBeDefined();
      expect(validation).toHaveProperty('is_valid');
      expect(validation).toHaveProperty('validation_results');
      expect(validation).toHaveProperty('issues_found');

      expect(typeof validation.is_valid).toBe('boolean');
      expect(Array.isArray(validation.validation_results)).toBe(true);
      expect(Array.isArray(validation.issues_found)).toBe(true);

      for (const result of validation.validation_results) {
        expect(result).toHaveProperty('check_type');
        expect(result).toHaveProperty('status');
        expect(result).toHaveProperty('details');
      }

      console.log(`Data validation: ${validation.is_valid ? 'PASSED' : 'FAILED'}, ${validation.issues_found.length} issues`);
    }, 15000);
  });

  describe('Service Integration', () => {
    test('should coordinate between services for complex operations', async () => {
      // Test service coordination: GameService -> AggregationService -> CacheService -> MonitoringService
      const filters = {
        merchant_code: 'SERVICE_TEST',
        start_date: new Date(Date.now() - 3600000),
        end_date: new Date()
      };

      // 1. Get game analytics
      const gameAnalytics = await gameService.getGameAnalytics(filters);
      expect(gameAnalytics).toBeDefined();

      // 2. Get aggregated dashboard data
      const dashboardData = await aggregationService.getDashboardData({
        startTime: filters.start_date,
        endTime: filters.end_date,
        merchantCode: filters.merchant_code
      });
      expect(dashboardData).toBeDefined();

      // 3. Cache the combined data
      const combinedData = {
        analytics: gameAnalytics,
        dashboard: dashboardData,
        timestamp: new Date()
      };

      const cacheKey = `${testPrefix}-integrated-data`;
      await cacheService.set(cacheKey, combinedData, 300000); // 5 minutes

      // 4. Verify cached data
      const cachedData = await cacheService.get(cacheKey);
      expect(cachedData).toBeDefined();
      expect(cachedData.analytics).toBeDefined();
      expect(cachedData.dashboard).toBeDefined();

      // 5. Monitor the operation
      const systemMetrics = await monitoringService.getSystemMetrics();
      expect(systemMetrics).toBeDefined();

      console.log('Service integration test completed successfully');
    }, 25000);

    test('should handle service failures gracefully', async () => {
      // Test error handling and resilience between services
      const invalidFilters = {
        merchant_code: 'INVALID_MERCHANT_THAT_DOES_NOT_EXIST',
        start_date: new Date(Date.now() + 86400000), // Tomorrow (future date)
        end_date: new Date(Date.now() + 172800000)   // Day after tomorrow
      };

      // Services should handle invalid data gracefully
      const analytics = await gameService.getGameAnalytics(invalidFilters);
      expect(analytics).toBeDefined();
      expect(analytics.game_statistics.total_games).toBe(0);

      const dashboardData = await aggregationService.getDashboardData({
        startTime: invalidFilters.start_date,
        endTime: invalidFilters.end_date,
        merchantCode: invalidFilters.merchant_code
      });
      expect(dashboardData).toBeDefined();
      expect(dashboardData.overview.total_games).toBe(0);

      console.log('Service error handling test completed successfully');
    }, 15000);
  });

  describe('Performance Validation', () => {
    test('should meet service performance requirements', async () => {
      const performanceTests = [
        {
          name: 'GameService.getGameAnalytics',
          operation: () => gameService.getGameAnalytics({ merchant_code: 'SERVICE_TEST' }),
          maxTime: 200
        },
        {
          name: 'AggregationService.getDashboardData',
          operation: () => aggregationService.getDashboardData({
            startTime: new Date(Date.now() - 3600000),
            endTime: new Date()
          }),
          maxTime: 500
        },
        {
          name: 'CacheService.get',
          operation: async () => {
            await cacheService.set('perf-test', { data: 'test' }, 60000);
            return cacheService.get('perf-test');
          },
          maxTime: 50
        },
        {
          name: 'MonitoringService.getSystemMetrics',
          operation: () => monitoringService.getSystemMetrics(),
          maxTime: 100
        }
      ];

      for (const test of performanceTests) {
        const startTime = Date.now();
        const result = await test.operation();
        const endTime = Date.now();
        const executionTime = endTime - startTime;

        expect(result).toBeDefined();
        expect(executionTime).toBeLessThan(test.maxTime);

        console.log(`${test.name}: ${executionTime}ms (limit: ${test.maxTime}ms)`);
      }
    }, 30000);
  });
});