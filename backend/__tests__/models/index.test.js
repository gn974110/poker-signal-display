/**
 * Models Index Tests
 * Tests for the models index and utilities
 */

const {
  BaseModel,
  ScannerGameLog,
  ScannerGameResult,
  ScannerGameStateHistory,
  ScannerApiMonitor,
  ScannerCardShoe,
  ModelValidator,
  QueryBuilder
} = require('../../src/models');

// Mock the database module
jest.mock('../../database/config/database', () => ({
  executeQuery: jest.fn(),
  pool: { getConnection: jest.fn() }
}));

describe('Models Index', () => {
  describe('Model Classes Export', () => {
    test('should export all model classes', () => {
      expect(BaseModel).toBeDefined();
      expect(ScannerGameLog).toBeDefined();
      expect(ScannerGameResult).toBeDefined();
      expect(ScannerGameStateHistory).toBeDefined();
      expect(ScannerApiMonitor).toBeDefined();
      expect(ScannerCardShoe).toBeDefined();
    });

    test('should export model instances', () => {
      const models = require('../../src/models');

      expect(models.ScannerGameLog).toBeInstanceOf(ScannerGameLog);
      expect(models.ScannerGameResult).toBeInstanceOf(ScannerGameResult);
      expect(models.ScannerGameStateHistory).toBeInstanceOf(ScannerGameStateHistory);
      expect(models.ScannerApiMonitor).toBeInstanceOf(ScannerApiMonitor);
      expect(models.ScannerCardShoe).toBeInstanceOf(ScannerCardShoe);
    });
  });

  describe('ModelValidator', () => {
    test('should validate game log data', () => {
      const validGameLog = {
        round_id: 'ROUND_001',
        shoe_id: 'SHOE_001',
        merchant_code: 'MERCHANT_A',
        hall: 'HALL_1',
        table_no: 'TABLE_01',
        state_sequence: 'S->P->D->I->G',
        start_time: new Date()
      };

      const result = ModelValidator.validateGameLog(validGameLog);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should validate game result data', () => {
      const validGameResult = {
        round_id: 'ROUND_001',
        result: 'Banker Win',
        banker_cards: [{ suit: 'Hearts', rank: 'K', value: 0 }],
        player_cards: [{ suit: 'Spades', rank: 'A', value: 1 }],
        banker_points: 8,
        player_points: 1,
        total_cards_dealt: 2
      };

      const result = ModelValidator.validateGameResult(validGameResult);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should validate state history data', () => {
      const validStateHistory = {
        round_id: 'ROUND_001',
        sequence_no: 1,
        status: 'S',
        status_message: 'Game started'
      };

      const result = ModelValidator.validateStateHistory(validStateHistory);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should validate API monitor data', () => {
      const validApiMonitor = {
        round_id: 'ROUND_001',
        api_type: 'game_start',
        url: 'https://api.example.com/game/start',
        response_status: 200,
        latency: 150,
        is_success: true
      };

      const result = ModelValidator.validateApiMonitor(validApiMonitor);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should validate card shoe data', () => {
      const validCardShoe = {
        shoe_id: 'SHOE_001',
        merchant_code: 'MERCHANT_A',
        hall: 'HALL_1',
        table_no: 'TABLE_01',
        shoe_start_time: new Date()
      };

      const result = ModelValidator.validateCardShoe(validCardShoe);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should return result types', () => {
      const resultTypes = ModelValidator.getResultTypes();

      expect(resultTypes).toContain('Banker Win');
      expect(resultTypes).toContain('Player Win');
      expect(resultTypes).toContain('Tie');
    });

    test('should return status codes', () => {
      const statusCodes = ModelValidator.getStatusCodes();

      expect(statusCodes).toHaveProperty('S');
      expect(statusCodes).toHaveProperty('P');
      expect(statusCodes).toHaveProperty('G');
      expect(statusCodes.S).toContain('Start');
    });

    test('should return API types', () => {
      const apiTypes = ModelValidator.getApiTypes();

      expect(apiTypes).toHaveProperty('game_start');
      expect(apiTypes).toHaveProperty('card_dealt');
      expect(apiTypes).toHaveProperty('game_result');
    });

    test('should return shoe statuses', () => {
      const shoeStatuses = ModelValidator.getShoeStatuses();

      expect(shoeStatuses).toHaveProperty('active');
      expect(shoeStatuses).toHaveProperty('completed');
      expect(shoeStatuses).toHaveProperty('error');
      expect(shoeStatuses).toHaveProperty('paused');
    });
  });

  describe('QueryBuilder', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    describe('getCompleteGameData', () => {
      test('should fetch complete game data successfully', async () => {
        const models = require('../../src/models');

        // Mock all the model methods
        jest.spyOn(models.ScannerGameLog, 'getGameDetails').mockResolvedValue({
          round_id: 'ROUND_001',
          shoe_id: 'SHOE_001',
          merchant_code: 'MERCHANT_A'
        });

        jest.spyOn(models.ScannerGameResult, 'getFullResult').mockResolvedValue({
          round_id: 'ROUND_001',
          result: 'Banker Win'
        });

        jest.spyOn(models.ScannerGameStateHistory, 'getGameStateHistory').mockResolvedValue([
          { sequence_no: 1, status: 'S' },
          { sequence_no: 2, status: 'P' }
        ]);

        jest.spyOn(models.ScannerApiMonitor, 'getApiMonitorData').mockResolvedValue([
          { api_type: 'game_start', latency: 100 }
        ]);

        jest.spyOn(models.ScannerCardShoe, 'getShoeStats').mockResolvedValue({
          shoe_id: 'SHOE_001',
          total_rounds: 50
        });

        const result = await QueryBuilder.getCompleteGameData('ROUND_001');

        expect(result).toHaveProperty('game_log');
        expect(result).toHaveProperty('game_result');
        expect(result).toHaveProperty('state_history');
        expect(result).toHaveProperty('api_monitor');
        expect(result).toHaveProperty('shoe_info');
        expect(result.game_log.round_id).toBe('ROUND_001');
        expect(result.state_history).toHaveLength(2);
      });

      test('should return null when game log not found', async () => {
        const models = require('../../src/models');

        jest.spyOn(models.ScannerGameLog, 'getGameDetails').mockResolvedValue(null);

        const result = await QueryBuilder.getCompleteGameData('NON_EXISTENT');

        expect(result).toBeNull();
      });

      test('should handle errors gracefully', async () => {
        const models = require('../../src/models');

        jest.spyOn(models.ScannerGameLog, 'getGameDetails').mockRejectedValue(
          new Error('Database error')
        );

        await expect(QueryBuilder.getCompleteGameData('ROUND_001'))
          .rejects.toThrow('Failed to get complete game data');
      });
    });

    describe('getDashboardStats', () => {
      test('should fetch comprehensive dashboard statistics', async () => {
        const models = require('../../src/models');

        // Mock all the statistical methods
        jest.spyOn(models.ScannerGameLog, 'getGameStats').mockResolvedValue({
          total_games: 100,
          banker_wins: 45
        });

        jest.spyOn(models.ScannerGameResult, 'getResultStats').mockResolvedValue({
          banker_win_rate: '45.00',
          player_win_rate: '40.00'
        });

        jest.spyOn(models.ScannerApiMonitor, 'getApiPerformanceStats').mockResolvedValue({
          avg_latency: 150,
          success_rate: '98.50'
        });

        jest.spyOn(models.ScannerCardShoe, 'getAggregateStats').mockResolvedValue({
          total_shoes: 10,
          completion_rate: '95.00'
        });

        jest.spyOn(models.ScannerCardShoe, 'getActiveShoes').mockResolvedValue([
          { shoe_id: 'SHOE_001', status: 'active' },
          { shoe_id: 'SHOE_002', status: 'active' }
        ]);

        const filters = {
          start_date: '2023-12-01',
          end_date: '2023-12-31',
          merchant_code: 'MERCHANT_A'
        };

        const result = await QueryBuilder.getDashboardStats(filters);

        expect(result).toHaveProperty('period');
        expect(result).toHaveProperty('games');
        expect(result).toHaveProperty('results');
        expect(result).toHaveProperty('api_performance');
        expect(result).toHaveProperty('shoes');
        expect(result).toHaveProperty('active_shoes');
        expect(result).toHaveProperty('active_shoes_details');
        expect(result.active_shoes).toBe(2);
        expect(result.period.start_date).toBe('2023-12-01');
      });

      test('should handle errors in dashboard stats', async () => {
        const models = require('../../src/models');

        jest.spyOn(models.ScannerGameLog, 'getGameStats').mockRejectedValue(
          new Error('Database error')
        );

        await expect(QueryBuilder.getDashboardStats())
          .rejects.toThrow('Failed to get dashboard stats');
      });
    });

    describe('getSystemHealth', () => {
      test('should calculate system health status', async () => {
        const models = require('../../src/models');

        // Mock health check methods
        jest.spyOn(models.ScannerGameLog, 'getIncompleteGames').mockResolvedValue([
          { round_id: 'ROUND_001' }
        ]);

        jest.spyOn(models.ScannerApiMonitor, 'getApiHealthStatus').mockResolvedValue([
          { api_type: 'game_start', health_status: 'healthy' },
          { api_type: 'card_dealt', health_status: 'degraded' }
        ]);

        jest.spyOn(models.ScannerGameStateHistory, 'getIncompleteSequences').mockResolvedValue([
          { round_id: 'ROUND_001', last_status: 'P' }
        ]);

        jest.spyOn(models.ScannerCardShoe, 'getShoesNearingCompletion').mockResolvedValue([
          { shoe_id: 'SHOE_001', estimated_cards_remaining: 30 }
        ]);

        const result = await QueryBuilder.getSystemHealth(15);

        expect(result).toHaveProperty('overall_status');
        expect(result).toHaveProperty('health_score');
        expect(result).toHaveProperty('incomplete_games');
        expect(result).toHaveProperty('api_health');
        expect(result).toHaveProperty('details');
        expect(result.incomplete_games).toBe(1);
        expect(result.shoes_ending_soon).toBe(1);
        expect(['healthy', 'degraded', 'unhealthy']).toContain(result.overall_status);
      });

      test('should calculate unhealthy status with many issues', async () => {
        const models = require('../../src/models');

        // Mock many issues
        jest.spyOn(models.ScannerGameLog, 'getIncompleteGames').mockResolvedValue(
          Array(10).fill({ round_id: 'ROUND_001' })
        );

        jest.spyOn(models.ScannerApiMonitor, 'getApiHealthStatus').mockResolvedValue([
          { api_type: 'game_start', health_status: 'unhealthy' }
        ]);

        jest.spyOn(models.ScannerGameStateHistory, 'getIncompleteSequences').mockResolvedValue(
          Array(15).fill({ round_id: 'ROUND_001' })
        );

        jest.spyOn(models.ScannerCardShoe, 'getShoesNearingCompletion').mockResolvedValue([]);

        const result = await QueryBuilder.getSystemHealth();

        expect(result.overall_status).toBe('unhealthy');
        expect(result.health_score).toBeLessThan(60);
      });

      test('should handle errors in system health check', async () => {
        const models = require('../../src/models');

        jest.spyOn(models.ScannerGameLog, 'getIncompleteGames').mockRejectedValue(
          new Error('Database error')
        );

        await expect(QueryBuilder.getSystemHealth())
          .rejects.toThrow('Failed to get system health');
      });
    });
  });

  describe('Integration', () => {
    test('should provide consistent interface across all models', () => {
      const models = require('../../src/models');

      // All model instances should have common methods
      const commonMethods = ['validate', 'transform', 'toDatabase', 'findById', 'find', 'create', 'update', 'delete'];

      commonMethods.forEach(method => {
        expect(models.ScannerGameLog[method]).toBeInstanceOf(Function);
        expect(models.ScannerGameResult[method]).toBeInstanceOf(Function);
        expect(models.ScannerGameStateHistory[method]).toBeInstanceOf(Function);
        expect(models.ScannerApiMonitor[method]).toBeInstanceOf(Function);
        expect(models.ScannerCardShoe[method]).toBeInstanceOf(Function);
      });
    });

    test('should validate data consistently across validators', () => {
      // Test that invalid data is rejected consistently
      const invalidData = {};

      expect(ModelValidator.validateGameLog(invalidData).isValid).toBe(false);
      expect(ModelValidator.validateGameResult(invalidData).isValid).toBe(false);
      expect(ModelValidator.validateStateHistory(invalidData).isValid).toBe(false);
      expect(ModelValidator.validateApiMonitor(invalidData).isValid).toBe(false);
      expect(ModelValidator.validateCardShoe(invalidData).isValid).toBe(false);
    });
  });
});