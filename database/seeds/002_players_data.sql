-- ==========================================
-- Seed Data: Players
-- ==========================================

-- Insert sample players
INSERT INTO players (id, username, display_name, email, avatar_url, total_games_played, total_winnings, status) VALUES
('player-001', 'pokerpro', 'Poker Pro', 'pokerpro@example.com', 'https://example.com/avatars/pokerpro.jpg', 15, 2500.50, 'active'),
('player-002', 'bluffmaster', 'Bluff Master', 'bluffmaster@example.com', 'https://example.com/avatars/bluffmaster.jpg', 8, -150.25, 'active'),
('player-003', 'cardshark', 'Card Shark', 'cardshark@example.com', 'https://example.com/avatars/cardshark.jpg', 22, 1750.00, 'active'),
('player-004', 'rookie_player', 'Rookie Player', 'rookie@example.com', 'https://example.com/avatars/rookie.jpg', 3, -75.00, 'active'),
('player-005', 'high_roller', 'High Roller', 'highroller@example.com', 'https://example.com/avatars/highroller.jpg', 45, 15000.75, 'active'),
('player-006', 'conservative_carl', 'Conservative Carl', 'carl@example.com', 'https://example.com/avatars/carl.jpg', 12, 450.25, 'active'),
('player-007', 'aggressive_alice', 'Aggressive Alice', 'alice@example.com', 'https://example.com/avatars/alice.jpg', 18, 890.50, 'active'),
('player-008', 'lucky_larry', 'Lucky Larry', 'larry@example.com', 'https://example.com/avatars/larry.jpg', 7, 325.00, 'active'),
('player-009', 'strategic_sam', 'Strategic Sam', 'sam@example.com', 'https://example.com/avatars/sam.jpg', 28, 3200.25, 'active'),
('player-010', 'newbie_nina', 'Newbie Nina', 'nina@example.com', 'https://example.com/avatars/nina.jpg', 1, -25.00, 'active')
ON DUPLICATE KEY UPDATE
    username = VALUES(username),
    display_name = VALUES(display_name),
    email = VALUES(email),
    avatar_url = VALUES(avatar_url),
    total_games_played = VALUES(total_games_played),
    total_winnings = VALUES(total_winnings),
    status = VALUES(status);