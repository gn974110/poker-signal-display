/**
 * Services Module Index
 * Exports all service classes for easy importing
 */

const BaseService = require('./BaseService');
const GameService = require('./GameService');
const MonitoringService = require('./MonitoringService');
const AggregationService = require('./AggregationService');
const CacheService = require('./CacheService');
const StatsService = require('./StatsService');

// Service factory for dependency injection
class ServiceFactory {
  constructor() {
    this.services = new Map();
    this.initialized = false;
  }

  /**
   * Initialize all services
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Create service instances
      this.services.set('game', new GameService());
      this.services.set('monitoring', new MonitoringService());
      this.services.set('aggregation', new AggregationService());
      this.services.set('cache', new CacheService());
      this.services.set('stats', new StatsService());

      // Initialize all services
      const initPromises = Array.from(this.services.values()).map(service => {
        if (service.initialize) {
          return service.initialize();
        }
        return Promise.resolve();
      });

      await Promise.all(initPromises);
      this.initialized = true;

      console.log('All services initialized successfully');
    } catch (error) {
      console.error('Service initialization failed:', error);
      throw new Error(`Service factory initialization failed: ${error.message}`);
    }
  }

  /**
   * Get service instance by name
   * @param {String} serviceName - Service name
   * @returns {Object} Service instance
   */
  getService(serviceName) {
    if (!this.initialized) {
      throw new Error('ServiceFactory not initialized. Call initialize() first.');
    }

    const service = this.services.get(serviceName);
    if (!service) {
      throw new Error(`Service '${serviceName}' not found`);
    }

    return service;
  }

  /**
   * Get all service instances
   * @returns {Object} Object with all services
   */
  getAllServices() {
    if (!this.initialized) {
      throw new Error('ServiceFactory not initialized. Call initialize() first.');
    }

    const serviceObj = {};
    for (const [name, service] of this.services.entries()) {
      serviceObj[name] = service;
    }

    return serviceObj;
  }

  /**
   * Check if services are healthy
   * @returns {Promise<Object>} Health check results
   */
  async healthCheck() {
    if (!this.initialized) {
      return {
        healthy: false,
        error: 'Services not initialized'
      };
    }

    try {
      const healthChecks = [];

      for (const [name, service] of this.services.entries()) {
        if (service.healthCheck) {
          healthChecks.push({
            name,
            check: service.healthCheck()
          });
        } else {
          healthChecks.push({
            name,
            check: Promise.resolve({ healthy: true })
          });
        }
      }

      const results = await Promise.allSettled(healthChecks.map(hc => hc.check));
      const healthStatus = {};

      healthChecks.forEach((hc, index) => {
        const result = results[index];
        healthStatus[hc.name] = {
          healthy: result.status === 'fulfilled' && result.value.healthy,
          error: result.status === 'rejected' ? result.reason.message : result.value.error
        };
      });

      const allHealthy = Object.values(healthStatus).every(status => status.healthy);

      return {
        healthy: allHealthy,
        services: healthStatus,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        healthy: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Cleanup all services
   * @returns {Promise<void>}
   */
  async cleanup() {
    const cleanupPromises = [];

    for (const service of this.services.values()) {
      if (service.cleanup) {
        cleanupPromises.push(service.cleanup());
      }
    }

    await Promise.all(cleanupPromises);
    this.services.clear();
    this.initialized = false;

    console.log('All services cleaned up');
  }
}

// Global service factory instance
let serviceFactory = null;

/**
 * Get global service factory instance
 * @returns {ServiceFactory} Service factory instance
 */
function getServiceFactory() {
  if (!serviceFactory) {
    serviceFactory = new ServiceFactory();
  }
  return serviceFactory;
}

/**
 * Initialize global service factory
 * @returns {Promise<ServiceFactory>} Initialized service factory
 */
async function initializeServices() {
  const factory = getServiceFactory();
  await factory.initialize();
  return factory;
}

/**
 * Reset global service factory (for testing)
 */
function resetServiceFactory() {
  if (serviceFactory) {
    serviceFactory.cleanup();
  }
  serviceFactory = null;
}

module.exports = {
  // Individual service classes
  BaseService,
  GameService,
  MonitoringService,
  AggregationService,
  CacheService,
  StatsService,

  // Service factory
  ServiceFactory,
  getServiceFactory,
  initializeServices,
  resetServiceFactory
};