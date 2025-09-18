-- ==========================================
-- Seed Data: Poker Rooms
-- ==========================================

-- Insert sample poker rooms
INSERT INTO poker_rooms (id, name, description, max_players, min_buy_in, max_buy_in, small_blind, big_blind, status) VALUES
('room-001', 'Main Table', 'Primary poker room for regular players', 10, 20.00, 1000.00, 0.50, 1.00, 'active'),
('room-002', 'VIP Room', 'High-stakes poker room for VIP players', 8, 100.00, 10000.00, 5.00, 10.00, 'active'),
('room-003', 'Beginner Lounge', 'Low-stakes room for beginners', 12, 5.00, 100.00, 0.25, 0.50, 'active'),
('room-004', 'Tournament Room', 'Room for tournament play', 9, 50.00, 500.00, 1.00, 2.00, 'active'),
('room-005', 'Private Room', 'Private room for invited players only', 6, 200.00, 5000.00, 10.00, 20.00, 'inactive')
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    description = VALUES(description),
    max_players = VALUES(max_players),
    min_buy_in = VALUES(min_buy_in),
    max_buy_in = VALUES(max_buy_in),
    small_blind = VALUES(small_blind),
    big_blind = VALUES(big_blind),
    status = VALUES(status);