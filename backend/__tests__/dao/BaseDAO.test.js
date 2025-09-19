/**
 * BaseDAO Tests
 * Integration tests for the BaseDAO functionality
 * Tests against real database to ensure proper functionality
 */

const BaseDAO = require('../../src/dao/BaseDAO');
const ScannerGameLog = require('../../src/models/ScannerGameLog');
const { testConnection, executeQuery } = require('../../database/config/database');

describe('BaseDAO Integration Tests', () => {
  let testDAO;
  let testGameLog;
  const testRoundId = `test-round-${Date.now()}-${Math.random().toString(36).substring(7)}`;

  beforeAll(async () => {
    // Ensure database connection is working
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed - cannot run integration tests');
    }

    // Initialize test DAO with ScannerGameLog model
    testGameLog = new ScannerGameLog();
    testDAO = new BaseDAO(testGameLog);
  });

  afterAll(async () => {
    // Clean up test data
    try {
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', ['test-round-%']);
      await executeQuery('DELETE FROM scanner_game_result WHERE round_id LIKE ?', ['test-round-%']);
      await executeQuery('DELETE FROM scanner_game_state_history WHERE round_id LIKE ?', ['test-round-%']);
    } catch (error) {
      console.warn('Cleanup warning:', error.message);
    }
  });

  describe('Constructor and Basic Properties', () => {
    test('should initialize with model correctly', () => {
      expect(testDAO.getModel()).toBe(testGameLog);
      expect(testDAO.getModel().tableName).toBe('scanner_game_log');
    });
  });

  describe('CRUD Operations', () => {
    const testGameData = {
      round_id: testRoundId,
      shoe_id: `test-shoe-${Date.now()}`,
      merchant_code: 'TEST_MERCHANT',
      hall: 'Test Hall',
      table_no: 'T001',
      state_sequence: 'S->P->D->I->G',
      start_time: new Date(),
      has_error: false,
      is_completed: false
    };

    test('should create a new record successfully', async () => {
      const created = await testDAO.create(testGameData);

      expect(created).toBeDefined();
      expect(created.round_id).toBe(testRoundId);
      expect(created.merchant_code).toBe('TEST_MERCHANT');
      expect(created.hall).toBe('Test Hall');
      expect(created.table_no).toBe('T001');
      expect(created.has_error).toBe(false);
      expect(created.is_completed).toBe(false);
    }, 10000);

    test('should find record by ID', async () => {
      const found = await testDAO.findById(testRoundId);

      expect(found).toBeDefined();
      expect(found.round_id).toBe(testRoundId);
      expect(found.merchant_code).toBe('TEST_MERCHANT');
    }, 10000);

    test('should check if record exists', async () => {
      const exists = await testDAO.exists(testRoundId);
      expect(exists).toBe(true);

      const notExists = await testDAO.exists('non-existent-id');
      expect(notExists).toBe(false);
    }, 10000);

    test('should find records with conditions', async () => {
      const found = await testDAO.find({ merchant_code: 'TEST_MERCHANT' });

      expect(Array.isArray(found)).toBe(true);
      expect(found.length).toBeGreaterThan(0);
      expect(found[0].merchant_code).toBe('TEST_MERCHANT');
    }, 10000);

    test('should count records with conditions', async () => {
      const count = await testDAO.count({ merchant_code: 'TEST_MERCHANT' });

      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThan(0);
    }, 10000);

    test('should update record successfully', async () => {
      const updateData = {
        has_error: true,
        error_message: 'Test error message',
        is_completed: true,
        end_time: new Date()
      };

      const updated = await testDAO.update(testRoundId, updateData);

      expect(updated).toBeDefined();
      expect(updated.round_id).toBe(testRoundId);
      expect(updated.has_error).toBe(true);
      expect(updated.error_message).toBe('Test error message');
      expect(updated.is_completed).toBe(true);
      expect(updated.end_time).toBeDefined();
    }, 10000);

    test('should return null for non-existent record', async () => {
      const notFound = await testDAO.findById('non-existent-round-id');
      expect(notFound).toBeNull();
    }, 10000);
  });

  describe('Batch Operations', () => {
    const batchTestIds = [
      `batch-test-1-${Date.now()}`,
      `batch-test-2-${Date.now()}`,
      `batch-test-3-${Date.now()}`
    ];

    test('should create multiple records in batch', async () => {
      const batchData = batchTestIds.map((id, index) => ({
        round_id: id,
        shoe_id: `batch-shoe-${index}`,
        merchant_code: 'BATCH_TEST',
        hall: `Batch Hall ${index}`,
        table_no: `BT00${index}`,
        state_sequence: 'S->P->D',
        start_time: new Date(),
        has_error: false,
        is_completed: false
      }));

      const created = await testDAO.createBatch(batchData);

      expect(Array.isArray(created)).toBe(true);
      expect(created.length).toBe(3);

      for (let i = 0; i < created.length; i++) {
        expect(created[i].merchant_code).toBe('BATCH_TEST');
        expect(created[i].hall).toBe(`Batch Hall ${i}`);
      }
    }, 15000);

    test('should update multiple records in batch', async () => {
      const updates = batchTestIds.map(id => ({
        id,
        data: {
          has_error: true,
          error_message: 'Batch update test',
          is_completed: true
        }
      }));

      const updated = await testDAO.updateBatch(updates);

      expect(Array.isArray(updated)).toBe(true);
      expect(updated.length).toBe(3);

      for (const record of updated) {
        expect(record.has_error).toBe(true);
        expect(record.error_message).toBe('Batch update test');
        expect(record.is_completed).toBe(true);
      }
    }, 15000);

    test('should delete multiple records in batch', async () => {
      const deletedCount = await testDAO.deleteBatch(batchTestIds);

      expect(typeof deletedCount).toBe('number');
      expect(deletedCount).toBe(3);

      // Verify records are deleted
      for (const id of batchTestIds) {
        const exists = await testDAO.exists(id);
        expect(exists).toBe(false);
      }
    }, 15000);
  });

  describe('Pagination', () => {
    test('should paginate results correctly', async () => {
      const result = await testDAO.paginate(
        { merchant_code: 'TEST_MERCHANT' },
        { page: 1, limit: 5, orderBy: 'start_time', orderDirection: 'DESC' }
      );

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(Array.isArray(result.data)).toBe(true);

      expect(result.pagination).toHaveProperty('page');
      expect(result.pagination).toHaveProperty('limit');
      expect(result.pagination).toHaveProperty('total');
      expect(result.pagination).toHaveProperty('totalPages');
      expect(result.pagination).toHaveProperty('hasNext');
      expect(result.pagination).toHaveProperty('hasPrev');

      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(5);
    }, 10000);
  });

  describe('Error Handling', () => {
    test('should handle validation errors on create', async () => {
      const invalidData = {
        // Missing required fields
        round_id: '',
        merchant_code: 'TEST'
      };

      await expect(testDAO.create(invalidData)).rejects.toThrow();
    }, 10000);

    test('should handle non-existent record update', async () => {
      const updateData = { has_error: true };

      const result = await testDAO.update('non-existent-id', updateData);
      expect(result).toBeNull();
    }, 10000);

    test('should handle empty batch operations', async () => {
      await expect(testDAO.createBatch([])).rejects.toThrow('Records data must be a non-empty array');
      await expect(testDAO.updateBatch([])).rejects.toThrow('Updates must be a non-empty array');
      await expect(testDAO.deleteBatch([])).rejects.toThrow('IDs must be a non-empty array');
    }, 10000);
  });

  describe('Transaction Support', () => {
    test('should execute operations within transaction', async () => {
      const transactionRoundId = `transaction-test-${Date.now()}`;

      const result = await testDAO.withTransaction(async (connection) => {
        // This is a simplified test - in real usage, you'd use the connection
        // for direct database operations within the transaction
        const data = {
          round_id: transactionRoundId,
          shoe_id: 'transaction-shoe',
          merchant_code: 'TRANSACTION_TEST',
          hall: 'Transaction Hall',
          table_no: 'TR001',
          state_sequence: 'S->P',
          start_time: new Date(),
          has_error: false,
          is_completed: false
        };

        const created = await testDAO.create(data);
        return created;
      });

      expect(result).toBeDefined();
      expect(result.round_id).toBe(transactionRoundId);

      // Verify the record was actually created
      const found = await testDAO.findById(transactionRoundId);
      expect(found).toBeDefined();
      expect(found.round_id).toBe(transactionRoundId);

      // Clean up
      await testDAO.delete(transactionRoundId);
    }, 15000);

    test('should rollback transaction on error', async () => {
      const transactionRoundId = `rollback-test-${Date.now()}`;

      await expect(testDAO.withTransaction(async (connection) => {
        // Create a record
        const data = {
          round_id: transactionRoundId,
          shoe_id: 'rollback-shoe',
          merchant_code: 'ROLLBACK_TEST',
          hall: 'Rollback Hall',
          table_no: 'RB001',
          state_sequence: 'S->P',
          start_time: new Date(),
          has_error: false,
          is_completed: false
        };

        await testDAO.create(data);

        // Force an error to trigger rollback
        throw new Error('Forced transaction error');
      })).rejects.toThrow('Transaction failed');

      // Verify the record was not created due to rollback
      const found = await testDAO.findById(transactionRoundId);
      expect(found).toBeNull();
    }, 15000);
  });

  describe('Raw Query Execution', () => {
    test('should execute raw queries correctly', async () => {
      const results = await testDAO.executeRaw(
        'SELECT COUNT(*) as count FROM scanner_game_log WHERE merchant_code = ?',
        ['TEST_MERCHANT']
      );

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0]).toHaveProperty('count');
      expect(typeof results[0].count).toBe('number');
    }, 10000);

    test('should handle raw query errors', async () => {
      await expect(testDAO.executeRaw('INVALID SQL QUERY')).rejects.toThrow();
    }, 10000);
  });

  // Final cleanup
  afterAll(async () => {
    try {
      await testDAO.delete(testRoundId);
    } catch (error) {
      console.warn('Final cleanup warning:', error.message);
    }
  });
});