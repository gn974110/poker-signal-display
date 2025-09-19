/**
 * ServiceFactory Test Suite
 * Tests for service factory initialization and management
 */

const {
  ServiceFactory,
  getServiceFactory,
  initializeServices,
  resetServiceFactory
} = require('../index');

describe('ServiceFactory', () => {
  let serviceFactory;

  beforeEach(() => {
    resetServiceFactory();
    serviceFactory = new ServiceFactory();
  });

  afterEach(() => {
    if (serviceFactory && serviceFactory.initialized) {
      serviceFactory.cleanup();
    }
    resetServiceFactory();
  });

  describe('Initialization', () => {
    test('should initialize all services successfully', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await serviceFactory.initialize();

      expect(serviceFactory.initialized).toBe(true);
      expect(serviceFactory.services.size).toBe(4); // BaseService excluded, 4 concrete services
      expect(consoleSpy).toHaveBeenCalledWith('All services initialized successfully');

      consoleSpy.mockRestore();
    });

    test('should not reinitialize if already initialized', async () => {
      await serviceFactory.initialize();
      const servicesSize = serviceFactory.services.size;

      await serviceFactory.initialize();

      expect(serviceFactory.services.size).toBe(servicesSize);
    });

    test('should handle initialization errors', async () => {
      // Mock a service that fails to initialize
      const originalGameService = require('../GameService');
      jest.doMock('../GameService', () => {
        return class MockGameService {
          async initialize() {
            throw new Error('Initialization failed');
          }
        };
      });

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      await expect(serviceFactory.initialize()).rejects.toThrow('Service factory initialization failed');
      expect(consoleErrorSpy).toHaveBeenCalledWith('Service initialization failed:', expect.any(Error));

      consoleErrorSpy.mockRestore();
      jest.unmock('../GameService');
    });
  });

  describe('Service Management', () => {
    beforeEach(async () => {
      await serviceFactory.initialize();
    });

    test('should get service by name', () => {
      const gameService = serviceFactory.getService('game');
      expect(gameService).toBeDefined();
      expect(gameService.constructor.name).toBe('GameService');
    });

    test('should throw error for non-existent service', () => {
      expect(() => serviceFactory.getService('nonexistent'))
        .toThrow("Service 'nonexistent' not found");
    });

    test('should throw error when getting service before initialization', () => {
      const uninitializedFactory = new ServiceFactory();

      expect(() => uninitializedFactory.getService('game'))
        .toThrow('ServiceFactory not initialized');
    });

    test('should get all services', () => {
      const services = serviceFactory.getAllServices();

      expect(services.game).toBeDefined();
      expect(services.monitoring).toBeDefined();
      expect(services.aggregation).toBeDefined();
      expect(services.cache).toBeDefined();
    });

    test('should throw error when getting all services before initialization', () => {
      const uninitializedFactory = new ServiceFactory();

      expect(() => uninitializedFactory.getAllServices())
        .toThrow('ServiceFactory not initialized');
    });
  });

  describe('Health Check', () => {
    test('should return unhealthy when not initialized', async () => {
      const health = await serviceFactory.healthCheck();

      expect(health.healthy).toBe(false);
      expect(health.error).toBe('Services not initialized');
    });

    test('should check health of all services', async () => {
      await serviceFactory.initialize();

      const health = await serviceFactory.healthCheck();

      expect(health.healthy).toBe(true);
      expect(health.services.game.healthy).toBe(true);
      expect(health.services.monitoring.healthy).toBe(true);
      expect(health.services.aggregation.healthy).toBe(true);
      expect(health.services.cache.healthy).toBe(true);
      expect(health.timestamp).toBeDefined();
    });

    test('should handle service health check errors', async () => {
      await serviceFactory.initialize();

      // Mock a service with failing health check
      const gameService = serviceFactory.getService('game');
      gameService.healthCheck = jest.fn().mockRejectedValue(new Error('Health check failed'));

      const health = await serviceFactory.healthCheck();

      expect(health.healthy).toBe(false);
      expect(health.services.game.healthy).toBe(false);
      expect(health.services.game.error).toBe('Health check failed');
    });

    test('should handle services without health check method', async () => {
      await serviceFactory.initialize();

      const health = await serviceFactory.healthCheck();

      // Services without healthCheck method should be considered healthy
      expect(health.services.game.healthy).toBe(true);
    });
  });

  describe('Cleanup', () => {
    test('should cleanup all services', async () => {
      await serviceFactory.initialize();

      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await serviceFactory.cleanup();

      expect(serviceFactory.services.size).toBe(0);
      expect(serviceFactory.initialized).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith('All services cleaned up');

      consoleSpy.mockRestore();
    });

    test('should handle cleanup errors gracefully', async () => {
      await serviceFactory.initialize();

      // Mock a service with failing cleanup
      const gameService = serviceFactory.getService('game');
      gameService.cleanup = jest.fn().mockRejectedValue(new Error('Cleanup failed'));

      // Should not throw error
      await expect(serviceFactory.cleanup()).resolves.toBeUndefined();
    });
  });

  describe('Global Factory Functions', () => {
    test('should get singleton service factory', () => {
      const factory1 = getServiceFactory();
      const factory2 = getServiceFactory();

      expect(factory1).toBe(factory2);
      expect(factory1).toBeInstanceOf(ServiceFactory);
    });

    test('should initialize services globally', async () => {
      const factory = await initializeServices();

      expect(factory).toBeInstanceOf(ServiceFactory);
      expect(factory.initialized).toBe(true);

      // Should return same instance
      const factory2 = getServiceFactory();
      expect(factory2).toBe(factory);
    });

    test('should reset global service factory', async () => {
      const factory1 = await initializeServices();
      resetServiceFactory();
      const factory2 = getServiceFactory();

      expect(factory2).not.toBe(factory1);
      expect(factory2.initialized).toBe(false);
    });
  });

  describe('Error Handling', () => {
    test('should handle errors during health check', async () => {
      const health = await serviceFactory.healthCheck();

      expect(health.healthy).toBe(false);
      expect(health.error).toBeDefined();
      expect(health.timestamp).toBeDefined();
    });

    test('should handle Promise.allSettled errors in health check', async () => {
      await serviceFactory.initialize();

      // Mock Promise.allSettled to throw
      const originalAllSettled = Promise.allSettled;
      Promise.allSettled = jest.fn().mockRejectedValue(new Error('AllSettled failed'));

      const health = await serviceFactory.healthCheck();

      expect(health.healthy).toBe(false);
      expect(health.error).toBe('AllSettled failed');

      Promise.allSettled = originalAllSettled;
    });
  });

  describe('Service Instance Management', () => {
    test('should create unique service instances', async () => {
      await serviceFactory.initialize();

      const gameService1 = serviceFactory.getService('game');
      const gameService2 = serviceFactory.getService('game');

      expect(gameService1).toBe(gameService2); // Should be same instance (singleton)
    });

    test('should maintain service state across calls', async () => {
      await serviceFactory.initialize();

      const cacheService = serviceFactory.getService('cache');
      cacheService.set('test', 'value');

      const cacheService2 = serviceFactory.getService('cache');
      expect(cacheService2.has('test')).toBe(true);
    });
  });
});