-- ==========================================
-- Migration 005: Create Triggers
-- ==========================================

DELIMITER //

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_player_games_count//
DROP TRIGGER IF EXISTS update_game_players_count//
DROP TRIGGER IF EXISTS update_game_players_count_delete//

-- Update player total games when game completes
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

-- Update current players count in games (INSERT)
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

-- Update current players count in games (DELETE)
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

-- Update current players count in games (UPDATE)
CREATE TRIGGER update_game_players_count_update
    AFTER UPDATE ON game_players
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