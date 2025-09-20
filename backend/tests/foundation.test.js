/**
 * Database Foundation Layer Unit Tests
 * Jest test suite for database utilities and DAO classes
 */

const { ScannerValidator, ValidationError } = require('../src/utils/validator');
const { GameLogDao, GameResultDao, GameStateHistoryDao, ApiMonitorDao, CardShoeDao } = require('../src/dao');

describe('Database Foundation Layer', () => {
  describe('Validator Utility', () => {
    describe('Round ID Validation', () => {
      test('should validate correct round ID', () => {
        const validRoundId = 'TEST_ROUND_001';
        expect(() => ScannerValidator.validateRoundId(validRoundId)).not.toThrow();
        expect(ScannerValidator.validateRoundId(validRoundId)).toBe(validRoundId);
      });

      test('should reject invalid round ID patterns', () => {
        const invalidRoundIds = [
          'invalid@round',
          'round with spaces',
          'round#123',
          '',
          null,
          undefined
        ];

        invalidRoundIds.forEach(id => {
          expect(() => ScannerValidator.validateRoundId(id)).toThrow(ValidationError);
        });
      });

      test('should reject round ID that is too long', () => {
        const longRoundId = 'A'.repeat(100);
        expect(() => ScannerValidator.validateRoundId(longRoundId)).toThrow(ValidationError);
      });
    });

    describe('Merchant Code Validation', () => {
      test('should validate correct merchant code', () => {
        const validMerchantCode = 'TEST_MERCHANT';
        expect(() => ScannerValidator.validateMerchantCode(validMerchantCode)).not.toThrow();
        expect(ScannerValidator.validateMerchantCode(validMerchantCode)).toBe(validMerchantCode);
      });

      test('should reject invalid merchant code patterns', () => {
        const invalidCodes = [
          'invalid@merchant',
          'merchant with spaces',
          'merchant#123',
          '',
          null,
          undefined
        ];

        invalidCodes.forEach(code => {
          expect(() => ScannerValidator.validateMerchantCode(code)).toThrow(ValidationError);
        });
      });
    });

    describe('Pagination Validation', () => {
      test('should validate correct pagination parameters', () => {
        const result = ScannerValidator.validatePagination(1, 20);
        expect(result).toEqual({ page: 1, limit: 20 });
      });

      test('should use default values for missing parameters', () => {
        const result = ScannerValidator.validatePagination(undefined, undefined);
        expect(result.page).toBe(1);
        expect(result.limit).toBe(20);
      });

      test('should reject invalid pagination parameters', () => {
        expect(() => ScannerValidator.validatePagination(0, 20)).toThrow();
        expect(() => ScannerValidator.validatePagination(1, 0)).toThrow();
        expect(() => ScannerValidator.validatePagination(10001, 20)).toThrow();
        expect(() => ScannerValidator.validatePagination(1, 101)).toThrow();
      });
    });

    describe('Date Range Validation', () => {
      test('should validate correct date range', () => {
        const startDate = '2025-01-01';
        const endDate = '2025-01-31';
        const result = ScannerValidator.validateDateRange(startDate, endDate);
        expect(result.startDate).toEqual(new Date(startDate));
        expect(result.endDate).toEqual(new Date(endDate));
      });

      test('should reject end date before start date', () => {
        const startDate = '2025-01-31';
        const endDate = '2025-01-01';
        expect(() => ScannerValidator.validateDateRange(startDate, endDate)).toThrow();
      });
    });

    describe('Schema Validation', () => {
      test('should validate game log data', () => {
        const validGameLog = {
          round_id: 'TEST_001',
          shoe_id: 'SHOE_001',
          merchant_code: 'MERCHANT_A',
          hall: 'VIP1',
          table_no: 'T01'
        };
        expect(() => ScannerValidator.validateGameLog(validGameLog)).not.toThrow();
      });

      test('should validate game result data', () => {
        const validGameResult = {
          round_id: 'TEST_001',
          result: 'Banker Win',
          banker_points: 8,
          player_points: 6
        };
        expect(() => ScannerValidator.validateGameResult(validGameResult)).not.toThrow();
      });

      test('should reject invalid result types', () => {
        const invalidGameResult = {
          round_id: 'TEST_001',
          result: 'Invalid Result',
          banker_points: 8,
          player_points: 6
        };
        expect(() => ScannerValidator.validateGameResult(invalidGameResult)).toThrow();
      });
    });
  });

  describe('DAO Classes', () => {
    describe('DAO Instantiation', () => {
      test('should instantiate all DAO classes', () => {
        expect(() => new GameLogDao()).not.toThrow();
        expect(() => new GameResultDao()).not.toThrow();
        expect(() => new GameStateHistoryDao()).not.toThrow();
        expect(() => new ApiMonitorDao()).not.toThrow();
        expect(() => new CardShoeDao()).not.toThrow();
      });

      test('should have correct table names', () => {
        const gameLogDao = new GameLogDao();
        const gameResultDao = new GameResultDao();
        const gameStateHistoryDao = new GameStateHistoryDao();
        const apiMonitorDao = new ApiMonitorDao();
        const cardShoeDao = new CardShoeDao();

        expect(gameLogDao.tableName).toBe('scanner_game_log');
        expect(gameResultDao.tableName).toBe('scanner_game_result');
        expect(gameStateHistoryDao.tableName).toBe('scanner_game_state_history');
        expect(apiMonitorDao.tableName).toBe('scanner_api_monitor');
        expect(cardShoeDao.tableName).toBe('scanner_card_shoe');
      });
    });

    describe('Query Building', () => {
      let gameLogDao;

      beforeEach(() => {
        gameLogDao = new GameLogDao();
      });

      test('should build basic SELECT query', () => {
        const { query, params } = gameLogDao.buildSelectQuery(['*'], {}, {});
        expect(query).toBe('SELECT * FROM scanner_game_log');
        expect(params).toEqual([]);
      });

      test('should build SELECT query with conditions', () => {
        const conditions = { round_id: 'TEST_001', merchant_code: 'ABC' };
        const { query, params } = gameLogDao.buildSelectQuery(['*'], conditions, {});

        expect(query).toContain('WHERE');
        expect(query).toContain('round_id = ?');
        expect(query).toContain('merchant_code = ?');
        expect(params).toEqual(['TEST_001', 'ABC']);
      });

      test('should build SELECT query with ordering', () => {
        const options = { orderBy: 'created_at', orderDirection: 'DESC' };
        const { query, params } = gameLogDao.buildSelectQuery(['*'], {}, options);

        expect(query).toContain('ORDER BY created_at DESC');
        expect(params).toEqual([]);
      });

      test('should build SELECT query with pagination', () => {
        const options = { limit: 20, offset: 40 };
        const { query, params } = gameLogDao.buildSelectQuery(['*'], {}, options);

        expect(query).toContain('LIMIT ?');
        expect(query).toContain('OFFSET ?');
        expect(params).toEqual([20, 40]);
      });

      test('should handle array conditions (IN clause)', () => {
        const conditions = { round_id: ['TEST_001', 'TEST_002', 'TEST_003'] };
        const { query, params } = gameLogDao.buildSelectQuery(['*'], conditions, {});

        expect(query).toContain('round_id IN (?, ?, ?)');
        expect(params).toEqual(['TEST_001', 'TEST_002', 'TEST_003']);
      });

      test('should handle operator conditions', () => {
        const conditions = {
          created_at: { operator: '>=', value: '2025-01-01' },
          duration: { operator: '<', value: 300 }
        };
        const { query, params } = gameLogDao.buildSelectQuery(['*'], conditions, {});

        expect(query).toContain('created_at >= ?');
        expect(query).toContain('duration < ?');
        expect(params).toEqual(['2025-01-01', 300]);
      });
    });

    describe('Field Name Sanitization', () => {
      let gameLogDao;

      beforeEach(() => {
        gameLogDao = new GameLogDao();
      });

      test('should allow valid field names', () => {
        const validFields = ['round_id', 'merchant_code', 'created_at', 'table_no'];
        validFields.forEach(field => {
          expect(() => gameLogDao.sanitizeFieldName(field)).not.toThrow();
        });
      });

      test('should reject invalid field names', () => {
        const invalidFields = ['field; DROP TABLE;', 'field with spaces', 'field@domain', '123field'];
        invalidFields.forEach(field => {
          expect(() => gameLogDao.sanitizeFieldName(field)).toThrow();
        });
      });
    });
  });

  describe('Configuration', () => {
    test('should load database configuration', () => {
      const { databaseConfig } = require('../src/config/database');

      expect(databaseConfig).toBeDefined();
      expect(databaseConfig.charset).toBe('utf8mb4');
      expect(databaseConfig.collation).toBe('utf8mb4_unicode_ci');
      expect(databaseConfig.connectionLimit).toBeGreaterThan(0);
    });

    test('should load table configuration', () => {
      const { tableConfig } = require('../src/config/database');

      expect(tableConfig.tables).toBeDefined();
      expect(tableConfig.tables.gameLog).toBe('scanner_game_log');
      expect(tableConfig.tables.gameResult).toBe('scanner_game_result');
      expect(tableConfig.tables.gameStateHistory).toBe('scanner_game_state_history');
      expect(tableConfig.tables.apiMonitor).toBe('scanner_api_monitor');
      expect(tableConfig.tables.cardShoe).toBe('scanner_card_shoe');
    });

    test('should load validation rules', () => {
      const { validationRules } = require('../src/config/database');

      expect(validationRules.roundId).toBeDefined();
      expect(validationRules.merchantCode).toBeDefined();
      expect(validationRules.pagination).toBeDefined();
    });
  });
});