-- ==========================================
-- Migration 002: Create Games Tables
-- ==========================================

-- Create games table
CREATE TABLE IF NOT EXISTS games (
    id VARCHAR(36) PRIMARY KEY,
    room_id VARCHAR(36) NOT NULL,
    game_type ENUM('texas_holdem', 'omaha', 'seven_card_stud', 'five_card_draw') DEFAULT 'texas_holdem',
    status ENUM('waiting', 'in_progress', 'completed', 'cancelled') DEFAULT 'waiting',
    current_pot DECIMAL(15,2) DEFAULT 0.00,
    current_round ENUM('pre_flop', 'flop', 'turn', 'river', 'showdown') DEFAULT 'pre_flop',
    dealer_position INT DEFAULT 0,
    small_blind_position INT DEFAULT 1,
    big_blind_position INT DEFAULT 2,
    max_players INT DEFAULT 10,
    current_players INT DEFAULT 0,
    small_blind_amount DECIMAL(10,2) NOT NULL,
    big_blind_amount DECIMAL(10,2) NOT NULL,
    started_at TIMESTAMP NULL,
    ended_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (room_id) REFERENCES poker_rooms(id) ON DELETE CASCADE,
    INDEX idx_room_id (room_id),
    INDEX idx_status (status),
    INDEX idx_game_type (game_type),
    INDEX idx_started_at (started_at),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- Create game_players table
CREATE TABLE IF NOT EXISTS game_players (
    id VARCHAR(36) PRIMARY KEY,
    game_id VARCHAR(36) NOT NULL,
    player_id VARCHAR(36) NOT NULL,
    seat_position INT NOT NULL,
    buy_in_amount DECIMAL(12,2) NOT NULL,
    current_chips DECIMAL(12,2) NOT NULL,
    status ENUM('active', 'folded', 'all_in', 'left') DEFAULT 'active',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    left_at TIMESTAMP NULL,

    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
    UNIQUE KEY unique_game_seat (game_id, seat_position),
    UNIQUE KEY unique_game_player (game_id, player_id),
    INDEX idx_game_id (game_id),
    INDEX idx_player_id (player_id),
    INDEX idx_status (status)
) ENGINE=InnoDB;