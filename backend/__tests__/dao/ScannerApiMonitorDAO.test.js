/**
 * ScannerApiMonitorDAO Tests
 * Integration tests for API monitoring and performance tracking
 * Tests all business logic and complex query functionality
 */

const ScannerApiMonitorDAO = require('../../src/dao/ScannerApiMonitorDAO');
const ScannerGameLogDAO = require('../../src/dao/ScannerGameLogDAO');
const { testConnection, executeQuery } = require('../../database/config/database');

describe('ScannerApiMonitorDAO Integration Tests', () => {
  let apiMonitorDAO;
  let gameLogDAO;
  const testPrefix = `api-monitor-test-${Date.now()}`;
  const testRoundIds = [];
  const testApiMonitorIds = [];

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }

    apiMonitorDAO = new ScannerApiMonitorDAO();
    gameLogDAO = new ScannerGameLogDAO();
  });

  afterAll(async () => {
    // Clean up all test data
    try {
      await executeQuery('DELETE FROM scanner_api_monitor WHERE round_id LIKE ?', [`${testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', [`${testPrefix}%`]);
    } catch (error) {
      console.warn('Cleanup warning:', error.message);
    }
  });

  describe('Setup Test Data', () => {
    test('should create test game logs for API monitoring', async () => {
      const testGame = {
        round_id: `${testPrefix}-round-1`,
        shoe_id: `${testPrefix}-shoe`,
        merchant_code: 'API_TEST',
        hall: 'API Monitoring Hall',
        table_no: 'AM001',
        state_sequence: 'S->P->D->I->G',
        start_time: new Date(Date.now() - 3600000), // 1 hour ago
        end_time: new Date(Date.now() - 3580000),
        duration: 1200,
        has_error: false,
        is_completed: true
      };

      const created = await gameLogDAO.create(testGame);
      expect(created).toBeDefined();
      testRoundIds.push(created.round_id);
    }, 15000);

    test('should create test API monitor records', async () => {
      const testApiMonitors = [
        {
          round_id: testRoundIds[0],
          api_type: 'game_result',
          url: 'https://api.test.com/game/result',
          request_method: 'POST',
          response_status: 200,
          latency: 85,
          is_success: true,
          request_body: JSON.stringify({ round_id: testRoundIds[0] }),
          response_body: JSON.stringify({ success: true, result: 'processed' }),
          created_at: new Date(Date.now() - 3500000)
        },
        {
          round_id: testRoundIds[0],
          api_type: 'push_notification',
          url: 'https://push.test.com/notify',
          request_method: 'POST',
          response_status: 500,
          latency: 250,
          is_success: false,
          error_type: 'server_error',
          error_message: 'Internal server error',
          retry_count: 2,
          created_at: new Date(Date.now() - 3400000)
        },
        {
          round_id: testRoundIds[0],
          api_type: 'game_result',
          url: 'https://api.test.com/game/result',
          request_method: 'POST',
          response_status: 200,
          latency: 45,
          is_success: true,
          created_at: new Date(Date.now() - 3300000)
        },
        {
          round_id: testRoundIds[0],
          api_type: 'validation',
          url: 'https://validate.test.com/check',
          request_method: 'GET',
          response_status: 404,
          latency: 120,
          is_success: false,
          error_type: 'not_found',
          error_message: 'Resource not found',
          created_at: new Date(Date.now() - 3200000)
        }
      ];

      for (const monitor of testApiMonitors) {
        const created = await apiMonitorDAO.create(monitor);
        expect(created).toBeDefined();
        testApiMonitorIds.push(created.id);
      }

      expect(testApiMonitorIds).toHaveLength(4);
    }, 15000);
  });

  describe('Basic CRUD Operations', () => {
    test('should create API monitor record successfully', async () => {
      const monitorData = {
        round_id: testRoundIds[0],
        api_type: 'test_api',
        url: 'https://test.example.com/api',
        request_method: 'POST',
        response_status: 200,
        latency: 75,
        is_success: true
      };

      const created = await apiMonitorDAO.createApiMonitor(monitorData);
      expect(created).toBeDefined();
      expect(created.api_type).toBe('test_api');
      expect(created.is_success).toBe(true);
      expect(created.latency).toBe(75);
    }, 10000);

    test('should find API monitor records by round ID', async () => {
      const monitors = await apiMonitorDAO.getApiMonitorData(testRoundIds[0]);

      expect(Array.isArray(monitors)).toBe(true);
      expect(monitors.length).toBeGreaterThan(0);

      for (const monitor of monitors) {
        expect(monitor.round_id).toBe(testRoundIds[0]);
        expect(monitor).toHaveProperty('api_type');
        expect(monitor).toHaveProperty('latency');
        expect(monitor).toHaveProperty('is_success');
      }
    }, 10000);

    test('should find API monitor records by ID', async () => {
      const monitor = await apiMonitorDAO.findById(testApiMonitorIds[0]);

      expect(monitor).toBeDefined();
      expect(monitor.round_id).toBe(testRoundIds[0]);
      expect(monitor.api_type).toBeDefined();
    }, 10000);

    test('should update API monitor record', async () => {
      const updateData = {
        retry_count: 1,
        last_retry_at: new Date()
      };

      const updated = await apiMonitorDAO.update(testApiMonitorIds[0], updateData);
      expect(updated).toBeDefined();
      expect(updated.retry_count).toBe(1);
    }, 10000);
  });

  describe('Performance Analysis Queries', () => {
    test('should get API performance statistics', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        api_type: 'game_result'
      };

      const stats = await apiMonitorDAO.getApiPerformanceStats(filters);

      expect(stats).toBeDefined();
      expect(typeof stats.total_requests).toBe('number');
      expect(typeof stats.successful_requests).toBe('number');
      expect(typeof stats.failed_requests).toBe('number');
      expect(typeof stats.success_rate).toBe('string');
      expect(typeof stats.avg_latency).toBe('number');
      expect(typeof stats.min_latency).toBe('number');
      expect(typeof stats.max_latency).toBe('number');
      expect(typeof stats.http_2xx_rate).toBe('string');
      expect(typeof stats.http_4xx_rate).toBe('string');
      expect(typeof stats.http_5xx_rate).toBe('string');

      expect(stats.total_requests).toBeGreaterThan(0);
    }, 10000);

    test('should get API data by type with pagination', async () => {
      const result = await apiMonitorDAO.getApiDataByType('game_result', {}, {
        page: 1,
        limit: 10,
        orderBy: 'created_at',
        orderDirection: 'DESC'
      });

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);

      for (const record of result.data) {
        expect(record.api_type).toBe('game_result');
      }

      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
    }, 10000);

    test('should get API error analysis', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date()
      };

      const errors = await apiMonitorDAO.getApiErrorAnalysis(filters);

      expect(Array.isArray(errors)).toBe(true);

      for (const error of errors) {
        expect(error).toHaveProperty('api_type');
        expect(error).toHaveProperty('error_type');
        expect(error).toHaveProperty('response_status');
        expect(error).toHaveProperty('error_count');
        expect(error).toHaveProperty('avg_latency');
        expect(error).toHaveProperty('affected_rounds');
        expect(typeof error.error_count).toBe('number');
        expect(error.error_count).toBeGreaterThan(0);
      }
    }, 10000);

    test('should get API latency trends', async () => {
      const options = {
        groupBy: 'hour',
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        api_type: 'game_result'
      };

      const trends = await apiMonitorDAO.getApiLatencyTrends(options);

      expect(Array.isArray(trends)).toBe(true);

      for (const trend of trends) {
        expect(trend).toHaveProperty('time_period');
        expect(trend).toHaveProperty('request_count');
        expect(trend).toHaveProperty('avg_latency');
        expect(trend).toHaveProperty('min_latency');
        expect(trend).toHaveProperty('max_latency');
        expect(typeof trend.request_count).toBe('number');
        expect(typeof trend.avg_latency).toBe('number');
      }
    }, 10000);

    test('should get slow API requests', async () => {
      const options = {
        latencyThreshold: 100, // ms
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date(),
        limit: 50
      };

      const slowRequests = await apiMonitorDAO.getSlowApiRequests(options);

      expect(Array.isArray(slowRequests)).toBe(true);

      for (const request of slowRequests) {
        expect(request).toHaveProperty('round_id');
        expect(request).toHaveProperty('api_type');
        expect(request).toHaveProperty('latency');
        expect(request).toHaveProperty('url');
        expect(request.latency).toBeGreaterThanOrEqual(100);
      }
    }, 10000);

    test('should get API usage by URL', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date()
      };

      const usage = await apiMonitorDAO.getApiUsageByUrl(filters);

      expect(Array.isArray(usage)).toBe(true);

      for (const urlUsage of usage) {
        expect(urlUsage).toHaveProperty('url');
        expect(urlUsage).toHaveProperty('api_type');
        expect(urlUsage).toHaveProperty('total_requests');
        expect(urlUsage).toHaveProperty('successful_requests');
        expect(urlUsage).toHaveProperty('failed_requests');
        expect(urlUsage).toHaveProperty('avg_latency');
        expect(urlUsage).toHaveProperty('success_rate');
        expect(typeof urlUsage.total_requests).toBe('number');
        expect(urlUsage.total_requests).toBeGreaterThan(0);
      }
    }, 10000);

    test('should get API health status', async () => {
      const options = {
        minutes: 60,
        latencyThreshold: 100
      };

      const healthStatus = await apiMonitorDAO.getApiHealthStatus(options);

      expect(healthStatus).toBeDefined();
      expect(typeof healthStatus.total_requests).toBe('number');
      expect(typeof healthStatus.successful_requests).toBe('number');
      expect(typeof healthStatus.failed_requests).toBe('number');
      expect(typeof healthStatus.slow_requests).toBe('number');
      expect(typeof healthStatus.success_rate).toBe('string');
      expect(typeof healthStatus.avg_latency).toBe('number');
      expect(typeof healthStatus.health_score).toBe('string');
      expect(healthStatus).toHaveProperty('status');
      expect(['healthy', 'warning', 'critical']).toContain(healthStatus.status);
    }, 10000);

    test('should get status code distribution', async () => {
      const filters = {
        start_date: new Date(Date.now() - 7200000), // 2 hours ago
        end_date: new Date()
      };

      const distribution = await apiMonitorDAO.getStatusCodeDistribution(filters);

      expect(Array.isArray(distribution)).toBe(true);

      for (const statusGroup of distribution) {
        expect(statusGroup).toHaveProperty('status_code_group');
        expect(statusGroup).toHaveProperty('count');
        expect(statusGroup).toHaveProperty('percentage');
        expect(typeof statusGroup.count).toBe('number');
        expect(statusGroup.count).toBeGreaterThan(0);
      }
    }, 10000);

    test('should get recent API data', async () => {
      const recentData = await apiMonitorDAO.getRecentApiData(30, 'game_result'); // Last 30 minutes

      expect(Array.isArray(recentData)).toBe(true);

      for (const record of recentData) {
        expect(record.api_type).toBe('game_result');
        expect(record).toHaveProperty('round_id');
        expect(record).toHaveProperty('latency');
        expect(record).toHaveProperty('is_success');
        expect(record).toHaveProperty('created_at');

        // Verify it's recent (within last 30 minutes)
        const timeDiff = Date.now() - new Date(record.created_at).getTime();
        expect(timeDiff).toBeLessThanOrEqual(30 * 60 * 1000); // 30 minutes in ms
      }
    }, 10000);
  });

  describe('Error Handling', () => {
    test('should handle non-existent round ID gracefully', async () => {
      const monitors = await apiMonitorDAO.getApiMonitorData('non-existent-round');
      expect(Array.isArray(monitors)).toBe(true);
      expect(monitors).toHaveLength(0);
    }, 10000);

    test('should handle invalid API type filter gracefully', async () => {
      const result = await apiMonitorDAO.getApiDataByType('NON_EXISTENT_TYPE');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(result.data).toHaveLength(0);
    }, 10000);

    test('should handle empty date range filters', async () => {
      const stats = await apiMonitorDAO.getApiPerformanceStats({
        start_date: new Date(Date.now() + 86400000), // Tomorrow
        end_date: new Date(Date.now() + 172800000)   // Day after tomorrow
      });

      expect(stats).toBeDefined();
      expect(stats.total_requests).toBe(0);
      expect(stats.success_rate).toBe('0.00');
    }, 10000);

    test('should handle non-existent ID in findById', async () => {
      const monitor = await apiMonitorDAO.findById(99999999);
      expect(monitor).toBeNull();
    }, 10000);
  });

  describe('Data Validation', () => {
    test('should validate required fields in createApiMonitor', async () => {
      const invalidData = {
        // Missing required fields
        api_type: 'test',
        latency: 100
      };

      await expect(apiMonitorDAO.createApiMonitor(invalidData))
        .rejects.toThrow();
    }, 10000);

    test('should handle negative latency values', async () => {
      const monitorData = {
        round_id: testRoundIds[0],
        api_type: 'test_negative',
        url: 'https://test.example.com/negative',
        request_method: 'POST',
        response_status: 200,
        latency: -10, // Invalid negative latency
        is_success: true
      };

      await expect(apiMonitorDAO.createApiMonitor(monitorData))
        .rejects.toThrow();
    }, 10000);

    test('should handle invalid HTTP status codes', async () => {
      const monitorData = {
        round_id: testRoundIds[0],
        api_type: 'test_invalid_status',
        url: 'https://test.example.com/invalid',
        request_method: 'POST',
        response_status: 999, // Invalid status code
        latency: 50,
        is_success: false
      };

      await expect(apiMonitorDAO.createApiMonitor(monitorData))
        .rejects.toThrow();
    }, 10000);
  });

  describe('Performance Requirements', () => {
    test('should execute getApiMonitorData within 100ms', async () => {
      const startTime = Date.now();
      await apiMonitorDAO.getApiMonitorData(testRoundIds[0]);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);

    test('should execute getApiPerformanceStats within 100ms', async () => {
      const startTime = Date.now();
      await apiMonitorDAO.getApiPerformanceStats({
        api_type: 'game_result'
      });
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);

    test('should execute getRecentApiData within 100ms', async () => {
      const startTime = Date.now();
      await apiMonitorDAO.getRecentApiData(10);
      const endTime = Date.now();

      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);
    }, 10000);
  });
});