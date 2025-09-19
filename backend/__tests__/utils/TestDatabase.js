/**
 * Test Database Utilities
 * Provides database management utilities for tests
 * Handles connection verification, data isolation, and cleanup
 */

const { testConnection, executeQuery, executeTransaction } = require('../../database/config/database');

class TestDatabase {
  constructor() {
    this.testSessions = new Set();
    this.globalCleanupHandlers = [];
  }

  /**
   * Verify database is ready for testing
   */
  async verifyDatabaseReady() {
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run tests');
    }

    // Verify all required tables exist
    const requiredTables = [
      'scanner_game_log',
      'scanner_game_result',
      'scanner_game_state_history',
      'scanner_api_monitor',
      'scanner_card_shoe'
    ];

    for (const table of requiredTables) {
      const result = await executeQuery(`SHOW TABLES LIKE '${table}'`);
      if (!result.success || result.data.length === 0) {
        throw new Error(`Required table '${table}' does not exist`);
      }
    }

    return true;
  }

  /**
   * Create isolated test session
   */
  createTestSession(sessionName = `test-session-${Date.now()}`) {
    const session = {
      id: sessionName,
      prefix: sessionName,
      createdAt: new Date(),
      cleanupQueries: [],
      temporaryData: []
    };

    this.testSessions.add(session);
    return session;
  }

  /**
   * Register cleanup for a test session
   */
  registerCleanup(session, cleanupFn) {
    if (typeof cleanupFn === 'function') {
      session.cleanupQueries.push(cleanupFn);
    } else {
      // Assume it's a direct query
      session.cleanupQueries.push(() => executeQuery(cleanupFn.query, cleanupFn.params || []));
    }
  }

  /**
   * Clean up specific test session
   */
  async cleanupTestSession(session) {
    console.log(`Cleaning up test session: ${session.id}`);

    try {
      // Execute cleanup queries in reverse order
      const cleanupPromises = session.cleanupQueries.reverse().map(cleanup => {
        if (typeof cleanup === 'function') {
          return cleanup();
        }
        return Promise.resolve();
      });

      await Promise.all(cleanupPromises);

      // Remove from active sessions
      this.testSessions.delete(session);

      console.log(`Test session ${session.id} cleaned up successfully`);
    } catch (error) {
      console.warn(`Warning during session cleanup ${session.id}:`, error.message);
    }
  }

  /**
   * Clean up all test sessions
   */
  async cleanupAllSessions() {
    console.log(`Cleaning up ${this.testSessions.size} test sessions`);

    const cleanupPromises = Array.from(this.testSessions).map(session =>
      this.cleanupTestSession(session)
    );

    await Promise.all(cleanupPromises);
    this.testSessions.clear();
  }

  /**
   * Register global cleanup handler
   */
  registerGlobalCleanup(cleanupFn) {
    this.globalCleanupHandlers.push(cleanupFn);
  }

  /**
   * Execute global cleanup
   */
  async executeGlobalCleanup() {
    console.log('Executing global cleanup handlers');

    for (const handler of this.globalCleanupHandlers) {
      try {
        await handler();
      } catch (error) {
        console.warn('Warning in global cleanup handler:', error.message);
      }
    }

    this.globalCleanupHandlers.length = 0;
  }

  /**
   * Perform bulk cleanup with pattern matching
   */
  async bulkCleanup(patterns) {
    const cleanupQueries = [
      { table: 'scanner_api_monitor', column: 'round_id' },
      { table: 'scanner_game_state_history', column: 'round_id' },
      { table: 'scanner_game_result', column: 'round_id' },
      { table: 'scanner_game_log', column: 'round_id' },
      { table: 'scanner_card_shoe', column: 'shoe_id' }
    ];

    for (const pattern of patterns) {
      console.log(`Bulk cleanup for pattern: ${pattern}`);

      for (const { table, column } of cleanupQueries) {
        try {
          await executeQuery(`DELETE FROM ${table} WHERE ${column} LIKE ?`, [`${pattern}%`]);
        } catch (error) {
          console.warn(`Warning cleaning ${table} with pattern ${pattern}:`, error.message);
        }
      }
    }
  }

  /**
   * Get database statistics for testing
   */
  async getDatabaseStats() {
    const stats = {};

    const tables = [
      'scanner_game_log',
      'scanner_game_result',
      'scanner_game_state_history',
      'scanner_api_monitor',
      'scanner_card_shoe'
    ];

    for (const table of tables) {
      try {
        const result = await executeQuery(`SELECT COUNT(*) as count FROM ${table}`);
        stats[table] = result.success ? result.data[0].count : 0;
      } catch (error) {
        stats[table] = 'error';
      }
    }

    return stats;
  }

  /**
   * Check for test data leaks
   */
  async checkForTestDataLeaks(testPrefixes) {
    const leaks = {};

    const tables = [
      { name: 'scanner_game_log', column: 'round_id' },
      { name: 'scanner_game_result', column: 'round_id' },
      { name: 'scanner_game_state_history', column: 'round_id' },
      { name: 'scanner_api_monitor', column: 'round_id' },
      { name: 'scanner_card_shoe', column: 'shoe_id' }
    ];

    for (const prefix of testPrefixes) {
      leaks[prefix] = {};

      for (const { name, column } of tables) {
        try {
          const result = await executeQuery(
            `SELECT COUNT(*) as count FROM ${name} WHERE ${column} LIKE ?`,
            [`${prefix}%`]
          );
          const count = result.success ? result.data[0].count : 0;
          if (count > 0) {
            leaks[prefix][name] = count;
          }
        } catch (error) {
          leaks[prefix][name] = 'error';
        }
      }
    }

    return leaks;
  }

  /**
   * Vacuum and optimize database for testing
   */
  async optimizeForTesting() {
    try {
      // Analyze tables for better query performance
      const tables = [
        'scanner_game_log',
        'scanner_game_result',
        'scanner_game_state_history',
        'scanner_api_monitor',
        'scanner_card_shoe'
      ];

      for (const table of tables) {
        await executeQuery(`ANALYZE TABLE ${table}`);
      }

      console.log('Database optimized for testing');
    } catch (error) {
      console.warn('Warning during database optimization:', error.message);
    }
  }

  /**
   * Create test data constraints
   */
  async createTestConstraints(session) {
    // Add any test-specific constraints or indexes if needed
    // This is a placeholder for future enhancements
    return true;
  }

  /**
   * Remove test data constraints
   */
  async removeTestConstraints(session) {
    // Remove any test-specific constraints or indexes
    // This is a placeholder for future enhancements
    return true;
  }

  /**
   * Backup specific test data
   */
  async backupTestData(prefix, backupName) {
    // This would implement backing up test data for later restoration
    // Useful for complex test scenarios
    console.log(`Backing up test data ${prefix} as ${backupName}`);
    // Implementation would depend on specific requirements
  }

  /**
   * Restore test data from backup
   */
  async restoreTestData(backupName) {
    // This would implement restoring test data from backup
    console.log(`Restoring test data from backup ${backupName}`);
    // Implementation would depend on specific requirements
  }

  /**
   * Measure query performance
   */
  async measureQueryPerformance(query, params = [], iterations = 5) {
    const times = [];

    for (let i = 0; i < iterations; i++) {
      const startTime = Date.now();
      await executeQuery(query, params);
      const endTime = Date.now();
      times.push(endTime - startTime);
    }

    return {
      min: Math.min(...times),
      max: Math.max(...times),
      avg: times.reduce((a, b) => a + b, 0) / times.length,
      times: times
    };
  }

  /**
   * Test database connection pool
   */
  async testConnectionPool(concurrentConnections = 10) {
    const connectionTests = [];

    for (let i = 0; i < concurrentConnections; i++) {
      connectionTests.push(
        executeQuery('SELECT 1 as test_connection')
      );
    }

    const startTime = Date.now();
    const results = await Promise.all(connectionTests);
    const endTime = Date.now();

    const successCount = results.filter(r => r.success).length;

    return {
      totalConnections: concurrentConnections,
      successfulConnections: successCount,
      failedConnections: concurrentConnections - successCount,
      totalTime: endTime - startTime,
      avgTimePerConnection: (endTime - startTime) / concurrentConnections
    };
  }

  /**
   * Health check for test database
   */
  async healthCheck() {
    try {
      // Basic connection test
      const connectionTest = await testConnection();
      if (!connectionTest) {
        return { status: 'unhealthy', reason: 'connection_failed' };
      }

      // Test basic query
      const queryTest = await executeQuery('SELECT 1 as health_check');
      if (!queryTest.success) {
        return { status: 'unhealthy', reason: 'query_failed' };
      }

      // Test transaction
      const transactionTest = await executeTransaction([
        { query: 'SELECT 1 as transaction_test' }
      ]);
      if (!transactionTest.success) {
        return { status: 'unhealthy', reason: 'transaction_failed' };
      }

      // Get connection pool stats
      const poolStats = await this.testConnectionPool(5);
      if (poolStats.failedConnections > 0) {
        return {
          status: 'warning',
          reason: 'connection_pool_issues',
          details: poolStats
        };
      }

      return {
        status: 'healthy',
        connectionPool: poolStats,
        timestamp: new Date()
      };

    } catch (error) {
      return {
        status: 'unhealthy',
        reason: 'exception',
        error: error.message
      };
    }
  }

  /**
   * Setup for Jest testing
   */
  setupJest() {
    // Global setup for Jest
    beforeAll(async () => {
      await this.verifyDatabaseReady();
      await this.optimizeForTesting();
    });

    afterAll(async () => {
      await this.cleanupAllSessions();
      await this.executeGlobalCleanup();
    });

    // Fail fast if database is unhealthy
    beforeEach(async () => {
      const health = await this.healthCheck();
      if (health.status === 'unhealthy') {
        throw new Error(`Database unhealthy: ${health.reason}`);
      }
    });
  }
}

// Export singleton instance
const testDatabase = new TestDatabase();

module.exports = testDatabase;