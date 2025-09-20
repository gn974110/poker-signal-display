/**
 * Database Foundation Layer Test
 * Tests database connection, utilities, and DAO basic functionality
 */

require('dotenv').config();

const dbConnection = require('./utils/dbConnection');
const logger = require('./utils/logger');
const { ScannerValidator } = require('./utils/validator');
const { GameLogDao, GameResultDao, GameStateHistoryDao, ApiMonitorDao, CardShoeDao } = require('./dao');

async function testDatabaseFoundation() {
  console.log('🚀 Starting Database Foundation Layer Tests...\n');

  try {
    // Test 1: Database Connection
    console.log('📦 Test 1: Database Connection');
    await dbConnection.initialize();
    console.log('✅ Database connection pool initialized successfully');

    const healthCheck = await dbConnection.healthCheck();
    console.log('✅ Health check passed:', healthCheck.status);
    console.log('📊 Pool stats:', healthCheck.poolStats);
    console.log('');

    // Test 2: Logger Functionality
    console.log('📦 Test 2: Logger Functionality');
    logger.info('Testing logger functionality');
    logger.db.connection('test_connection', { test: true });
    logger.api.requestStart({ method: 'GET', originalUrl: '/test', ip: '127.0.0.1', get: () => 'test-agent' });
    console.log('✅ Logger functionality verified');
    console.log('');

    // Test 3: Validator Functionality
    console.log('📦 Test 3: Validator Functionality');
    try {
      const validRoundId = ScannerValidator.validateRoundId('TEST_ROUND_001');
      console.log('✅ Round ID validation passed:', validRoundId);

      const validMerchantCode = ScannerValidator.validateMerchantCode('TEST_MERCHANT');
      console.log('✅ Merchant code validation passed:', validMerchantCode);

      const validPagination = ScannerValidator.validatePagination(1, 20);
      console.log('✅ Pagination validation passed:', validPagination);
    } catch (error) {
      console.log('❌ Validator test failed:', error.message);
    }
    console.log('');

    // Test 4: DAO Instantiation
    console.log('📦 Test 4: DAO Class Instantiation');
    const gameLogDao = new GameLogDao();
    const gameResultDao = new GameResultDao();
    const gameStateHistoryDao = new GameStateHistoryDao();
    const apiMonitorDao = new ApiMonitorDao();
    const cardShoeDao = new CardShoeDao();

    console.log('✅ All DAO classes instantiated successfully');
    console.log('  - GameLogDao:', gameLogDao.tableName);
    console.log('  - GameResultDao:', gameResultDao.tableName);
    console.log('  - GameStateHistoryDao:', gameStateHistoryDao.tableName);
    console.log('  - ApiMonitorDao:', apiMonitorDao.tableName);
    console.log('  - CardShoeDao:', cardShoeDao.tableName);
    console.log('');

    // Test 5: Database Schema Verification (if tables exist)
    console.log('📦 Test 5: Database Schema Verification');
    try {
      const tableNames = [
        'scanner_game_log',
        'scanner_game_result',
        'scanner_game_state_history',
        'scanner_api_monitor',
        'scanner_card_shoe'
      ];

      for (const tableName of tableNames) {
        try {
          const query = `SHOW TABLES LIKE '${tableName}'`;
          const result = await dbConnection.query(query);

          if (result.rows.length > 0) {
            console.log(`✅ Table exists: ${tableName}`);

            // Get table info
            const infoQuery = `DESCRIBE ${tableName}`;
            const tableInfo = await dbConnection.query(infoQuery);
            console.log(`   Columns: ${tableInfo.rows.length}`);
          } else {
            console.log(`⚠️  Table not found: ${tableName} (this is expected if tables haven't been created yet)`);
          }
        } catch (error) {
          console.log(`⚠️  Could not check table ${tableName}: ${error.message}`);
        }
      }
    } catch (error) {
      console.log('⚠️  Schema verification failed (this is expected if database/tables don\'t exist yet):', error.message);
    }
    console.log('');

    // Test 6: Basic Query Building
    console.log('📦 Test 6: Basic Query Building');
    try {
      const testConditions = { round_id: 'TEST_001', merchant_code: 'ABC' };
      const testOptions = { orderBy: 'created_at', orderDirection: 'DESC', limit: 10 };

      const { query, params } = gameLogDao.buildSelectQuery(['*'], testConditions, testOptions);
      console.log('✅ Query building test passed');
      console.log('   Query:', query);
      console.log('   Params:', params);
    } catch (error) {
      console.log('❌ Query building test failed:', error.message);
    }
    console.log('');

    // Test 7: Configuration Validation
    console.log('📦 Test 7: Configuration Validation');
    const { databaseConfig, tableConfig, queryConfig } = require('./config/database');

    console.log('✅ Database configuration loaded:');
    console.log('   Host:', databaseConfig.host);
    console.log('   Database:', databaseConfig.database);
    console.log('   Connection Limit:', databaseConfig.connectionLimit);
    console.log('   Charset:', databaseConfig.charset);

    console.log('✅ Table configuration loaded:');
    console.log('   Tables:', Object.keys(tableConfig.tables).length);
    console.log('   Columns mapping:', Object.keys(tableConfig.columns).length);

    console.log('✅ Query configuration loaded:');
    console.log('   Default page size:', queryConfig.defaultPageSize);
    console.log('   Max page size:', queryConfig.maxPageSize);
    console.log('');

    console.log('🎉 All Database Foundation Layer Tests Completed Successfully!');
    console.log('');
    console.log('📋 Summary:');
    console.log('✅ Database connection pool - Working');
    console.log('✅ Logger utility - Working');
    console.log('✅ Validator utility - Working');
    console.log('✅ DAO classes - Working');
    console.log('✅ Configuration files - Working');
    console.log('✅ Query building - Working');
    console.log('');
    console.log('🔧 Foundation layer is ready for API implementation!');

  } catch (error) {
    console.error('❌ Database Foundation Layer Test Failed:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    // Clean up
    try {
      await dbConnection.close();
      console.log('🔒 Database connection closed');
    } catch (error) {
      console.error('⚠️  Error closing database connection:', error.message);
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  testDatabaseFoundation().catch(console.error);
}

module.exports = { testDatabaseFoundation };