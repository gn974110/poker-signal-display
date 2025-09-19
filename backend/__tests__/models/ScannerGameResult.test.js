/**
 * ScannerGameResult Model Tests
 * Tests for the scanner game result model
 */

const ScannerGameResult = require('../../src/models/ScannerGameResult');
const { executeQuery } = require('../../database/config/database');

// Mock the database module
jest.mock('../../database/config/database', () => ({
  executeQuery: jest.fn(),
  pool: { getConnection: jest.fn() }
}));

describe('ScannerGameResult', () => {
  let gameResultModel;

  beforeEach(() => {
    gameResultModel = new ScannerGameResult();
    jest.clearAllMocks();
  });

  describe('Schema Validation', () => {
    test('should validate valid game result data', () => {
      const validData = {
        round_id: 'ROUND_001',
        result: 'Banker Win',
        banker_cards: [
          { suit: 'Hearts', rank: 'K', value: 0 },
          { suit: 'Spades', rank: '8', value: 8 }
        ],
        player_cards: [
          { suit: 'Diamonds', rank: 'A', value: 1 },
          { suit: 'Clubs', rank: '6', value: 6 }
        ],
        banker_points: 8,
        player_points: 7,
        banker_natural: true,
        player_natural: false,
        total_cards_dealt: 4
      };

      const result = gameResultModel.validate(validData);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should reject invalid result type', () => {
      const invalidData = {
        round_id: 'ROUND_001',
        result: 'Invalid Result', // Not in enum
        banker_cards: [{ suit: 'Hearts', rank: 'K', value: 0 }],
        player_cards: [{ suit: 'Spades', rank: 'A', value: 1 }],
        banker_points: 0,
        player_points: 1,
        total_cards_dealt: 2
      };

      const result = gameResultModel.validate(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(err => err.field === 'result')).toBe(true);
    });

    test('should reject invalid card structure', () => {
      const invalidData = {
        round_id: 'ROUND_001',
        result: 'Banker Win',
        banker_cards: [
          { suit: 'InvalidSuit', rank: 'K', value: 0 } // Invalid suit
        ],
        player_cards: [
          { suit: 'Hearts', rank: 'A', value: 1 }
        ],
        banker_points: 0,
        player_points: 1,
        total_cards_dealt: 2
      };

      const result = gameResultModel.validate(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(err => err.field.includes('banker_cards'))).toBe(true);
    });

    test('should reject points outside valid range', () => {
      const invalidData = {
        round_id: 'ROUND_001',
        result: 'Banker Win',
        banker_cards: [{ suit: 'Hearts', rank: 'K', value: 0 }],
        player_cards: [{ suit: 'Spades', rank: 'A', value: 1 }],
        banker_points: 10, // Invalid: should be 0-9
        player_points: -1, // Invalid: should be 0-9
        total_cards_dealt: 2
      };

      const result = gameResultModel.validate(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(err => err.field === 'banker_points')).toBe(true);
      expect(result.errors.some(err => err.field === 'player_points')).toBe(true);
    });

    test('should validate third card objects', () => {
      const validData = {
        round_id: 'ROUND_001',
        result: 'Banker Win',
        banker_cards: [
          { suit: 'Hearts', rank: 'K', value: 0 },
          { suit: 'Spades', rank: '8', value: 8 }
        ],
        player_cards: [
          { suit: 'Diamonds', rank: 'A', value: 1 },
          { suit: 'Clubs', rank: '6', value: 6 },
          { suit: 'Hearts', rank: '2', value: 2 }
        ],
        banker_points: 8,
        player_points: 9,
        banker_third_card: null,
        player_third_card: { suit: 'Hearts', rank: '2', value: 2 },
        total_cards_dealt: 5
      };

      const result = gameResultModel.validate(validData);

      expect(result.isValid).toBe(true);
    });
  });

  describe('Model Configuration', () => {
    test('should use round_id as primary key', () => {
      expect(gameResultModel.getPrimaryKey()).toBe('round_id');
    });

    test('should identify JSON fields correctly', () => {
      expect(gameResultModel._isJsonField('banker_cards')).toBe(true);
      expect(gameResultModel._isJsonField('player_cards')).toBe(true);
      expect(gameResultModel._isJsonField('banker_third_card')).toBe(true);
      expect(gameResultModel._isJsonField('player_third_card')).toBe(true);
      expect(gameResultModel._isJsonField('side_bets')).toBe(true);
      expect(gameResultModel._isJsonField('round_id')).toBe(false);
    });
  });

  describe('Static Methods', () => {
    test('should return correct result types', () => {
      const resultTypes = ScannerGameResult.getResultTypes();

      expect(resultTypes).toContain('Banker Win');
      expect(resultTypes).toContain('Player Win');
      expect(resultTypes).toContain('Tie');
      expect(resultTypes).toHaveLength(3);
    });

    test('should calculate points correctly', () => {
      const cards = [
        { suit: 'Hearts', rank: 'K', value: 0 },
        { suit: 'Spades', rank: '8', value: 8 },
        { suit: 'Diamonds', rank: '3', value: 3 }
      ];

      const points = ScannerGameResult.calculatePoints(cards);
      expect(points).toBe(1); // (0 + 8 + 3) % 10 = 1
    });

    test('should handle empty cards array', () => {
      expect(ScannerGameResult.calculatePoints([])).toBe(0);
      expect(ScannerGameResult.calculatePoints(null)).toBe(0);
    });

    test('should validate card structure', () => {
      const validCard = { suit: 'Hearts', rank: 'K', value: 0 };
      const invalidCard = { suit: 'InvalidSuit', rank: 'K', value: 0 };

      expect(ScannerGameResult.isValidCard(validCard)).toBe(true);
      expect(ScannerGameResult.isValidCard(invalidCard)).toBe(false);
      expect(ScannerGameResult.isValidCard(null)).toBe(false);
    });
  });

  describe('getFullResult', () => {
    test('should fetch complete result with game log data', async () => {
      const mockResult = {
        round_id: 'ROUND_001',
        result: 'Banker Win',
        banker_cards: [{ suit: 'Hearts', rank: 'K', value: 0 }],
        player_cards: [{ suit: 'Spades', rank: 'A', value: 1 }],
        banker_points: 8,
        player_points: 1,
        start_time: '2023-12-01 10:00:00',
        end_time: '2023-12-01 10:05:00',
        merchant_code: 'MERCHANT_A',
        hall: 'HALL_1',
        table_no: 'TABLE_01',
        shoe_id: 'SHOE_001'
      };

      executeQuery.mockResolvedValue({
        success: true,
        data: [mockResult]
      });

      const result = await gameResultModel.getFullResult('ROUND_001');

      expect(executeQuery).toHaveBeenCalledWith(
        expect.stringContaining('INNER JOIN scanner_game_log'),
        ['ROUND_001']
      );
      expect(result).toMatchObject(mockResult);
    });

    test('should return null when result not found', async () => {
      executeQuery.mockResolvedValue({
        success: true,
        data: []
      });

      const result = await gameResultModel.getFullResult('NON_EXISTENT');

      expect(result).toBeNull();
    });
  });

  describe('getResultStats', () => {
    test('should calculate result statistics', async () => {
      const mockStats = {
        total_games: 100,
        banker_wins: 45,
        player_wins: 40,
        ties: 15,
        avg_banker_points: 4.5,
        avg_player_points: 4.2,
        banker_naturals: 20,
        player_naturals: 18,
        avg_cards_dealt: 4.8,
        four_card_games: 40,
        five_card_games: 35,
        six_card_games: 25
      };

      executeQuery.mockResolvedValue({
        success: true,
        data: [mockStats]
      });

      const result = await gameResultModel.getResultStats({
        start_date: '2023-12-01',
        end_date: '2023-12-31'
      });

      expect(result.banker_win_rate).toBe('45.00');
      expect(result.player_win_rate).toBe('40.00');
      expect(result.tie_rate).toBe('15.00');
      expect(result.natural_rate).toBe('38.00'); // (20 + 18) / 100 * 100
    });

    test('should handle zero games in stats', async () => {
      const mockStats = {
        total_games: 0,
        banker_wins: 0,
        player_wins: 0,
        ties: 0,
        avg_banker_points: null,
        avg_player_points: null,
        banker_naturals: 0,
        player_naturals: 0,
        avg_cards_dealt: null,
        four_card_games: 0,
        five_card_games: 0,
        six_card_games: 0
      };

      executeQuery.mockResolvedValue({
        success: true,
        data: [mockStats]
      });

      const result = await gameResultModel.getResultStats();

      expect(result.banker_win_rate).toBe(0);
      expect(result.player_win_rate).toBe(0);
      expect(result.tie_rate).toBe(0);
      expect(result.natural_rate).toBe(0);
    });
  });

  describe('getRecentResults', () => {
    test('should fetch recent results with filters', async () => {
      const mockResults = [
        {
          round_id: 'ROUND_002',
          result: 'Player Win',
          banker_points: 5,
          player_points: 6,
          start_time: '2023-12-01 11:00:00'
        },
        {
          round_id: 'ROUND_001',
          result: 'Banker Win',
          banker_points: 8,
          player_points: 1,
          start_time: '2023-12-01 10:00:00'
        }
      ];

      executeQuery.mockResolvedValue({
        success: true,
        data: mockResults
      });

      const result = await gameResultModel.getRecentResults({
        merchant_code: 'MERCHANT_A',
        table_no: 'TABLE_01'
      }, 50);

      expect(executeQuery).toHaveBeenCalledWith(
        expect.stringContaining('ORDER BY gl.start_time DESC'),
        expect.arrayContaining(['MERCHANT_A', 'TABLE_01', 50])
      );
      expect(result).toHaveLength(2);
    });
  });

  describe('getResultPattern', () => {
    test('should find pattern matches in recent results', async () => {
      const mockRecentResults = [
        { round_id: 'ROUND_001', result: 'Banker Win', start_time: '2023-12-01 10:00:00' },
        { round_id: 'ROUND_002', result: 'Banker Win', start_time: '2023-12-01 10:05:00' },
        { round_id: 'ROUND_003', result: 'Banker Win', start_time: '2023-12-01 10:10:00' },
        { round_id: 'ROUND_004', result: 'Player Win', start_time: '2023-12-01 10:15:00' }
      ];

      // Mock the getRecentResults method
      jest.spyOn(gameResultModel, 'getRecentResults').mockResolvedValue(mockRecentResults);

      const result = await gameResultModel.getResultPattern('BBB'); // Three banker wins

      expect(result).toHaveLength(1);
      expect(result[0].start_round).toBe('ROUND_001');
      expect(result[0].end_round).toBe('ROUND_003');
      expect(result[0].sequence).toHaveLength(3);
    });

    test('should return empty array for no pattern matches', async () => {
      const mockRecentResults = [
        { round_id: 'ROUND_001', result: 'Banker Win', start_time: '2023-12-01 10:00:00' },
        { round_id: 'ROUND_002', result: 'Player Win', start_time: '2023-12-01 10:05:00' }
      ];

      jest.spyOn(gameResultModel, 'getRecentResults').mockResolvedValue(mockRecentResults);

      const result = await gameResultModel.getResultPattern('BBB');

      expect(result).toHaveLength(0);
    });

    test('should handle empty pattern', async () => {
      const result = await gameResultModel.getResultPattern('');

      expect(result).toHaveLength(0);
    });
  });

  describe('createWithValidation', () => {
    test('should auto-calculate points and determine result', async () => {
      const inputData = {
        round_id: 'ROUND_001',
        banker_cards: [
          { suit: 'Hearts', rank: 'K', value: 0 },
          { suit: 'Spades', rank: '8', value: 8 }
        ],
        player_cards: [
          { suit: 'Diamonds', rank: 'A', value: 1 },
          { suit: 'Clubs', rank: '6', value: 6 }
        ]
      };

      // Mock the create method
      jest.spyOn(gameResultModel, 'create').mockResolvedValue({
        ...inputData,
        banker_points: 8,
        player_points: 7,
        result: 'Banker Win',
        banker_natural: true,
        player_natural: false,
        total_cards_dealt: 4
      });

      const result = await gameResultModel.createWithValidation(inputData);

      expect(gameResultModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          banker_points: 8,
          player_points: 7,
          result: 'Banker Win',
          banker_natural: true,
          player_natural: false,
          total_cards_dealt: 4
        })
      );
    });

    test('should detect naturals correctly', async () => {
      const inputData = {
        round_id: 'ROUND_001',
        banker_cards: [
          { suit: 'Hearts', rank: '9', value: 9 },
          { suit: 'Spades', rank: 'A', value: 1 }
        ],
        player_cards: [
          { suit: 'Diamonds', rank: '8', value: 8 },
          { suit: 'Clubs', rank: 'K', value: 0 }
        ]
      };

      jest.spyOn(gameResultModel, 'create').mockResolvedValue({
        ...inputData,
        banker_points: 0,
        player_points: 8,
        result: 'Player Win',
        banker_natural: false,
        player_natural: true
      });

      await gameResultModel.createWithValidation(inputData);

      expect(gameResultModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          banker_natural: false,
          player_natural: true
        })
      );
    });

    test('should determine tie result correctly', async () => {
      const inputData = {
        round_id: 'ROUND_001',
        banker_cards: [
          { suit: 'Hearts', rank: '5', value: 5 },
          { suit: 'Spades', rank: '2', value: 2 }
        ],
        player_cards: [
          { suit: 'Diamonds', rank: '3', value: 3 },
          { suit: 'Clubs', rank: '4', value: 4 }
        ]
      };

      jest.spyOn(gameResultModel, 'create').mockResolvedValue({
        ...inputData,
        banker_points: 7,
        player_points: 7,
        result: 'Tie'
      });

      await gameResultModel.createWithValidation(inputData);

      expect(gameResultModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          result: 'Tie'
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

      await expect(gameResultModel.getFullResult('ROUND_001')).rejects.toThrow();
    });
  });
});