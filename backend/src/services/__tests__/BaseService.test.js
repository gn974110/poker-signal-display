/**
 * BaseService Test Suite
 * Comprehensive tests for BaseService functionality
 */

const BaseService = require('../BaseService');
const { getDAOFactory } = require('../../dao');

// Mock DAO Factory
jest.mock('../../dao', () => ({
  getDAOFactory: jest.fn()
}));

describe('BaseService', () => {
  let baseService;
  let mockDAOFactory;

  beforeEach(() => {
    baseService = new BaseService();
    mockDAOFactory = {
      getDAO: jest.fn()
    };
    getDAOFactory.mockResolvedValue(mockDAOFactory);
  });

  afterEach(() => {
    jest.clearAllMocks();
    baseService.cleanup();
  });

  describe('Initialization', () => {
    test('should initialize DAO factory successfully', async () => {
      await baseService.initialize();

      expect(getDAOFactory).toHaveBeenCalledTimes(1);
      expect(baseService.daoFactory).toBe(mockDAOFactory);
    });

    test('should not reinitialize if already initialized', async () => {
      await baseService.initialize();
      await baseService.initialize();

      expect(getDAOFactory).toHaveBeenCalledTimes(1);
    });

    test('should throw error when getting DAO without initialization', () => {
      expect(() => baseService.getDAO('TestDAO')).toThrow('Service not initialized');
    });
  });

  describe('DAO Management', () => {
    beforeEach(async () => {
      await baseService.initialize();
    });

    test('should get DAO instance successfully', () => {
      const mockDAO = { findById: jest.fn() };
      mockDAOFactory.getDAO.mockReturnValue(mockDAO);

      const dao = baseService.getDAO('TestDAO');

      expect(mockDAOFactory.getDAO).toHaveBeenCalledWith('TestDAO');
      expect(dao).toBe(mockDAO);
    });
  });

  describe('Operation Execution', () => {
    beforeEach(async () => {
      await baseService.initialize();
    });

    test('should execute operation successfully', async () => {
      const mockOperation = jest.fn().mockResolvedValue('test result');
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const result = await baseService.executeOperation(
        mockOperation,
        'testOperation',
        { testContext: true }
      );

      expect(result).toBe('test result');
      expect(mockOperation).toHaveBeenCalledTimes(1);
      expect(consoleSpy).toHaveBeenCalledWith(
        'Service Operation:',
        expect.objectContaining({
          service: 'BaseService',
          operation: 'testOperation',
          status: 'success',
          testContext: true
        })
      );

      consoleSpy.mockRestore();
    });

    test('should handle operation errors', async () => {
      const mockOperation = jest.fn().mockRejectedValue(new Error('Test error'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await expect(
        baseService.executeOperation(mockOperation, 'testOperation')
      ).rejects.toThrow('testOperation failed: Test error');

      expect(consoleSpy).toHaveBeenCalledWith(
        'Service Operation Error:',
        expect.objectContaining({
          service: 'BaseService',
          operation: 'testOperation',
          status: 'error',
          error: 'Test error'
        })
      );

      consoleSpy.mockRestore();
    });

    test('should log slow operations', async () => {
      const mockOperation = jest.fn().mockImplementation(() =>
        new Promise(resolve => setTimeout(() => resolve('result'), 1100))
      );
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      const result = await baseService.executeOperation(mockOperation, 'slowOperation');

      expect(result).toBe('result');
      expect(consoleSpy).toHaveBeenCalledWith(
        'Service Operation Slow:',
        expect.objectContaining({
          service: 'BaseService',
          operation: 'slowOperation',
          status: 'success'
        })
      );

      consoleSpy.mockRestore();
    });
  });

  describe('Caching', () => {
    test('should cache and retrieve data', async () => {
      const mockOperation = jest.fn().mockResolvedValue('cached data');

      // First call should execute operation
      const result1 = await baseService.getCached('test-key', mockOperation);
      expect(result1).toBe('cached data');
      expect(mockOperation).toHaveBeenCalledTimes(1);

      // Second call should return cached data
      const result2 = await baseService.getCached('test-key', mockOperation);
      expect(result2).toBe('cached data');
      expect(mockOperation).toHaveBeenCalledTimes(1); // Not called again
    });

    test('should respect TTL and expire cache', async () => {
      const mockOperation = jest.fn()
        .mockResolvedValueOnce('first call')
        .mockResolvedValueOnce('second call');

      // Cache with 50ms TTL
      const result1 = await baseService.getCached('test-key', mockOperation, 50);
      expect(result1).toBe('first call');

      // Wait for cache to expire
      await new Promise(resolve => setTimeout(resolve, 60));

      // Should execute operation again
      const result2 = await baseService.getCached('test-key', mockOperation, 50);
      expect(result2).toBe('second call');
      expect(mockOperation).toHaveBeenCalledTimes(2);
    });

    test('should clear cache by key', () => {
      baseService.cache.set('key1', { data: 'data1', timestamp: Date.now() });
      baseService.cache.set('key2', { data: 'data2', timestamp: Date.now() });

      baseService.clearCache('key1');

      expect(baseService.cache.has('key1')).toBe(false);
      expect(baseService.cache.has('key2')).toBe(true);
    });

    test('should clear cache by pattern', () => {
      baseService.cache.set('user:123', { data: 'user data', timestamp: Date.now() });
      baseService.cache.set('user:456', { data: 'user data', timestamp: Date.now() });
      baseService.cache.set('product:789', { data: 'product data', timestamp: Date.now() });

      baseService.clearCache(/^user:/);

      expect(baseService.cache.has('user:123')).toBe(false);
      expect(baseService.cache.has('user:456')).toBe(false);
      expect(baseService.cache.has('product:789')).toBe(true);
    });

    test('should clear all cache', () => {
      baseService.cache.set('key1', { data: 'data1', timestamp: Date.now() });
      baseService.cache.set('key2', { data: 'data2', timestamp: Date.now() });

      baseService.clearCache();

      expect(baseService.cache.size).toBe(0);
    });
  });

  describe('Validation', () => {
    test('should validate required parameters successfully', () => {
      const params = { name: 'test', id: 123 };
      const required = ['name', 'id'];

      expect(() => baseService.validateRequired(params, required)).not.toThrow();
    });

    test('should throw error for missing required parameters', () => {
      const params = { name: 'test' };
      const required = ['name', 'id'];

      expect(() => baseService.validateRequired(params, required))
        .toThrow('Missing required parameters: id');
    });

    test('should validate date range successfully', () => {
      const dateRange = {
        startDate: '2023-01-01T00:00:00.000Z',
        endDate: '2023-01-02T00:00:00.000Z'
      };

      const result = baseService.validateDateRange(dateRange);

      expect(result.startDate).toBe(dateRange.startDate);
      expect(result.endDate).toBe(dateRange.endDate);
      expect(result.start).toBeInstanceOf(Date);
      expect(result.end).toBeInstanceOf(Date);
    });

    test('should throw error for invalid date range', () => {
      const dateRange = {
        startDate: '2023-01-02T00:00:00.000Z',
        endDate: '2023-01-01T00:00:00.000Z'
      };

      expect(() => baseService.validateDateRange(dateRange))
        .toThrow('startDate must be before endDate');
    });

    test('should throw error for date range exceeding limit', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2025-01-01'); // More than 1 year

      const dateRange = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      };

      expect(() => baseService.validateDateRange(dateRange))
        .toThrow('Date range cannot exceed 1 year');
    });

    test('should validate pagination parameters', () => {
      const pagination = {
        page: '2',
        limit: '50',
        orderBy: 'created_at',
        orderDirection: 'asc'
      };

      const result = baseService.validatePagination(pagination);

      expect(result.page).toBe(2);
      expect(result.limit).toBe(50);
      expect(result.orderBy).toBe('created_at');
      expect(result.orderDirection).toBe('ASC');
      expect(result.offset).toBe(50);
    });

    test('should apply default pagination values', () => {
      const result = baseService.validatePagination({});

      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.orderBy).toBe('created_at');
      expect(result.orderDirection).toBe('DESC');
      expect(result.offset).toBe(0);
    });

    test('should enforce pagination limits', () => {
      const pagination = {
        page: 0,
        limit: 200,
        orderDirection: 'invalid'
      };

      const result = baseService.validatePagination(pagination);

      expect(result.page).toBe(1); // Minimum 1
      expect(result.limit).toBe(100); // Maximum 100
      expect(result.orderDirection).toBe('DESC'); // Default for invalid
    });
  });

  describe('Response Formatting', () => {
    test('should format successful response', () => {
      const data = { id: 1, name: 'test' };
      const meta = { total: 1 };

      const response = baseService.formatResponse(data, meta);

      expect(response.success).toBe(true);
      expect(response.data).toBe(data);
      expect(response.meta.total).toBe(1);
      expect(response.meta.service).toBe('BaseService');
      expect(response.meta.timestamp).toBeDefined();
    });

    test('should format error response', () => {
      const response = baseService.formatError(
        'Test error',
        'TEST_ERROR',
        { field: 'name' }
      );

      expect(response.success).toBe(false);
      expect(response.error.message).toBe('Test error');
      expect(response.error.code).toBe('TEST_ERROR');
      expect(response.error.details.field).toBe('name');
      expect(response.error.service).toBe('BaseService');
      expect(response.error.timestamp).toBeDefined();
    });
  });

  describe('Parallel Execution', () => {
    test('should execute operations in parallel successfully', async () => {
      const operations = [
        {
          name: 'op1',
          operation: jest.fn().mockResolvedValue('result1')
        },
        {
          name: 'op2',
          operation: jest.fn().mockResolvedValue('result2')
        }
      ];

      const results = await baseService.executeParallel(operations);

      expect(results.op1.success).toBe(true);
      expect(results.op1.data).toBe('result1');
      expect(results.op2.success).toBe(true);
      expect(results.op2.data).toBe('result2');
    });

    test('should handle mixed success and failure in parallel execution', async () => {
      const operations = [
        {
          name: 'success',
          operation: jest.fn().mockResolvedValue('result')
        },
        {
          name: 'failure',
          operation: jest.fn().mockRejectedValue(new Error('Test error'))
        }
      ];

      const results = await baseService.executeParallel(operations);

      expect(results.success.success).toBe(true);
      expect(results.success.data).toBe('result');
      expect(results.failure.success).toBe(false);
      expect(results.failure.error).toContain('Test error');
    });
  });

  describe('Cleanup', () => {
    test('should cleanup resources', () => {
      baseService.cache.set('test', { data: 'test', timestamp: Date.now() });
      baseService.daoFactory = mockDAOFactory;

      baseService.cleanup();

      expect(baseService.cache.size).toBe(0);
      expect(baseService.daoFactory).toBeNull();
    });
  });
});