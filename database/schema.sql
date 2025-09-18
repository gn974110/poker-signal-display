-- ==========================================
-- Poker Signal Display Database Schema
-- ==========================================

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS poker_signals;
USE poker_signals;

-- ==========================================
-- TABLES
-- ==========================================

-- Poker Rooms Table
-- Represents different poker rooms/tables
CREATE TABLE poker_rooms (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    max_players INT DEFAULT 10,
    min_buy_in DECIMAL(12,2) DEFAULT 0.00,
    max_buy_in DECIMAL(12,2) DEFAULT NULL,
    small_blind DECIMAL(10,2) DEFAULT 0.50,
    big_blind DECIMAL(10,2) DEFAULT 1.00,
    status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_status (status),
    INDEX idx_name (name),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- Players Table
-- Represents players in the system
CREATE TABLE players (
    id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    avatar_url VARCHAR(500),
    total_games_played INT DEFAULT 0,
    total_winnings DECIMAL(15,2) DEFAULT 0.00,
    status ENUM('active', 'inactive', 'banned') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_username (username),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- Games Table
-- Represents individual poker games/sessions
CREATE TABLE games (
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

-- Game Players Table
-- Junction table for players in specific games
CREATE TABLE game_players (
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

-- Poker Signals Table
-- Represents player actions/signals during games
CREATE TABLE poker_signals (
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

-- Signal Analytics Table
-- Pre-computed analytics for performance
CREATE TABLE signal_analytics (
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

-- ==========================================
-- VIEWS
-- ==========================================

-- Active Games View
CREATE VIEW active_games AS
SELECT
    g.id,
    g.room_id,
    pr.name as room_name,
    g.game_type,
    g.status,
    g.current_pot,
    g.current_round,
    g.current_players,
    g.max_players,
    g.small_blind_amount,
    g.big_blind_amount,
    g.started_at,
    g.created_at
FROM games g
JOIN poker_rooms pr ON g.room_id = pr.id
WHERE g.status IN ('waiting', 'in_progress');

-- Recent Signals View
CREATE VIEW recent_signals AS
SELECT
    ps.id,
    ps.game_id,
    ps.player_id,
    p.display_name as player_name,
    ps.room_id,
    pr.name as room_name,
    ps.signal_type,
    ps.amount,
    ps.round_stage,
    ps.pot_size_after,
    ps.player_chips_after,
    ps.timestamp
FROM poker_signals ps
JOIN players p ON ps.player_id = p.id
JOIN poker_rooms pr ON ps.room_id = pr.id
WHERE ps.timestamp >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
ORDER BY ps.timestamp DESC;

-- Player Stats View
CREATE VIEW player_stats AS
SELECT
    p.id,
    p.username,
    p.display_name,
    COUNT(DISTINCT ps.game_id) as games_played,
    COUNT(ps.id) as total_signals,
    SUM(CASE WHEN ps.signal_type = 'fold' THEN 1 ELSE 0 END) as fold_count,
    SUM(CASE WHEN ps.signal_type = 'call' THEN 1 ELSE 0 END) as call_count,
    SUM(CASE WHEN ps.signal_type = 'raise' THEN 1 ELSE 0 END) as raise_count,
    SUM(CASE WHEN ps.signal_type = 'all_in' THEN 1 ELSE 0 END) as all_in_count,
    COALESCE(SUM(ps.amount), 0) as total_wagered,
    COALESCE(AVG(ps.amount), 0) as avg_bet_size
FROM players p
LEFT JOIN poker_signals ps ON p.id = ps.player_id
GROUP BY p.id, p.username, p.display_name;

-- ==========================================
-- PERFORMANCE INDEXES
-- ==========================================

-- Composite indexes for common queries
CREATE INDEX idx_signals_game_player_timestamp ON poker_signals(game_id, player_id, timestamp);
CREATE INDEX idx_signals_room_type_timestamp ON poker_signals(room_id, signal_type, timestamp);
CREATE INDEX idx_game_players_game_status ON game_players(game_id, status);
CREATE INDEX idx_games_room_status_started ON games(room_id, status, started_at);

-- ==========================================
-- TRIGGERS
-- ==========================================

-- Update player total games when game completes
DELIMITER //
CREATE TRIGGER update_player_games_count
    AFTER UPDATE ON games
    FOR EACH ROW
BEGIN
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        UPDATE players p
        SET total_games_played = (
            SELECT COUNT(DISTINCT gp.game_id)
            FROM game_players gp
            JOIN games g ON gp.game_id = g.id
            WHERE gp.player_id = p.id AND g.status = 'completed'
        )
        WHERE p.id IN (
            SELECT DISTINCT player_id FROM game_players WHERE game_id = NEW.id
        );
    END IF;
END//
DELIMITER ;

-- Update current players count in games
DELIMITER //
CREATE TRIGGER update_game_players_count
    AFTER INSERT ON game_players
    FOR EACH ROW
BEGIN
    UPDATE games
    SET current_players = (
        SELECT COUNT(*) FROM game_players
        WHERE game_id = NEW.game_id AND status = 'active'
    )
    WHERE id = NEW.game_id;
END//
DELIMITER ;

DELIMITER //
CREATE TRIGGER update_game_players_count_delete
    AFTER DELETE ON game_players
    FOR EACH ROW
BEGIN
    UPDATE games
    SET current_players = (
        SELECT COUNT(*) FROM game_players
        WHERE game_id = OLD.game_id AND status = 'active'
    )
    WHERE id = OLD.game_id;
END//
DELIMITER ;

-- ==========================================
-- STORED PROCEDURES
-- ==========================================

-- Get room statistics
DELIMITER //
CREATE PROCEDURE GetRoomStatistics(IN room_id_param VARCHAR(36))
BEGIN
    SELECT
        pr.name as room_name,
        COUNT(DISTINCT g.id) as total_games,
        COUNT(DISTINCT ps.player_id) as unique_players,
        COUNT(ps.id) as total_signals,
        COALESCE(SUM(ps.amount), 0) as total_volume,
        COALESCE(AVG(ps.amount), 0) as avg_bet_size
    FROM poker_rooms pr
    LEFT JOIN games g ON pr.id = g.room_id
    LEFT JOIN poker_signals ps ON pr.id = ps.room_id
    WHERE pr.id = room_id_param
    GROUP BY pr.id, pr.name;
END//
DELIMITER ;

-- Get player performance in room
DELIMITER //
CREATE PROCEDURE GetPlayerRoomPerformance(
    IN player_id_param VARCHAR(36),
    IN room_id_param VARCHAR(36)
)
BEGIN
    SELECT
        p.display_name,
        COUNT(DISTINCT ps.game_id) as games_played,
        COUNT(ps.id) as total_signals,
        SUM(CASE WHEN ps.signal_type = 'fold' THEN 1 ELSE 0 END) as folds,
        SUM(CASE WHEN ps.signal_type = 'call' THEN 1 ELSE 0 END) as calls,
        SUM(CASE WHEN ps.signal_type = 'raise' THEN 1 ELSE 0 END) as raises,
        COALESCE(SUM(ps.amount), 0) as total_wagered
    FROM players p
    LEFT JOIN poker_signals ps ON p.id = ps.player_id AND ps.room_id = room_id_param
    WHERE p.id = player_id_param
    GROUP BY p.id, p.display_name;
END//
DELIMITER ;