/**
 * ScannerGameLog Model Tests
 * Tests for the scanner game log model
 */

const ScannerGameLog = require('../../src/models/ScannerGameLog');
const { executeQuery } = require('../../database/config/database');

// Mock the database module
jest.mock('../../database/config/database', () => ({
  executeQuery: jest.fn(),
  pool: { getConnection: jest.fn() }
}));

describe('ScannerGameLog', () => {
  let gameLogModel;

  beforeEach(() => {
    gameLogModel = new ScannerGameLog();
    jest.clearAllMocks();
  });

  describe('Schema Validation', () => {
    test('should validate valid game log data', () => {
      const validData = {
        round_id: 'ROUND_001',
        shoe_id: 'SHOE_001',
        merchant_code: 'MERCHANT_A',
        hall: 'HALL_1',
        table_no: 'TABLE_01',
        state_sequence: 'S->P->D->I->G',
        start_time: new Date('2023-12-01T10:00:00Z'),
        end_time: new Date('2023-12-01T10:05:00Z'),
        duration: 300,
        push_domain: 'wss://push.example.com',
        has_error: false
      };

      const result = gameLogModel.validate(validData);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should reject invalid round_id', () => {
      const invalidData = {
        round_id: '', // Empty string
        shoe_id: 'SHOE_001',
        merchant_code: 'MERCHANT_A',
        hall: 'HALL_1',
        table_no: 'TABLE_01',
        state_sequence: 'S->P->D->I->G',
        start_time: new Date()
      };

      const result = gameLogModel.validate(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(err => err.field === 'round_id')).toBe(true);
    });

    test('should handle optional fields correctly', () => {
      const minimalData = {
        round_id: 'ROUND_001',
        shoe_id: 'SHOE_001',
        merchant_code: 'MERCHANT_A',
        hall: 'HALL_1',
        table_no: 'TABLE_01',
        state_sequence: 'S->P->D->I->G',
        start_time: new Date()
      };

      const result = gameLogModel.validate(minimalData);

      expect(result.isValid).toBe(true);
      expect(result.data.has_error).toBe(false); // Default value
      expect(result.data.is_completed).toBe(false); // Default value
    });

    test('should reject negative duration', () => {
      const invalidData = {
        round_id: 'ROUND_001',
        shoe_id: 'SHOE_001',
        merchant_code: 'MERCHANT_A',
        hall: 'HALL_1',
        table_no: 'TABLE_01',
        state_sequence: 'S->P->D->I->G',
        start_time: new Date(),
        duration: -100 // Negative duration
      };

      const result = gameLogModel.validate(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(err => err.field === 'duration')).toBe(true);
    });
  });

  describe('Model Configuration', () => {
    test('should use round_id as primary key', () => {
      expect(gameLogModel.getPrimaryKey()).toBe('round_id');
    });

    test('should identify datetime fields correctly', () => {
      expect(gameLogModel._isDateTimeField('start_time')).toBe(true);
      expect(gameLogModel._isDateTimeField('end_time')).toBe(true);
      expect(gameLogModel._isDateTimeField('created_at')).toBe(true);
      expect(gameLogModel._isDateTimeField('updated_at')).toBe(true);
      expect(gameLogModel._isDateTimeField('round_id')).toBe(false);
    });
  });

  describe('getGameDetails', () => {
    test('should fetch complete game details with joins', async () => {
      const mockGameDetails = {
        round_id: 'ROUND_001',
        shoe_id: 'SHOE_001',
        merchant_code: 'MERCHANT_A',
        hall: 'HALL_1',
        table_no: 'TABLE_01',
        result: 'Banker Win',
        banker_cards: [{ suit: 'Hearts', rank: 'K', value: 0 }],
        player_cards: [{ suit: 'Spades', rank: 'A', value: 1 }],
        banker_points: 8,
        player_points: 1,
        shoe_total_rounds: 50,
        shoe_banker_wins: 25,
        shoe_player_wins: 20,
        shoe_ties: 5
      };

      executeQuery.mockResolvedValue({
        success: true,
        data: [mockGameDetails]
      });

      const result = await gameLogModel.getGameDetails('ROUND_001');

      expect(executeQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['ROUND_001']
      );
      expect(result).toMatchObject(mockGameDetails);
    });

    test('should return null when game not found', async () => {
      executeQuery.mockResolvedValue({
        success: true,
        data: []
      });

      const result = await gameLogModel.getGameDetails('NON_EXISTENT');

      expect(result).toBeNull();
    });
  });

  describe('getGamesList', () => {
    test('should fetch paginated games list with filters', async () => {
      const mockGames = [
        {
          round_id: 'ROUND_001',
          merchant_code: 'MERCHANT_A',
          hall: 'HALL_1',
          result: 'Banker Win'
        },
        {
          round_id: 'ROUND_002',
          merchant_code: 'MERCHANT_A',
          hall: 'HALL_1',
          result: 'Player Win'
        }
      ];

      // Mock count query
      executeQuery.mockResolvedValueOnce({
        success: true,
        data: [{ total: 100 }]
      });

      // Mock data query
      executeQuery.mockResolvedValueOnce({
        success: true,
        data: mockGames
      });

      const filters = {
        merchant_code: 'MERCHANT_A',
        hall: 'HALL_1'
      };

      const pagination = {
        page: 1,
        limit: 20
      };

      const result = await gameLogModel.getGamesList(filters, pagination);

      expect(result.data).toHaveLength(2);
      expect(result.pagination.total).toBe(100);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(20);
      expect(result.pagination.totalPages).toBe(5);
      expect(result.pagination.hasNext).toBe(true);
      expect(result.pagination.hasPrev).toBe(false);
    });

    test('should handle date range filters', async () => {
      executeQuery.mockResolvedValueOnce({
        success: true,
        data: [{ total: 10 }]
      });

      executeQuery.mockResolvedValueOnce({
        success: true,
        data: []
      });

      const filters = {
        start_date: '2023-12-01',
        end_date: '2023-12-31'
      };

      await gameLogModel.getGamesList(filters);

      // Check that both queries included date filters
      expect(executeQuery).toHaveBeenCalledWith(
        expect.stringContaining('gl.start_time >= ?'),
        expect.arrayContaining(['2023-12-01', '2023-12-31'])
      );
    });
  });

  describe('getGameStats', () => {
    test('should calculate comprehensive game statistics', async () => {
      const mockStats = {
        total_games: 100,
        games_with_errors: 5,
        banker_wins: 45,
        player_wins: 40,
        ties: 15,
        avg_duration: 180.5,
        earliest_game: '2023-12-01 10:00:00',
        latest_game: '2023-12-01 18:00:00',
        unique_shoes: 10,
        unique_tables: 5
      };

      executeQuery.mockResolvedValue({
        success: true,
        data: [mockStats]
      });

      const result = await gameLogModel.getGameStats({
        start_date: '2023-12-01',
        end_date: '2023-12-31'
      });

      expect(result.total_games).toBe(100);
      expect(result.error_rate).toBe('5.00');
      expect(result.banker_win_rate).toBe('45.00');
      expect(result.player_win_rate).toBe('40.00');
      expect(result.tie_rate).toBe('15.00');
    });

    test('should handle zero games correctly', async () => {
      const mockStats = {
        total_games: 0,
        games_with_errors: 0,
        banker_wins: 0,
        player_wins: 0,
        ties: 0,
        avg_duration: null,
        earliest_game: null,
        latest_game: null,
        unique_shoes: 0,
        unique_tables: 0
      };

      executeQuery.mockResolvedValue({
        success: true,
        data: [mockStats]
      });

      const result = await gameLogModel.getGameStats();

      expect(result.error_rate).toBe(0);
      expect(result.banker_win_rate).toBe(0);
      expect(result.player_win_rate).toBe(0);
      expect(result.tie_rate).toBe(0);
    });
  });

  describe('getGamesByShoe', () => {
    test('should fetch games by shoe ID with results', async () => {
      const mockGames = [
        {
          round_id: 'ROUND_001',
          shoe_id: 'SHOE_001',
          start_time: '2023-12-01 10:00:00',
          result: 'Banker Win',
          banker_points: 8,
          player_points: 1
        }
      ];

      executeQuery.mockResolvedValue({
        success: true,
        data: mockGames
      });

      const result = await gameLogModel.getGamesByShoe('SHOE_001', {
        includeResults: true,
        orderBy: 'start_time',
        orderDirection: 'ASC'
      });

      expect(executeQuery).toHaveBeenCalledWith(
        expect.stringContaining('LEFT JOIN scanner_game_result'),
        ['SHOE_001']
      );
      expect(result).toHaveLength(1);
      expect(result[0].round_id).toBe('ROUND_001');
    });

    test('should fetch games without results when includeResults is false', async () => {
      executeQuery.mockResolvedValue({
        success: true,
        data: []
      });

      await gameLogModel.getGamesByShoe('SHOE_001', { includeResults: false });

      expect(executeQuery).toHaveBeenCalledWith(
        expect.not.stringContaining('LEFT JOIN scanner_game_result'),
        ['SHOE_001']
      );
    });
  });

  describe('getIncompleteGames', () => {
    test('should fetch incomplete games older than timeout', async () => {
      const mockIncompleteGames = [
        {
          round_id: 'ROUND_001',
          start_time: '2023-12-01 09:00:00',
          is_completed: false
        }
      ];

      executeQuery.mockResolvedValue({
        success: true,
        data: mockIncompleteGames
      });

      const result = await gameLogModel.getIncompleteGames(30);

      expect(executeQuery).toHaveBeenCalledWith(
        expect.stringContaining('is_completed = false'),
        [30]
      );
      expect(result).toHaveLength(1);
      expect(result[0].round_id).toBe('ROUND_001');
    });
  });

  describe('markCompleted', () => {
    test('should mark game as completed with duration calculation', async () => {
      // Mock findById to return game with start time
      const mockGame = {
        round_id: 'ROUND_001',
        start_time: new Date('2023-12-01T10:00:00Z')
      };

      jest.spyOn(gameLogModel, 'findById').mockResolvedValue(mockGame);

      // Mock update method
      jest.spyOn(gameLogModel, 'update').mockResolvedValue({
        ...mockGame,
        is_completed: true,
        end_time: new Date('2023-12-01T10:05:00Z'),
        duration: 300
      });

      const completionData = {
        end_time: new Date('2023-12-01T10:05:00Z')
      };

      const result = await gameLogModel.markCompleted('ROUND_001', completionData);

      expect(gameLogModel.update).toHaveBeenCalledWith(
        'ROUND_001',
        expect.objectContaining({
          is_completed: true,
          duration: 300 // 5 minutes = 300 seconds
        })
      );
      expect(result.is_completed).toBe(true);
    });

    test('should mark completed without duration when no start time', async () => {
      jest.spyOn(gameLogModel, 'findById').mockResolvedValue(null);
      jest.spyOn(gameLogModel, 'update').mockResolvedValue({
        round_id: 'ROUND_001',
        is_completed: true
      });

      const result = await gameLogModel.markCompleted('ROUND_001');

      expect(gameLogModel.update).toHaveBeenCalledWith(
        'ROUND_001',
        expect.objectContaining({
          is_completed: true
        })
      );
    });
  });

  describe('Error Handling', () => {
    test('should handle database errors gracefully', async () => {
      executeQuery.mockResolvedValue({
        success: false,
        error: 'Connection timeout'
      });

      await expect(gameLogModel.getGameDetails('ROUND_001')).rejects.toThrow();
    });
  });
});