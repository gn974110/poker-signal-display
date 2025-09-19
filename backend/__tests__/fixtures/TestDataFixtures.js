/**
 * Test Data Fixtures
 * Provides reusable test data for all test suites
 * Handles setup and teardown of consistent test data
 */

const { executeQuery } = require('../../database/config/database');

class TestDataFixtures {
  constructor(testPrefix = `fixture-${Date.now()}`) {
    this.testPrefix = testPrefix;
    this.createdData = {
      shoes: [],
      rounds: [],
      results: [],
      states: [],
      monitors: []
    };
  }

  /**
   * Generate a complete game round with all related data
   */
  generateGameRound(options = {}) {
    const defaults = {
      roundId: `${this.testPrefix}-round-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      shoeId: `${this.testPrefix}-shoe-default`,
      merchantCode: 'TEST_MERCHANT',
      hall: 'Test Hall',
      tableNo: 'T001',
      result: 'Banker Win',
      bankerPoints: 9,
      playerPoints: 8,
      hasError: false,
      isCompleted: true,
      duration: 45
    };

    const config = { ...defaults, ...options };
    const now = new Date();
    const startTime = options.startTime || new Date(now.getTime() - (config.duration * 1000));

    return {
      gameLog: {
        round_id: config.roundId,
        shoe_id: config.shoeId,
        merchant_code: config.merchantCode,
        hall: config.hall,
        table_no: config.tableNo,
        state_sequence: config.hasError ? 'S->P->E' : 'S->P->D->I->G',
        start_time: startTime,
        end_time: config.isCompleted ? new Date(startTime.getTime() + (config.duration * 1000)) : null,
        duration: config.isCompleted ? config.duration : null,
        has_error: config.hasError,
        error_message: config.hasError ? 'Test error message' : null,
        is_completed: config.isCompleted
      },
      gameResult: {
        round_id: config.roundId,
        result: config.result,
        banker_cards: this.generateCards('banker', config.bankerPoints),
        player_cards: this.generateCards('player', config.playerPoints),
        banker_points: config.bankerPoints,
        player_points: config.playerPoints,
        is_natural: config.bankerPoints === 9 || config.playerPoints === 9,
        banker_natural: config.bankerPoints === 9,
        player_natural: config.playerPoints === 9,
        third_card_drawn: Math.random() > 0.7,
        created_at: new Date(startTime.getTime() + 30000)
      },
      stateHistory: this.generateStateHistory(config.roundId, startTime, config.hasError),
      apiMonitors: this.generateApiMonitors(config.roundId, startTime, config.hasError),
      cardShoeData: {
        shoe_id: config.shoeId,
        merchant_code: config.merchantCode,
        table_no: config.tableNo,
        total_rounds: 1,
        banker_wins: config.result === 'Banker Win' ? 1 : 0,
        player_wins: config.result === 'Player Win' ? 1 : 0,
        ties: config.result === 'Tie' ? 1 : 0,
        avg_latency: 75.5,
        max_latency: 150,
        min_latency: 45,
        error_count: config.hasError ? 1 : 0,
        start_time: new Date(startTime.getTime() - 300000), // 5 minutes before game
        end_time: config.isCompleted ? new Date(startTime.getTime() + 60000) : null,
        is_active: !config.isCompleted,
        status: config.isCompleted ? 'completed' : 'active'
      }
    };
  }

  /**
   * Generate realistic card combinations for given points
   */
  generateCards(player, targetPoints) {
    const suits = ['Hearts', 'Diamonds', 'Clubs', 'Spades'];
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 0, 0, 0]; // Face cards = 0

    const cards = [];
    let currentTotal = 0;

    // Generate first card
    const firstCardIndex = Math.floor(Math.random() * 13);
    cards.push({
      suit: suits[Math.floor(Math.random() * 4)],
      rank: ranks[firstCardIndex],
      value: values[firstCardIndex]
    });
    currentTotal += values[firstCardIndex];

    // Generate second card to try to reach target
    let remainingPoints = (targetPoints - currentTotal + 10) % 10;
    if (remainingPoints === 0 && targetPoints !== 0) remainingPoints = 10;

    let secondCardValue = remainingPoints;
    if (secondCardValue > 9) secondCardValue = 0;

    const secondCardIndex = values.indexOf(secondCardValue);
    if (secondCardIndex !== -1) {
      cards.push({
        suit: suits[Math.floor(Math.random() * 4)],
        rank: ranks[secondCardIndex],
        value: secondCardValue
      });
    } else {
      // Fallback to random card
      const fallbackIndex = Math.floor(Math.random() * 13);
      cards.push({
        suit: suits[Math.floor(Math.random() * 4)],
        rank: ranks[fallbackIndex],
        value: values[fallbackIndex]
      });
    }

    return cards;
  }

  /**
   * Generate complete state history for a game
   */
  generateStateHistory(roundId, startTime, hasError = false) {
    const states = [];
    const stateSequence = hasError ? ['S', 'P', 'E'] : ['S', 'P', 'D', 'I', 'G'];

    stateSequence.forEach((status, index) => {
      const stateTime = new Date(startTime.getTime() + (index * 8000)); // 8 seconds apart

      states.push({
        round_id: roundId,
        sequence_no: index + 1,
        status: status,
        status_message: this.getStatusMessage(status),
        card_info: this.getCardInfoForState(status),
        push_attempted: index > 0 && status !== 'E',
        push_success: index > 0 && status !== 'E' && !hasError,
        push_url: index > 0 ? `https://api.test.com/push/${status.toLowerCase()}` : null,
        push_response_code: this.getPushResponseCode(status, hasError),
        push_latency: index > 0 ? Math.floor(Math.random() * 100) + 30 : null,
        push_error: hasError && index > 0 ? 'Test push error' : null,
        error_details: status === 'E' ? 'Test error in game processing' : null,
        created_at: stateTime
      });
    });

    return states;
  }

  /**
   * Generate API monitor records for a game
   */
  generateApiMonitors(roundId, startTime, hasError = false) {
    const monitors = [];
    const apiTypes = hasError ?
      ['game_start', 'player_cards'] :
      ['game_start', 'player_cards', 'dealer_cards', 'game_result'];

    apiTypes.forEach((apiType, index) => {
      const callTime = new Date(startTime.getTime() + (index * 8000) + 1000); // 1 second after state

      monitors.push({
        round_id: roundId,
        api_type: apiType,
        url: `https://api.test.com/${apiType}`,
        request_method: 'POST',
        request_body: JSON.stringify(this.getApiRequestBody(apiType, roundId)),
        response_status: hasError && index === apiTypes.length - 1 ? 500 : 200,
        response_body: JSON.stringify(this.getApiResponseBody(apiType, hasError && index === apiTypes.length - 1)),
        latency: hasError && index === apiTypes.length - 1 ?
          Math.floor(Math.random() * 2000) + 1000 : // 1-3 seconds for errors
          Math.floor(Math.random() * 100) + 30,     // 30-130ms for success
        is_success: !(hasError && index === apiTypes.length - 1),
        error_type: hasError && index === apiTypes.length - 1 ? 'server_error' : null,
        error_message: hasError && index === apiTypes.length - 1 ? 'Internal server error' : null,
        retry_count: hasError && index === apiTypes.length - 1 ? Math.floor(Math.random() * 3) + 1 : 0,
        last_retry_at: hasError && index === apiTypes.length - 1 ? new Date(callTime.getTime() + 30000) : null,
        created_at: callTime
      });
    });

    return monitors;
  }

  /**
   * Helper methods for generating realistic test data
   */
  getStatusMessage(status) {
    const messages = {
      'S': 'Game Started',
      'P': 'Player Cards Dealt',
      'D': 'Dealer Cards Dealt',
      'I': 'Inspection Phase',
      'G': 'Game Complete',
      'E': 'Error State',
      'C': 'Cleanup Complete'
    };
    return messages[status] || `Unknown Status: ${status}`;
  }

  getCardInfoForState(status) {
    if (status === 'P') {
      return {
        cards: this.generateCards('player', Math.floor(Math.random() * 10)),
        total: Math.floor(Math.random() * 10)
      };
    } else if (status === 'D') {
      return {
        cards: this.generateCards('dealer', Math.floor(Math.random() * 10)),
        total: Math.floor(Math.random() * 10)
      };
    } else if (status === 'G') {
      return {
        result: ['Banker Win', 'Player Win', 'Tie'][Math.floor(Math.random() * 3)],
        banker_points: Math.floor(Math.random() * 10),
        player_points: Math.floor(Math.random() * 10)
      };
    }
    return null;
  }

  getPushResponseCode(status, hasError) {
    if (status === 'S' || status === 'I' || status === 'E') return null;
    return hasError ? 500 : 200;
  }

  getApiRequestBody(apiType, roundId) {
    const bodies = {
      'game_start': { round_id: roundId, action: 'start' },
      'player_cards': { round_id: roundId, cards: 'hidden' },
      'dealer_cards': { round_id: roundId, cards: 'hidden' },
      'game_result': { round_id: roundId, result: 'hidden' }
    };
    return bodies[apiType] || { round_id: roundId };
  }

  getApiResponseBody(apiType, hasError) {
    if (hasError) {
      return { success: false, error: 'Internal server error' };
    }
    return { success: true, message: `${apiType} processed successfully` };
  }

  /**
   * Create a batch of test games
   */
  async createTestGameBatch(count = 10, options = {}) {
    const games = [];
    const baseTime = new Date(Date.now() - 3600000); // 1 hour ago

    for (let i = 0; i < count; i++) {
      const gameOptions = {
        ...options,
        roundId: `${this.testPrefix}-batch-${i + 1}`,
        startTime: new Date(baseTime.getTime() + (i * 120000)), // 2 minutes apart
        result: ['Banker Win', 'Player Win', 'Tie'][i % 3],
        hasError: i % 10 === 9, // Every 10th game has error
        isCompleted: i % 20 !== 19 // Every 20th game is incomplete
      };

      const gameData = this.generateGameRound(gameOptions);
      games.push(gameData);
    }

    await this.persistGameBatch(games);
    return games;
  }

  /**
   * Persist a batch of games to database
   */
  async persistGameBatch(games) {
    for (const game of games) {
      await this.persistSingleGame(game);
    }
  }

  /**
   * Persist a single game with all its data
   */
  async persistSingleGame(game) {
    try {
      // Create shoe if not exists
      const shoeExists = await executeQuery(
        'SELECT shoe_id FROM scanner_card_shoe WHERE shoe_id = ?',
        [game.cardShoeData.shoe_id]
      );

      if (!shoeExists.data || shoeExists.data.length === 0) {
        await executeQuery(`
          INSERT INTO scanner_card_shoe (
            shoe_id, merchant_code, table_no, total_rounds, banker_wins, player_wins, ties,
            avg_latency, max_latency, min_latency, error_count, start_time, end_time, is_active, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          game.cardShoeData.shoe_id, game.cardShoeData.merchant_code, game.cardShoeData.table_no,
          game.cardShoeData.total_rounds, game.cardShoeData.banker_wins, game.cardShoeData.player_wins,
          game.cardShoeData.ties, game.cardShoeData.avg_latency, game.cardShoeData.max_latency,
          game.cardShoeData.min_latency, game.cardShoeData.error_count, game.cardShoeData.start_time,
          game.cardShoeData.end_time, game.cardShoeData.is_active, game.cardShoeData.status
        ]);
        this.createdData.shoes.push(game.cardShoeData.shoe_id);
      }

      // Create game log
      await executeQuery(`
        INSERT INTO scanner_game_log (
          round_id, shoe_id, merchant_code, hall, table_no, state_sequence,
          start_time, end_time, duration, has_error, error_message, is_completed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        game.gameLog.round_id, game.gameLog.shoe_id, game.gameLog.merchant_code,
        game.gameLog.hall, game.gameLog.table_no, game.gameLog.state_sequence,
        game.gameLog.start_time, game.gameLog.end_time, game.gameLog.duration,
        game.gameLog.has_error, game.gameLog.error_message, game.gameLog.is_completed
      ]);
      this.createdData.rounds.push(game.gameLog.round_id);

      // Create game result
      await executeQuery(`
        INSERT INTO scanner_game_result (
          round_id, result, banker_cards, player_cards, banker_points, player_points,
          is_natural, banker_natural, player_natural, third_card_drawn, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        game.gameResult.round_id, game.gameResult.result,
        JSON.stringify(game.gameResult.banker_cards), JSON.stringify(game.gameResult.player_cards),
        game.gameResult.banker_points, game.gameResult.player_points,
        game.gameResult.is_natural, game.gameResult.banker_natural,
        game.gameResult.player_natural, game.gameResult.third_card_drawn,
        game.gameResult.created_at
      ]);
      this.createdData.results.push(game.gameResult.round_id);

      // Create state history
      for (const state of game.stateHistory) {
        await executeQuery(`
          INSERT INTO scanner_game_state_history (
            round_id, sequence_no, status, status_message, card_info,
            push_attempted, push_success, push_url, push_response_code, push_latency,
            push_error, error_details, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          state.round_id, state.sequence_no, state.status, state.status_message,
          state.card_info ? JSON.stringify(state.card_info) : null,
          state.push_attempted, state.push_success, state.push_url,
          state.push_response_code, state.push_latency, state.push_error,
          state.error_details, state.created_at
        ]);
        this.createdData.states.push(`${state.round_id}-${state.sequence_no}`);
      }

      // Create API monitor records
      for (const monitor of game.apiMonitors) {
        await executeQuery(`
          INSERT INTO scanner_api_monitor (
            round_id, api_type, url, request_method, request_body, response_status,
            response_body, latency, is_success, error_type, error_message,
            retry_count, last_retry_at, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          monitor.round_id, monitor.api_type, monitor.url, monitor.request_method,
          monitor.request_body, monitor.response_status, monitor.response_body,
          monitor.latency, monitor.is_success, monitor.error_type, monitor.error_message,
          monitor.retry_count, monitor.last_retry_at, monitor.created_at
        ]);
        this.createdData.monitors.push(`${monitor.round_id}-${monitor.api_type}`);
      }

    } catch (error) {
      console.error('Error persisting game data:', error);
      throw error;
    }
  }

  /**
   * Clean up all created test data
   */
  async cleanup() {
    try {
      console.log(`Cleaning up test data with prefix: ${this.testPrefix}`);

      // Clean in reverse dependency order
      await executeQuery('DELETE FROM scanner_api_monitor WHERE round_id LIKE ?', [`${this.testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_state_history WHERE round_id LIKE ?', [`${this.testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_result WHERE round_id LIKE ?', [`${this.testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_game_log WHERE round_id LIKE ?', [`${this.testPrefix}%`]);
      await executeQuery('DELETE FROM scanner_card_shoe WHERE shoe_id LIKE ?', [`${this.testPrefix}%`]);

      console.log('Test data cleanup completed');
    } catch (error) {
      console.warn('Warning during cleanup:', error.message);
    }
  }

  /**
   * Get summary of created test data
   */
  getCreatedDataSummary() {
    return {
      shoes: this.createdData.shoes.length,
      rounds: this.createdData.rounds.length,
      results: this.createdData.results.length,
      states: this.createdData.states.length,
      monitors: this.createdData.monitors.length,
      prefix: this.testPrefix
    };
  }
}

module.exports = TestDataFixtures;