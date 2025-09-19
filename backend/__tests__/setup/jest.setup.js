/**
 * Jest Setup Configuration
 * Global setup for all tests including database verification and utilities
 */

const testDatabase = require('../utils/TestDatabase');

// Set test environment
process.env.NODE_ENV = 'test';

// Extended timeout for database operations
jest.setTimeout(30000);

// Global setup
beforeAll(async () => {
  console.log('🚀 Starting Jest test suite setup...');

  try {
    // Verify database is ready
    await testDatabase.verifyDatabaseReady();
    console.log('✅ Database connection verified');

    // Optimize database for testing
    await testDatabase.optimizeForTesting();
    console.log('✅ Database optimized for testing');

    // Health check
    const health = await testDatabase.healthCheck();
    if (health.status !== 'healthy' && health.status !== 'warning') {
      throw new Error(`Database health check failed: ${health.reason}`);
    }
    console.log(`✅ Database health: ${health.status}`);

  } catch (error) {
    console.error('❌ Jest setup failed:', error.message);
    process.exit(1);
  }
});

// Global cleanup
afterAll(async () => {
  console.log('🧹 Running Jest test suite cleanup...');

  try {
    // Cleanup all test sessions
    await testDatabase.cleanupAllSessions();
    console.log('✅ Test sessions cleaned up');

    // Execute global cleanup handlers
    await testDatabase.executeGlobalCleanup();
    console.log('✅ Global cleanup completed');

    // Check for test data leaks
    const commonPrefixes = [
      'test-',
      'fixture-',
      'integration-',
      'api-endpoints-',
      'pipeline-',
      'perf-',
      'state-history-',
      'card-shoe-',
      'game-result-',
      'api-monitor-'
    ];

    const leaks = await testDatabase.checkForTestDataLeaks(commonPrefixes);
    const hasLeaks = Object.values(leaks).some(leak =>
      Object.keys(leak).length > 0
    );

    if (hasLeaks) {
      console.warn('⚠️  Test data leaks detected:', leaks);
      // Clean up leaked data
      await testDatabase.bulkCleanup(commonPrefixes);
      console.log('🧹 Leaked test data cleaned up');
    } else {
      console.log('✅ No test data leaks detected');
    }

  } catch (error) {
    console.warn('⚠️  Warning during Jest cleanup:', error.message);
  }
});

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Custom matchers for database testing
expect.extend({
  toBeWithinPerformanceLimit(received, limit) {
    const pass = received < limit;
    if (pass) {
      return {
        message: () => `expected ${received}ms not to be within performance limit of ${limit}ms`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received}ms to be within performance limit of ${limit}ms`,
        pass: false,
      };
    }
  },

  toHaveValidDatabaseStructure(received) {
    const requiredFields = ['id', 'created_at', 'updated_at'];
    const hasRequiredFields = requiredFields.every(field =>
      received.hasOwnProperty(field)
    );

    if (hasRequiredFields) {
      return {
        message: () => `expected object not to have valid database structure`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected object to have valid database structure with fields: ${requiredFields.join(', ')}`,
        pass: false,
      };
    }
  },

  toBeValidRoundId(received) {
    const roundIdPattern = /^[a-zA-Z0-9\-_]+$/;
    const pass = typeof received === 'string' && roundIdPattern.test(received);

    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid round ID`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be a valid round ID (alphanumeric with hyphens/underscores)`,
        pass: false,
      };
    }
  },

  toBeValidGameResult(received) {
    const validResults = ['Banker Win', 'Player Win', 'Tie'];
    const pass = validResults.includes(received);

    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid game result`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be one of: ${validResults.join(', ')}`,
        pass: false,
      };
    }
  },

  toBeValidPoints(received) {
    const pass = Number.isInteger(received) && received >= 0 && received <= 9;

    if (pass) {
      return {
        message: () => `expected ${received} not to be valid baccarat points`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be valid baccarat points (0-9)`,
        pass: false,
      };
    }
  }
});

// Global test utilities
global.testUtils = {
  // Generate unique test prefix
  generateTestPrefix: (name = 'test') => `${name}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,

  // Generate test timestamp
  generateTestTimestamp: (offsetMs = 0) => new Date(Date.now() + offsetMs),

  // Generate random test data
  randomChoice: (array) => array[Math.floor(Math.random() * array.length)],

  // Sleep utility for timing tests
  sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

  // Database test utilities
  database: testDatabase
};

console.log('✅ Jest setup completed successfully');

module.exports = {
  testDatabase
};