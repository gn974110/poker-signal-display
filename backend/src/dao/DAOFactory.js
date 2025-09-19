/**
 * DAO Factory
 * Factory class for creating and managing DAO instances
 * Provides centralized access to all DAOs with singleton pattern
 */

const ScannerGameLogDAO = require('./ScannerGameLogDAO');
const ScannerGameResultDAO = require('./ScannerGameResultDAO');
const ScannerGameStateHistoryDAO = require('./ScannerGameStateHistoryDAO');
const ScannerApiMonitorDAO = require('./ScannerApiMonitorDAO');
const ScannerCardShoeDAO = require('./ScannerCardShoeDAO');

class DAOFactory {
  constructor() {
    this._instances = {};
    this._initialized = false;
  }

  /**
   * Initialize all DAO instances
   * @returns {void}
   */
  initialize() {
    if (this._initialized) {
      return;
    }

    try {
      this._instances = {
        gameLog: new ScannerGameLogDAO(),
        gameResult: new ScannerGameResultDAO(),
        gameStateHistory: new ScannerGameStateHistoryDAO(),
        apiMonitor: new ScannerApiMonitorDAO(),
        cardShoe: new ScannerCardShoeDAO()
      };

      this._initialized = true;
      console.log('✅ DAO Factory initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize DAO Factory:', error.message);
      throw new Error(`DAO Factory initialization failed: ${error.message}`);
    }
  }

  /**
   * Get ScannerGameLogDAO instance
   * @returns {ScannerGameLogDAO} Game log DAO instance
   */
  getGameLogDAO() {
    this._ensureInitialized();
    return this._instances.gameLog;
  }

  /**
   * Get ScannerGameResultDAO instance
   * @returns {ScannerGameResultDAO} Game result DAO instance
   */
  getGameResultDAO() {
    this._ensureInitialized();
    return this._instances.gameResult;
  }

  /**
   * Get ScannerGameStateHistoryDAO instance
   * @returns {ScannerGameStateHistoryDAO} Game state history DAO instance
   */
  getGameStateHistoryDAO() {
    this._ensureInitialized();
    return this._instances.gameStateHistory;
  }

  /**
   * Get ScannerApiMonitorDAO instance
   * @returns {ScannerApiMonitorDAO} API monitor DAO instance
   */
  getApiMonitorDAO() {
    this._ensureInitialized();
    return this._instances.apiMonitor;
  }

  /**
   * Get ScannerCardShoeDAO instance
   * @returns {ScannerCardShoeDAO} Card shoe DAO instance
   */
  getCardShoeDAO() {
    this._ensureInitialized();
    return this._instances.cardShoe;
  }

  /**
   * Get all DAO instances
   * @returns {Object} Object containing all DAO instances
   */
  getAllDAOs() {
    this._ensureInitialized();
    return { ...this._instances };
  }

  /**
   * Get DAO instance by name
   * @param {String} daoName - DAO name (gameLog, gameResult, gameStateHistory, apiMonitor, cardShoe)
   * @returns {Object} DAO instance
   */
  getDAO(daoName) {
    this._ensureInitialized();

    const validDAONames = ['gameLog', 'gameResult', 'gameStateHistory', 'apiMonitor', 'cardShoe'];
    if (!validDAONames.includes(daoName)) {
      throw new Error(`Invalid DAO name: ${daoName}. Valid names: ${validDAONames.join(', ')}`);
    }

    return this._instances[daoName];
  }

  /**
   * Execute operation across multiple DAOs in a transaction
   * @param {Function} operation - Function that receives all DAOs and executes operations
   * @returns {*} Operation result
   */
  async withTransaction(operation) {
    this._ensureInitialized();

    // Use the first DAO's transaction method as they all share the same pool
    const gameLogDAO = this._instances.gameLog;

    return await gameLogDAO.withTransaction(async (connection) => {
      // Create a transaction context object with all DAOs
      const transactionDAOs = {
        gameLog: this._instances.gameLog,
        gameResult: this._instances.gameResult,
        gameStateHistory: this._instances.gameStateHistory,
        apiMonitor: this._instances.apiMonitor,
        cardShoe: this._instances.cardShoe,
        connection // Provide access to the transaction connection
      };

      return await operation(transactionDAOs);
    });
  }

  /**
   * Execute a complex business operation involving multiple DAOs
   * @param {String} operationName - Name of the operation for logging
   * @param {Function} operation - Function to execute
   * @returns {*} Operation result
   */
  async executeComplexOperation(operationName, operation) {
    this._ensureInitialized();

    console.log(`📋 Starting complex operation: ${operationName}`);
    const startTime = Date.now();

    try {
      const result = await operation(this._instances);
      const duration = Date.now() - startTime;
      console.log(`✅ Complex operation completed: ${operationName} (${duration}ms)`);
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`❌ Complex operation failed: ${operationName} (${duration}ms)`, error.message);
      throw new Error(`Complex operation ${operationName} failed: ${error.message}`);
    }
  }

  /**
   * Get health status of all DAOs
   * @returns {Object} Health status of all DAOs
   */
  async getHealthStatus() {
    this._ensureInitialized();

    const healthChecks = {};

    try {
      // Test basic connectivity for each DAO
      const promises = Object.entries(this._instances).map(async ([name, dao]) => {
        try {
          // Test by trying to count records (which should work for all tables)
          await dao.count({});
          healthChecks[name] = { status: 'healthy', error: null };
        } catch (error) {
          healthChecks[name] = { status: 'unhealthy', error: error.message };
        }
      });

      await Promise.all(promises);

      const healthyCount = Object.values(healthChecks).filter(check => check.status === 'healthy').length;
      const totalCount = Object.keys(healthChecks).length;

      return {
        overall_status: healthyCount === totalCount ? 'healthy' : 'degraded',
        healthy_daos: healthyCount,
        total_daos: totalCount,
        dao_health: healthChecks,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        overall_status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Reset all DAO instances (useful for testing)
   * @returns {void}
   */
  reset() {
    this._instances = {};
    this._initialized = false;
    console.log('🔄 DAO Factory reset');
  }

  /**
   * Get factory statistics
   * @returns {Object} Factory statistics
   */
  getStatistics() {
    return {
      initialized: this._initialized,
      dao_count: Object.keys(this._instances).length,
      available_daos: Object.keys(this._instances),
      created_at: this._createdAt || new Date().toISOString()
    };
  }

  /**
   * Ensure factory is initialized before use
   * @private
   */
  _ensureInitialized() {
    if (!this._initialized) {
      throw new Error('DAO Factory not initialized. Call initialize() first.');
    }
  }
}

// Create singleton instance
let factoryInstance = null;

/**
 * Get singleton DAO Factory instance
 * @returns {DAOFactory} DAO Factory singleton instance
 */
function getDAOFactory() {
  if (!factoryInstance) {
    factoryInstance = new DAOFactory();
    factoryInstance._createdAt = new Date().toISOString();
  }
  return factoryInstance;
}

/**
 * Initialize DAO Factory singleton
 * @returns {DAOFactory} Initialized DAO Factory instance
 */
function initializeDAOFactory() {
  const factory = getDAOFactory();
  factory.initialize();
  return factory;
}

/**
 * Reset DAO Factory singleton (primarily for testing)
 * @returns {void}
 */
function resetDAOFactory() {
  if (factoryInstance) {
    factoryInstance.reset();
  }
  factoryInstance = null;
}

module.exports = {
  DAOFactory,
  getDAOFactory,
  initializeDAOFactory,
  resetDAOFactory
};