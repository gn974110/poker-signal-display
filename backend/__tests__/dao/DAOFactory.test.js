/**
 * DAOFactory Tests
 * Integration tests for the DAO Factory functionality
 * Tests proper initialization, dependency injection, and transaction handling
 */

const {
  DAOFactory,
  getDAOFactory,
  initializeDAOFactory,
  resetDAOFactory
} = require('../../src/dao/DAOFactory');
const { testConnection } = require('../../database/config/database');

describe('DAOFactory Integration Tests', () => {
  let factory;

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }
  });

  beforeEach(() => {
    // Reset factory before each test
    resetDAOFactory();
    factory = new DAOFactory();
  });

  afterEach(() => {
    resetDAOFactory();
  });

  describe('Factory Initialization', () => {
    test('should initialize all DAO instances successfully', () => {
      expect(factory._initialized).toBe(false);

      factory.initialize();

      expect(factory._initialized).toBe(true);
      expect(factory._instances).toHaveProperty('gameLog');
      expect(factory._instances).toHaveProperty('gameResult');
      expect(factory._instances).toHaveProperty('gameStateHistory');
      expect(factory._instances).toHaveProperty('apiMonitor');
      expect(factory._instances).toHaveProperty('cardShoe');
    });

    test('should not reinitialize if already initialized', () => {
      factory.initialize();
      const originalInstances = factory._instances;

      factory.initialize(); // Second call

      expect(factory._instances).toBe(originalInstances);
    });

    test('should throw error when accessing DAOs before initialization', () => {
      expect(() => factory.getGameLogDAO()).toThrow('DAO Factory not initialized');
      expect(() => factory.getGameResultDAO()).toThrow('DAO Factory not initialized');
      expect(() => factory.getGameStateHistoryDAO()).toThrow('DAO Factory not initialized');
      expect(() => factory.getApiMonitorDAO()).toThrow('DAO Factory not initialized');
      expect(() => factory.getCardShoeDAO()).toThrow('DAO Factory not initialized');
    });
  });

  describe('DAO Access Methods', () => {
    beforeEach(() => {
      factory.initialize();
    });

    test('should return correct DAO instances', () => {
      const gameLogDAO = factory.getGameLogDAO();
      const gameResultDAO = factory.getGameResultDAO();
      const gameStateHistoryDAO = factory.getGameStateHistoryDAO();
      const apiMonitorDAO = factory.getApiMonitorDAO();
      const cardShoeDAO = factory.getCardShoeDAO();

      expect(gameLogDAO).toBeDefined();
      expect(gameResultDAO).toBeDefined();
      expect(gameStateHistoryDAO).toBeDefined();
      expect(apiMonitorDAO).toBeDefined();
      expect(cardShoeDAO).toBeDefined();

      expect(gameLogDAO.constructor.name).toBe('ScannerGameLogDAO');
      expect(gameResultDAO.constructor.name).toBe('ScannerGameResultDAO');
      expect(gameStateHistoryDAO.constructor.name).toBe('ScannerGameStateHistoryDAO');
      expect(apiMonitorDAO.constructor.name).toBe('ScannerApiMonitorDAO');
      expect(cardShoeDAO.constructor.name).toBe('ScannerCardShoeDAO');
    });

    test('should return same instances on multiple calls (singleton pattern)', () => {
      const gameLogDAO1 = factory.getGameLogDAO();
      const gameLogDAO2 = factory.getGameLogDAO();

      expect(gameLogDAO1).toBe(gameLogDAO2);
    });

    test('should return all DAOs through getAllDAOs', () => {
      const allDAOs = factory.getAllDAOs();

      expect(allDAOs).toHaveProperty('gameLog');
      expect(allDAOs).toHaveProperty('gameResult');
      expect(allDAOs).toHaveProperty('gameStateHistory');
      expect(allDAOs).toHaveProperty('apiMonitor');
      expect(allDAOs).toHaveProperty('cardShoe');

      expect(Object.keys(allDAOs)).toHaveLength(5);
    });

    test('should get DAO by name', () => {
      const gameLogDAO = factory.getDAO('gameLog');
      const gameResultDAO = factory.getDAO('gameResult');

      expect(gameLogDAO).toBeDefined();
      expect(gameResultDAO).toBeDefined();
      expect(gameLogDAO.constructor.name).toBe('ScannerGameLogDAO');
      expect(gameResultDAO.constructor.name).toBe('ScannerGameResultDAO');
    });

    test('should throw error for invalid DAO name', () => {
      expect(() => factory.getDAO('invalidDAO')).toThrow('Invalid DAO name: invalidDAO');
    });
  });

  describe('Transaction Support', () => {
    beforeEach(() => {
      factory.initialize();
    });

    test('should execute operations within transaction successfully', async () => {
      const testRoundId = `factory-transaction-test-${Date.now()}`;

      const result = await factory.withTransaction(async (daos) => {
        expect(daos).toHaveProperty('gameLog');
        expect(daos).toHaveProperty('gameResult');
        expect(daos).toHaveProperty('gameStateHistory');
        expect(daos).toHaveProperty('apiMonitor');
        expect(daos).toHaveProperty('cardShoe');
        expect(daos).toHaveProperty('connection');

        // Create a game record within transaction
        const gameData = {
          round_id: testRoundId,
          shoe_id: `factory-test-shoe-${Date.now()}`,
          merchant_code: 'FACTORY_TEST',
          hall: 'Factory Test Hall',
          table_no: 'FT001',
          state_sequence: 'S->P->D',
          start_time: new Date(),
          has_error: false,
          is_completed: false
        };

        const created = await daos.gameLog.create(gameData);
        return created;
      });

      expect(result).toBeDefined();
      expect(result.round_id).toBe(testRoundId);

      // Verify record exists after transaction
      const gameLogDAO = factory.getGameLogDAO();
      const found = await gameLogDAO.findById(testRoundId);
      expect(found).toBeDefined();

      // Clean up
      await gameLogDAO.delete(testRoundId);
    }, 15000);

    test('should rollback transaction on error', async () => {
      const testRoundId = `factory-rollback-test-${Date.now()}`;

      await expect(factory.withTransaction(async (daos) => {
        // Create a record
        const gameData = {
          round_id: testRoundId,
          shoe_id: `factory-rollback-shoe-${Date.now()}`,
          merchant_code: 'FACTORY_ROLLBACK',
          hall: 'Factory Rollback Hall',
          table_no: 'FR001',
          state_sequence: 'S->P->D',
          start_time: new Date(),
          has_error: false,
          is_completed: false
        };

        await daos.gameLog.create(gameData);

        // Force an error
        throw new Error('Forced transaction error');
      })).rejects.toThrow('Transaction failed');

      // Verify record was not created due to rollback
      const gameLogDAO = factory.getGameLogDAO();
      const found = await gameLogDAO.findById(testRoundId);
      expect(found).toBeNull();
    }, 15000);
  });

  describe('Complex Operations', () => {
    beforeEach(() => {
      factory.initialize();
    });

    test('should execute complex operation with proper logging', async () => {
      const testRoundId = `complex-operation-test-${Date.now()}`;

      const result = await factory.executeComplexOperation(
        'CreateGameWithResult',
        async (daos) => {
          // Create game log
          const gameData = {
            round_id: testRoundId,
            shoe_id: `complex-shoe-${Date.now()}`,
            merchant_code: 'COMPLEX_TEST',
            hall: 'Complex Test Hall',
            table_no: 'CT001',
            state_sequence: 'S->P->D->I->G',
            start_time: new Date(),
            has_error: false,
            is_completed: true,
            end_time: new Date()
          };

          const gameLog = await daos.gameLog.create(gameData);

          // Create game result
          const resultData = {
            round_id: testRoundId,
            result: 'Banker Win',
            banker_cards: [
              { suit: 'Hearts', rank: 'A', value: 1 },
              { suit: 'Spades', rank: '8', value: 8 }
            ],
            player_cards: [
              { suit: 'Diamonds', rank: '5', value: 5 },
              { suit: 'Clubs', rank: '3', value: 3 }
            ],
            banker_points: 9,
            player_points: 8
          };

          const gameResult = await daos.gameResult.create(resultData);

          return { gameLog, gameResult };
        }
      );

      expect(result).toHaveProperty('gameLog');
      expect(result).toHaveProperty('gameResult');
      expect(result.gameLog.round_id).toBe(testRoundId);
      expect(result.gameResult.round_id).toBe(testRoundId);

      // Clean up
      const gameLogDAO = factory.getGameLogDAO();
      const gameResultDAO = factory.getGameResultDAO();
      await gameResultDAO.delete(testRoundId);
      await gameLogDAO.delete(testRoundId);
    }, 15000);

    test('should handle complex operation errors properly', async () => {
      await expect(factory.executeComplexOperation(
        'FailingOperation',
        async (daos) => {
          throw new Error('Complex operation error');
        }
      )).rejects.toThrow('Complex operation FailingOperation failed');
    }, 10000);
  });

  describe('Health Monitoring', () => {
    beforeEach(() => {
      factory.initialize();
    });

    test('should return health status for all DAOs', async () => {
      const health = await factory.getHealthStatus();

      expect(health).toHaveProperty('overall_status');
      expect(health).toHaveProperty('healthy_daos');
      expect(health).toHaveProperty('total_daos');
      expect(health).toHaveProperty('dao_health');
      expect(health).toHaveProperty('timestamp');

      expect(health.total_daos).toBe(5);
      expect(health.dao_health).toHaveProperty('gameLog');
      expect(health.dao_health).toHaveProperty('gameResult');
      expect(health.dao_health).toHaveProperty('gameStateHistory');
      expect(health.dao_health).toHaveProperty('apiMonitor');
      expect(health.dao_health).toHaveProperty('cardShoe');

      // In a healthy system, all DAOs should be healthy
      expect(['healthy', 'degraded']).toContain(health.overall_status);
    }, 15000);
  });

  describe('Factory Statistics and Management', () => {
    test('should return correct statistics', () => {
      const statsBeforeInit = factory.getStatistics();
      expect(statsBeforeInit.initialized).toBe(false);
      expect(statsBeforeInit.dao_count).toBe(0);

      factory.initialize();

      const statsAfterInit = factory.getStatistics();
      expect(statsAfterInit.initialized).toBe(true);
      expect(statsAfterInit.dao_count).toBe(5);
      expect(statsAfterInit.available_daos).toEqual(['gameLog', 'gameResult', 'gameStateHistory', 'apiMonitor', 'cardShoe']);
    });

    test('should reset factory properly', () => {
      factory.initialize();
      expect(factory._initialized).toBe(true);

      factory.reset();
      expect(factory._initialized).toBe(false);
      expect(Object.keys(factory._instances)).toHaveLength(0);
    });
  });

  describe('Singleton Pattern', () => {
    test('should return same instance through getDAOFactory', () => {
      const factory1 = getDAOFactory();
      const factory2 = getDAOFactory();

      expect(factory1).toBe(factory2);
    });

    test('should initialize through initializeDAOFactory', () => {
      const initializedFactory = initializeDAOFactory();

      expect(initializedFactory._initialized).toBe(true);

      const factory2 = getDAOFactory();
      expect(factory2).toBe(initializedFactory);
      expect(factory2._initialized).toBe(true);
    });

    test('should reset singleton properly', () => {
      const factory1 = getDAOFactory();
      resetDAOFactory();
      const factory2 = getDAOFactory();

      expect(factory1).not.toBe(factory2);
    });
  });

  describe('Error Handling', () => {
    test('should handle initialization errors gracefully', () => {
      // This test would need a way to force initialization failure
      // For now, we test the basic error handling structure
      expect(() => {
        const badFactory = new DAOFactory();
        badFactory.getGameLogDAO();
      }).toThrow('DAO Factory not initialized');
    });
  });
});