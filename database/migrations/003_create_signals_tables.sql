-- ==========================================
-- Migration 003: Create Signals Tables
-- ==========================================

-- Create poker_signals table
CREATE TABLE IF NOT EXISTS poker_signals (
    id VARCHAR(36) PRIMARY KEY,
    game_id VARCHAR(36) NOT NULL,
    player_id VARCHAR(36) NOT NULL,
    room_id VARCHAR(36) NOT NULL,
    signal_type ENUM('fold', 'call', 'raise', 'all_in', 'check', 'bet', 'small_blind', 'big_blind') NOT NULL,
    amount DECIMAL(12,2) DEFAULT NULL,
    round_stage ENUM('pre_flop', 'flop', 'turn', 'river', 'showdown') NOT NULL,
    hand_number INT DEFAULT 1,
    sequence_number INT NOT NULL,
    pot_size_before DECIMAL(15,2) DEFAULT 0.00,
    pot_size_after DECIMAL(15,2) DEFAULT 0.00,
    player_chips_before DECIMAL(12,2) DEFAULT 0.00,
    player_chips_after DECIMAL(12,2) DEFAULT 0.00,
    is_forced_action BOOLEAN DEFAULT FALSE,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
    FOREIGN KEY (room_id) REFERENCES poker_rooms(id) ON DELETE CASCADE,
    INDEX idx_game_id (game_id),
    INDEX idx_player_id (player_id),
    INDEX idx_room_id (room_id),
    INDEX idx_signal_type (signal_type),
    INDEX idx_timestamp (timestamp),
    INDEX idx_game_round (game_id, round_stage, sequence_number),
    INDEX idx_room_timestamp (room_id, timestamp)
) ENGINE=InnoDB;

-- Create signal_analytics table
CREATE TABLE IF NOT EXISTS signal_analytics (
    id VARCHAR(36) PRIMARY KEY,
    room_id VARCHAR(36) NOT NULL,
    game_id VARCHAR(36) NOT NULL,
    player_id VARCHAR(36) NOT NULL,
    date_period DATE NOT NULL,
    total_signals INT DEFAULT 0,
    fold_count INT DEFAULT 0,
    call_count INT DEFAULT 0,
    raise_count INT DEFAULT 0,
    all_in_count INT DEFAULT 0,
    check_count INT DEFAULT 0,
    bet_count INT DEFAULT 0,
    total_amount_wagered DECIMAL(15,2) DEFAULT 0.00,
    avg_bet_size DECIMAL(10,2) DEFAULT 0.00,
    win_rate DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (room_id) REFERENCES poker_rooms(id) ON DELETE CASCADE,
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
    UNIQUE KEY unique_analytics (room_id, game_id, player_id, date_period),
    INDEX idx_room_date (room_id, date_period),
    INDEX idx_player_date (player_id, date_period),
    INDEX idx_game_date (game_id, date_period)
) ENGINE=InnoDB;