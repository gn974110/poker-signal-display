/**
 * BaseModel Tests
 * Tests for the base model functionality
 */

const BaseModel = require('../../src/models/BaseModel');
const { executeQuery } = require('../../database/config/database');
const Joi = require('joi');

// Mock the database module
jest.mock('../../database/config/database', () => ({
  executeQuery: jest.fn(),
  pool: {
    getConnection: jest.fn()
  }
}));

describe('BaseModel', () => {
  let testModel;

  beforeEach(() => {
    // Create a test model with a simple schema
    const testSchema = Joi.object({
      id: Joi.string().required(),
      name: Joi.string().max(100).required(),
      email: Joi.string().email().required(),
      age: Joi.number().integer().min(0).max(120).required(),
      metadata: Joi.object().allow(null),
      created_at: Joi.date().default(() => new Date())
    });

    testModel = new BaseModel('test_table', testSchema);
    jest.clearAllMocks();
  });

  describe('Constructor', () => {
    test('should initialize with table name and schema', () => {
      expect(testModel.tableName).toBe('test_table');
      expect(testModel.schema).toBeDefined();
    });
  });

  describe('Validation', () => {
    test('should validate valid data successfully', () => {
      const validData = {
        id: 'test-123',
        name: 'John Doe',
        email: 'john@example.com',
        age: 30
      };

      const result = testModel.validate(validData);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.data).toMatchObject(validData);
    });

    test('should return validation errors for invalid data', () => {
      const invalidData = {
        id: '',
        name: 'A'.repeat(101), // Too long
        email: 'invalid-email',
        age: -5 // Negative age
      };

      const result = testModel.validate(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(err => err.field === 'id')).toBe(true);
      expect(result.errors.some(err => err.field === 'name')).toBe(true);
      expect(result.errors.some(err => err.field === 'email')).toBe(true);
      expect(result.errors.some(err => err.field === 'age')).toBe(true);
    });

    test('should strip unknown properties when stripUnknown is true', () => {
      const dataWithUnknown = {
        id: 'test-123',
        name: 'John Doe',
        email: 'john@example.com',
        age: 30,
        unknownField: 'should be removed'
      };

      const result = testModel.validate(dataWithUnknown);

      expect(result.isValid).toBe(true);
      expect(result.data.unknownField).toBeUndefined();
    });
  });

  describe('Data Transformation', () => {
    test('should transform database row correctly', () => {
      const dbRow = {
        id: 'test-123',
        name: 'John Doe',
        email: 'john@example.com',
        age: 30,
        created_at: '2023-12-01 10:30:00',
        metadata: '{"key": "value"}'
      };

      const transformed = testModel.transform(dbRow);

      expect(transformed.created_at).toBeInstanceOf(Date);
      expect(transformed.metadata).toEqual({ key: 'value' });
    });

    test('should handle null values in transform', () => {
      const result = testModel.transform(null);
      expect(result).toBeNull();
    });

    test('should convert data to database format', () => {
      const modelData = {
        id: 'test-123',
        name: 'John Doe',
        email: 'john@example.com',
        age: 30,
        created_at: new Date('2023-12-01T10:30:00.000Z'),
        metadata: { key: 'value' }
      };

      const dbData = testModel.toDatabase(modelData);

      expect(dbData.created_at).toBe('2023-12-01 10:30:00');
      expect(dbData.metadata).toBe('{"key":"value"}');
    });
  });

  describe('CRUD Operations', () => {
    describe('findById', () => {
      test('should find record by ID successfully', async () => {
        const mockRow = {
          id: 'test-123',
          name: 'John Doe',
          email: 'john@example.com',
          age: 30
        };

        executeQuery.mockResolvedValue({
          success: true,
          data: [mockRow]
        });

        const result = await testModel.findById('test-123');

        expect(executeQuery).toHaveBeenCalledWith(
          'SELECT * FROM test_table WHERE id = ? LIMIT 1',
          ['test-123']
        );
        expect(result).toMatchObject(mockRow);
      });

      test('should return null when record not found', async () => {
        executeQuery.mockResolvedValue({
          success: true,
          data: []
        });

        const result = await testModel.findById('non-existent');

        expect(result).toBeNull();
      });

      test('should return null when query fails', async () => {
        executeQuery.mockResolvedValue({
          success: false,
          error: 'Database error'
        });

        const result = await testModel.findById('test-123');

        expect(result).toBeNull();
      });
    });

    describe('find', () => {
      test('should find records with conditions', async () => {
        const mockRows = [
          { id: 'test-1', name: 'John', age: 30 },
          { id: 'test-2', name: 'Jane', age: 25 }
        ];

        executeQuery.mockResolvedValue({
          success: true,
          data: mockRows
        });

        const conditions = { age: 30 };
        const result = await testModel.find(conditions);

        expect(executeQuery).toHaveBeenCalledWith(
          'SELECT * FROM test_table WHERE age = ?',
          [30]
        );
        expect(result).toHaveLength(2);
      });

      test('should handle query options', async () => {
        executeQuery.mockResolvedValue({
          success: true,
          data: []
        });

        const conditions = { name: 'John' };
        const options = {
          fields: ['id', 'name'],
          orderBy: 'name ASC',
          limit: 10,
          offset: 5
        };

        await testModel.find(conditions, options);

        expect(executeQuery).toHaveBeenCalledWith(
          'SELECT id, name FROM test_table WHERE name = ? ORDER BY name ASC LIMIT ? OFFSET ?',
          ['John', 10, 5]
        );
      });

      test('should throw error when query fails', async () => {
        executeQuery.mockResolvedValue({
          success: false,
          error: 'Database error'
        });

        await expect(testModel.find()).rejects.toThrow('Query failed: Database error');
      });
    });

    describe('count', () => {
      test('should count records correctly', async () => {
        executeQuery.mockResolvedValue({
          success: true,
          data: [{ count: 5 }]
        });

        const result = await testModel.count({ age: 30 });

        expect(executeQuery).toHaveBeenCalledWith(
          'SELECT COUNT(*) as count FROM test_table WHERE age = ?',
          [30]
        );
        expect(result).toBe(5);
      });

      test('should throw error when count fails', async () => {
        executeQuery.mockResolvedValue({
          success: false,
          error: 'Database error'
        });

        await expect(testModel.count()).rejects.toThrow('Count query failed: Database error');
      });
    });

    describe('create', () => {
      test('should create record successfully', async () => {
        const newData = {
          id: 'test-123',
          name: 'John Doe',
          email: 'john@example.com',
          age: 30
        };

        executeQuery.mockResolvedValue({
          success: true,
          data: { insertId: 1 }
        });

        // Mock findById for the return value
        const mockCreatedRecord = { ...newData, created_at: new Date() };
        jest.spyOn(testModel, 'findById').mockResolvedValue(mockCreatedRecord);

        const result = await testModel.create(newData);

        expect(executeQuery).toHaveBeenCalledWith(
          expect.stringContaining('INSERT INTO test_table'),
          expect.arrayContaining(['test-123', 'John Doe', 'john@example.com', 30])
        );
        expect(result).toMatchObject(newData);
      });

      test('should throw error on validation failure', async () => {
        const invalidData = {
          id: '',
          name: 'John',
          email: 'invalid-email'
        };

        await expect(testModel.create(invalidData)).rejects.toThrow('Validation failed');
      });

      test('should throw error when insert fails', async () => {
        const validData = {
          id: 'test-123',
          name: 'John Doe',
          email: 'john@example.com',
          age: 30
        };

        executeQuery.mockResolvedValue({
          success: false,
          error: 'Insert failed'
        });

        await expect(testModel.create(validData)).rejects.toThrow('Insert failed: Insert failed');
      });
    });

    describe('update', () => {
      test('should update record successfully', async () => {
        const updateData = {
          name: 'John Updated',
          age: 31
        };

        executeQuery.mockResolvedValue({
          success: true,
          data: { affectedRows: 1 }
        });

        // Mock findById for the return value
        const mockUpdatedRecord = { id: 'test-123', ...updateData };
        jest.spyOn(testModel, 'findById').mockResolvedValue(mockUpdatedRecord);

        const result = await testModel.update('test-123', updateData);

        expect(executeQuery).toHaveBeenCalledWith(
          'UPDATE test_table SET name = ?, age = ? WHERE id = ?',
          ['John Updated', 31, 'test-123']
        );
        expect(result).toMatchObject(updateData);
      });

      test('should throw error on validation failure', async () => {
        const invalidUpdateData = {
          email: 'invalid-email'
        };

        await expect(testModel.update('test-123', invalidUpdateData))
          .rejects.toThrow('Validation failed');
      });

      test('should throw error when update fails', async () => {
        const validUpdateData = { name: 'John Updated' };

        executeQuery.mockResolvedValue({
          success: false,
          error: 'Update failed'
        });

        await expect(testModel.update('test-123', validUpdateData))
          .rejects.toThrow('Update failed: Update failed');
      });
    });

    describe('delete', () => {
      test('should delete record successfully', async () => {
        executeQuery.mockResolvedValue({
          success: true,
          data: { affectedRows: 1 }
        });

        const result = await testModel.delete('test-123');

        expect(executeQuery).toHaveBeenCalledWith(
          'DELETE FROM test_table WHERE id = ?',
          ['test-123']
        );
        expect(result).toBe(true);
      });

      test('should return false when no records affected', async () => {
        executeQuery.mockResolvedValue({
          success: true,
          data: { affectedRows: 0 }
        });

        const result = await testModel.delete('non-existent');

        expect(result).toBe(false);
      });

      test('should throw error when delete fails', async () => {
        executeQuery.mockResolvedValue({
          success: false,
          error: 'Delete failed'
        });

        await expect(testModel.delete('test-123')).rejects.toThrow('Delete failed: Delete failed');
      });
    });
  });

  describe('Utility Methods', () => {
    test('should return correct primary key', () => {
      expect(testModel.getPrimaryKey()).toBe('id');
    });

    test('should identify datetime fields correctly', () => {
      expect(testModel._isDateTimeField('created_at')).toBe(true);
      expect(testModel._isDateTimeField('updated_at')).toBe(true);
      expect(testModel._isDateTimeField('timestamp')).toBe(true);
      expect(testModel._isDateTimeField('name')).toBe(false);
    });

    test('should identify JSON fields correctly', () => {
      expect(testModel._isJsonField('card_info')).toBe(true);
      expect(testModel._isJsonField('banker_cards')).toBe(true);
      expect(testModel._isJsonField('player_cards')).toBe(true);
      expect(testModel._isJsonField('name')).toBe(false);
    });

    test('should return connection pool', () => {
      const pool = testModel.getPool();
      expect(pool).toBeDefined();
    });
  });

  describe('executeRaw', () => {
    test('should execute raw query successfully', async () => {
      const mockData = [
        { id: 'test-1', name: 'John' },
        { id: 'test-2', name: 'Jane' }
      ];

      executeQuery.mockResolvedValue({
        success: true,
        data: mockData
      });

      const result = await testModel.executeRaw('SELECT * FROM test_table WHERE active = ?', [true]);

      expect(executeQuery).toHaveBeenCalledWith('SELECT * FROM test_table WHERE active = ?', [true]);
      expect(result).toHaveLength(2);
    });

    test('should throw error when raw query fails', async () => {
      executeQuery.mockResolvedValue({
        success: false,
        error: 'Query error'
      });

      await expect(testModel.executeRaw('INVALID SQL')).rejects.toThrow('Raw query failed: Query error');
    });
  });
});