/**
 * GameService Test Suite
 * Comprehensive tests for GameService business logic
 */

const GameService = require('../GameService');
const { getDAOFactory } = require('../../dao');

// Mock DAO Factory
jest.mock('../../dao', () => ({
  getDAOFactory: jest.fn()
}));

describe('GameService', () => {
  let gameService;
  let mockDAOFactory;
  let mockGameLogDAO;
  let mockGameResultDAO;
  let mockStateHistoryDAO;
  let mockApiMonitorDAO;

  beforeEach(() => {
    gameService = new GameService();

    mockGameLogDAO = {
      getGameByRoundId: jest.fn(),
      getGamesList: jest.fn(),
      getGameStats: jest.fn(),
      find: jest.fn(),
      getMerchantStats: jest.fn(),
      getTableStats: jest.fn(),
      getHourlyData: jest.fn()
    };

    mockGameResultDAO = {
      findById: jest.fn(),
      getResultStats: jest.fn(),
      getResultTypes: jest.fn()
    };

    mockStateHistoryDAO = {
      getStateHistory: jest.fn()
    };

    mockApiMonitorDAO = {
      findByRoundId: jest.fn()
    };

    mockDAOFactory = {
      getDAO: jest.fn((type) => {
        switch (type) {
          case 'ScannerGameLog':
            return mockGameLogDAO;
          case 'ScannerGameResult':
            return mockGameResultDAO;
          case 'ScannerGameStateHistory':
            return mockStateHistoryDAO;
          case 'ScannerApiMonitor':
            return mockApiMonitorDAO;
          default:
            return null;
        }
      })
    };

    getDAOFactory.mockResolvedValue(mockDAOFactory);
  });

  afterEach(() => {
    jest.clearAllMocks();
    gameService.cleanup();
  });

  describe('getGameByRoundId', () => {
    test('should get complete game information successfully', async () => {
      const roundId = 'test-round-123';
      const mockGameLog = {
        round_id: roundId,
        merchant_code: 'TEST',
        hall: 'VIP',
        table_no: '01',
        has_error: false
      };
      const mockGameResult = {
        round_id: roundId,
        result: 'Banker Win',
        banker_points: 8,
        player_points: 5
      };
      const mockStateHistory = [
        { round_id: roundId, status: 'S', sequence_no: 1, push_attempted: true, push_success: true },
        { round_id: roundId, status: 'P', sequence_no: 2, push_attempted: true, push_success: true }
      ];
      const mockApiMonitorData = [
        { round_id: roundId, api_type: 'start', latency: 150, is_success: true },
        { round_id: roundId, api_type: 'result', latency: 200, is_success: true }
      ];

      mockGameLogDAO.getGameByRoundId.mockResolvedValue(mockGameLog);
      mockGameResultDAO.findById.mockResolvedValue(mockGameResult);
      mockStateHistoryDAO.getStateHistory.mockResolvedValue(mockStateHistory);
      mockApiMonitorDAO.findByRoundId.mockResolvedValue(mockApiMonitorData);

      const result = await gameService.getGameByRoundId(roundId);

      expect(result.gameLog).toBe(mockGameLog);
      expect(result.gameResult).toBe(mockGameResult);
      expect(result.stateHistory).toBe(mockStateHistory);
      expect(result.apiMonitorData).toBe(mockApiMonitorData);
      expect(result.performance.totalStates).toBe(2);
      expect(result.performance.totalApiCalls).toBe(2);
      expect(result.performance.avgApiLatency).toBe(175);
      expect(result.performance.hasErrors).toBe(false);
    });

    test('should throw error for non-existent game', async () => {
      const roundId = 'non-existent';
      mockGameLogDAO.getGameByRoundId.mockResolvedValue(null);

      await expect(gameService.getGameByRoundId(roundId))
        .rejects.toThrow('Game not found for round ID: non-existent');
    });

    test('should handle missing optional data gracefully', async () => {
      const roundId = 'test-round-123';
      const mockGameLog = { round_id: roundId, has_error: false };

      mockGameLogDAO.getGameByRoundId.mockResolvedValue(mockGameLog);
      mockGameResultDAO.findById.mockResolvedValue(null);
      mockStateHistoryDAO.getStateHistory.mockResolvedValue(null);
      mockApiMonitorDAO.findByRoundId.mockResolvedValue(null);

      const result = await gameService.getGameByRoundId(roundId);

      expect(result.gameResult).toBeNull();
      expect(result.stateHistory).toEqual([]);
      expect(result.apiMonitorData).toEqual([]);
      expect(result.performance.totalStates).toBe(0);
      expect(result.performance.totalApiCalls).toBe(0);
    });

    test('should validate required roundId parameter', async () => {
      await expect(gameService.getGameByRoundId())
        .rejects.toThrow('Missing required parameters: roundId');

      await expect(gameService.getGameByRoundId(null))
        .rejects.toThrow('Missing required parameters: roundId');
    });
  });

  describe('getGamesList', () => {
    test('should get paginated games list with statistics', async () => {
      const filters = { merchant_code: 'TEST' };
      const pagination = { page: 1, limit: 20 };
      const mockGamesList = {
        data: [
          { round_id: '1', duration: 120, has_error: false, merchant_code: 'TEST' },
          { round_id: '2', duration: 150, has_error: true, merchant_code: 'TEST' }
        ],
        meta: { total: 2 }
      };

      mockGameLogDAO.getGamesList.mockResolvedValue(mockGamesList);

      const result = await gameService.getGamesList(filters, pagination);

      expect(result.data).toBe(mockGamesList.data);
      expect(result.meta.stats.totalGames).toBe(2);
      expect(result.meta.stats.avgDuration).toBe(135);
      expect(result.meta.stats.errorCount).toBe(1);
      expect(result.meta.stats.errorRate).toBe('50.00');
    });

    test('should validate and normalize filters', async () => {
      const filters = {
        merchant_code: '  TEST  ',
        has_error: true,
        startDate: '2023-01-01T00:00:00.000Z',
        endDate: '2023-01-02T00:00:00.000Z'
      };

      mockGameLogDAO.getGamesList.mockResolvedValue({ data: [], meta: {} });

      await gameService.getGamesList(filters);

      const expectedFilters = {
        merchant_code: 'TEST',
        has_error: true,
        startDate: '2023-01-01T00:00:00.000Z',
        endDate: '2023-01-02T00:00:00.000Z'
      };

      expect(mockGameLogDAO.getGamesList).toHaveBeenCalledWith(
        expectedFilters,
        expect.objectContaining({ page: 1, limit: 20 })
      );
    });

    test('should handle empty results', async () => {
      mockGameLogDAO.getGamesList.mockResolvedValue({ data: [], meta: {} });

      const result = await gameService.getGamesList();

      expect(result.data).toEqual([]);
      expect(result.meta.stats).toBeUndefined();
    });
  });

  describe('getGameStateHistory', () => {
    test('should analyze state flow and calculate metrics', async () => {
      const roundId = 'test-round-123';
      const mockStates = [
        {
          round_id: roundId,
          status: 'S',
          sequence_no: 1,
          created_at: '2023-01-01T10:00:00.000Z',
          push_attempted: true,
          push_success: true
        },
        {
          round_id: roundId,
          status: 'P',
          sequence_no: 2,
          created_at: '2023-01-01T10:00:30.000Z',
          push_attempted: true,
          push_success: true
        },
        {
          round_id: roundId,
          status: 'G',
          sequence_no: 3,
          created_at: '2023-01-01T10:01:00.000Z',
          push_attempted: true,
          push_success: false
        }
      ];

      mockStateHistoryDAO.getStateHistory.mockResolvedValue(mockStates);

      const result = await gameService.getGameStateHistory(roundId);

      expect(result.states).toBe(mockStates);
      expect(result.summary.totalStates).toBe(3);
      expect(result.summary.stateSequence).toBe('S->P->G');
      expect(result.summary.hasErrors).toBe(false);
      expect(result.summary.pushSuccessRate).toBe('66.67'); // 2 out of 3
      expect(result.analysis.transitions).toHaveLength(2);
    });

    test('should handle empty state history', async () => {
      const roundId = 'test-round-123';
      mockStateHistoryDAO.getStateHistory.mockResolvedValue([]);

      const result = await gameService.getGameStateHistory(roundId);

      expect(result).toEqual([]);
    });

    test('should detect state anomalies', async () => {
      const roundId = 'test-round-123';
      const mockStates = [
        { round_id: roundId, status: 'S', sequence_no: 1 },
        { round_id: roundId, status: 'G', sequence_no: 2 }, // Skip P state
        { round_id: roundId, status: 'D', sequence_no: 3 }
      ];

      mockStateHistoryDAO.getStateHistory.mockResolvedValue(mockStates);

      const result = await gameService.getGameStateHistory(roundId);

      expect(result.analysis.anomalies).toEqual([
        {
          type: 'unexpected_state',
          expected: 'P',
          actual: 'G',
          position: 1
        }
      ]);
    });
  });

  describe('getGameStats', () => {
    test('should calculate comprehensive game statistics', async () => {
      const dateRange = {
        startDate: '2023-01-01T00:00:00.000Z',
        endDate: '2023-01-02T00:00:00.000Z'
      };

      const mockGameStats = {
        totalGames: 100,
        avgDuration: 120,
        errorCount: 5,
        errorRate: 5
      };

      const mockResultStats = {
        bankerWins: 45,
        playerWins: 44,
        ties: 11
      };

      const mockShoeStats = {
        totalShoes: 10,
        avgGamesPerShoe: 10
      };

      mockGameLogDAO.getGameStats.mockResolvedValue(mockGameStats);
      mockGameResultDAO.getResultStats.mockResolvedValue(mockResultStats);

      const result = await gameService.getGameStats(dateRange);

      expect(result.games).toBe(mockGameStats);
      expect(result.results).toBe(mockResultStats);
      expect(result.derived.completionRate).toBe('95.00'); // (100-5)/100
      expect(result.performance.errorRate).toBe(5);
    });

    test('should use default date range when not provided', async () => {
      mockGameLogDAO.getGameStats.mockResolvedValue({});
      mockGameResultDAO.getResultStats.mockResolvedValue({});

      await gameService.getGameStats();

      const call = mockGameLogDAO.getGameStats.mock.calls[0][0];
      expect(call.startDate).toBeDefined();
      expect(call.endDate).toBeDefined();
      expect(new Date(call.endDate) - new Date(call.startDate)).toBeLessThanOrEqual(7 * 24 * 60 * 60 * 1000);
    });
  });

  describe('getResultTypes', () => {
    test('should get result types with percentages', async () => {
      const mockResults = [
        { result: 'Banker Win', count: 45 },
        { result: 'Player Win', count: 44 },
        { result: 'Tie', count: 11 }
      ];

      mockGameResultDAO.getResultTypes.mockResolvedValue(mockResults);

      const result = await gameService.getResultTypes();

      expect(result[0].percentage).toBe('45.00');
      expect(result[0].expectedPercentage).toBe(45.8);
      expect(result[1].percentage).toBe('44.00');
      expect(result[1].expectedPercentage).toBe(44.6);
      expect(result[2].percentage).toBe('11.00');
      expect(result[2].expectedPercentage).toBe(9.6);
    });
  });

  describe('getRecentGames', () => {
    test('should get recent games with status analysis', async () => {
      const mockGames = [
        {
          round_id: '1',
          start_time: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
          duration: 60,
          has_error: false
        },
        {
          round_id: '2',
          start_time: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          duration: 300,
          has_error: true
        }
      ];

      mockGameLogDAO.find.mockResolvedValue(mockGames);

      const result = await gameService.getRecentGames(10);

      expect(result[0].isRecent).toBe(true);
      expect(result[0].status).toBe('fast');
      expect(result[0].durationCategory).toBe('fast');

      expect(result[1].isRecent).toBe(false);
      expect(result[1].status).toBe('error');
      expect(result[1].durationCategory).toBe('very_slow');
    });

    test('should enforce limit constraints', async () => {
      mockGameLogDAO.find.mockResolvedValue([]);

      await gameService.getRecentGames(200); // Request more than max

      expect(mockGameLogDAO.find).toHaveBeenCalledWith(
        {},
        expect.objectContaining({ limit: 50 }) // Should be capped at 50
      );
    });
  });

  describe('searchGames', () => {
    test('should search games by round ID', async () => {
      const searchParams = {
        query: 'test-123',
        type: 'round_id',
        pagination: { page: 1, limit: 10 }
      };

      const mockResults = [
        { round_id: 'test-123', merchant_code: 'TEST' }
      ];

      mockGameLogDAO.find.mockResolvedValue(mockResults);

      const result = await gameService.searchGames(searchParams);

      expect(result.results).toBe(mockResults);
      expect(result.searchMeta.query).toBe('test-123');
      expect(result.searchMeta.type).toBe('round_id');
      expect(mockGameLogDAO.find).toHaveBeenCalledWith(
        { round_id: 'test-123' },
        expect.objectContaining({ page: 1, limit: 10 })
      );
    });

    test('should search games by table combination', async () => {
      const searchParams = {
        query: 'VIP-01',
        type: 'table'
      };

      mockGameLogDAO.find.mockResolvedValue([]);

      await gameService.searchGames(searchParams);

      expect(mockGameLogDAO.find).toHaveBeenCalledWith(
        { hall: 'VIP', table_no: '01' },
        expect.objectContaining({ page: 1, limit: 20 })
      );
    });

    test('should perform general search across multiple fields', async () => {
      const searchParams = {
        query: 'test',
        type: 'general'
      };

      mockGameLogDAO.find.mockResolvedValue([]);

      await gameService.searchGames(searchParams);

      expect(mockGameLogDAO.find).toHaveBeenCalledWith(
        {
          $or: [
            { round_id: { $like: '%test%' } },
            { merchant_code: { $like: '%test%' } },
            { hall: { $like: '%test%' } }
          ]
        },
        expect.objectContaining({ page: 1, limit: 20 })
      );
    });

    test('should validate required query parameter', async () => {
      const searchParams = { type: 'round_id' };

      await expect(gameService.searchGames(searchParams))
        .rejects.toThrow('Missing required parameters: query');
    });
  });

  describe('Helper Methods', () => {
    test('should calculate average latency correctly', () => {
      const apiData = [
        { latency: 100 },
        { latency: 200 },
        { latency: 300 }
      ];

      const avgLatency = gameService.calculateAvgLatency(apiData);
      expect(avgLatency).toBe(200);
    });

    test('should handle empty API data for latency calculation', () => {
      expect(gameService.calculateAvgLatency([])).toBe(0);
      expect(gameService.calculateAvgLatency(null)).toBe(0);
    });

    test('should detect API errors correctly', () => {
      const apiDataWithErrors = [
        { is_success: true, response_status: 200 },
        { is_success: false, response_status: 500 },
        { is_success: true, response_status: 404 }
      ];

      expect(gameService.hasApiErrors(apiDataWithErrors)).toBe(true);

      const apiDataNoErrors = [
        { is_success: true, response_status: 200 },
        { is_success: true, response_status: 201 }
      ];

      expect(gameService.hasApiErrors(apiDataNoErrors)).toBe(false);
    });

    test('should determine game status correctly', () => {
      expect(gameService.determineGameStatus({ has_error: true })).toBe('error');
      expect(gameService.determineGameStatus({ end_time: null })).toBe('in_progress');
      expect(gameService.determineGameStatus({ duration: 20, end_time: 'some-time' })).toBe('quick');
      expect(gameService.determineGameStatus({ duration: 400, end_time: 'some-time' })).toBe('slow');
      expect(gameService.determineGameStatus({ duration: 120, end_time: 'some-time' })).toBe('completed');
    });

    test('should categorize duration correctly', () => {
      expect(gameService.categorizeDuration(30)).toBe('fast');
      expect(gameService.categorizeDuration(120)).toBe('normal');
      expect(gameService.categorizeDuration(200)).toBe('slow');
      expect(gameService.categorizeDuration(400)).toBe('very_slow');
      expect(gameService.categorizeDuration(null)).toBe('unknown');
    });
  });

  describe('Caching', () => {
    test('should cache game data appropriately', async () => {
      const roundId = 'test-round-123';
      const mockGameLog = { round_id: roundId };

      mockGameLogDAO.getGameByRoundId.mockResolvedValue(mockGameLog);
      mockGameResultDAO.findById.mockResolvedValue(null);
      mockStateHistoryDAO.getStateHistory.mockResolvedValue([]);
      mockApiMonitorDAO.findByRoundId.mockResolvedValue([]);

      // First call
      await gameService.getGameByRoundId(roundId);
      expect(mockGameLogDAO.getGameByRoundId).toHaveBeenCalledTimes(1);

      // Second call should use cache
      await gameService.getGameByRoundId(roundId);
      expect(mockGameLogDAO.getGameByRoundId).toHaveBeenCalledTimes(1);
    });
  });
});