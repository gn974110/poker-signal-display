-- ==========================================
-- Migration 004: Create Views and Stored Procedures
-- ==========================================

-- Create active_games view
CREATE OR REPLACE VIEW active_games AS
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

-- Create recent_signals view
CREATE OR REPLACE VIEW recent_signals AS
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

-- Create player_stats view
CREATE OR REPLACE VIEW player_stats AS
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

-- Create performance indexes
CREATE INDEX IF NOT EXISTS idx_signals_game_player_timestamp ON poker_signals(game_id, player_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_signals_room_type_timestamp ON poker_signals(room_id, signal_type, timestamp);
CREATE INDEX IF NOT EXISTS idx_game_players_game_status ON game_players(game_id, status);
CREATE INDEX IF NOT EXISTS idx_games_room_status_started ON games(room_id, status, started_at);

-- Create stored procedures
DELIMITER //

-- Get room statistics
DROP PROCEDURE IF EXISTS GetRoomStatistics//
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

-- Get player performance in room
DROP PROCEDURE IF EXISTS GetPlayerRoomPerformance//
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