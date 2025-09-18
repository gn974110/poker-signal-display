-- ==========================================
-- Seed Data: Games and Game Players
-- ==========================================

-- Insert sample games
INSERT INTO games (id, room_id, game_type, status, current_pot, current_round, dealer_position, small_blind_position, big_blind_position, max_players, current_players, small_blind_amount, big_blind_amount, started_at) VALUES
('game-001', 'room-001', 'texas_holdem', 'in_progress', 150.00, 'flop', 2, 3, 4, 10, 6, 0.50, 1.00, '2024-09-19 10:30:00'),
('game-002', 'room-002', 'texas_holdem', 'in_progress', 2500.00, 'turn', 1, 2, 3, 8, 5, 5.00, 10.00, '2024-09-19 09:15:00'),
('game-003', 'room-003', 'texas_holdem', 'waiting', 0.00, 'pre_flop', 0, 1, 2, 12, 3, 0.25, 0.50, NULL),
('game-004', 'room-001', 'texas_holdem', 'completed', 0.00, 'showdown', 5, 6, 7, 10, 0, 0.50, 1.00, '2024-09-19 08:00:00'),
('game-005', 'room-004', 'texas_holdem', 'in_progress', 875.50, 'river', 0, 1, 2, 9, 4, 1.00, 2.00, '2024-09-19 11:00:00')
ON DUPLICATE KEY UPDATE
    room_id = VALUES(room_id),
    game_type = VALUES(game_type),
    status = VALUES(status),
    current_pot = VALUES(current_pot),
    current_round = VALUES(current_round),
    dealer_position = VALUES(dealer_position),
    small_blind_position = VALUES(small_blind_position),
    big_blind_position = VALUES(big_blind_position),
    max_players = VALUES(max_players),
    current_players = VALUES(current_players),
    small_blind_amount = VALUES(small_blind_amount),
    big_blind_amount = VALUES(big_blind_amount),
    started_at = VALUES(started_at);

-- Insert game players for active games
INSERT INTO game_players (id, game_id, player_id, seat_position, buy_in_amount, current_chips, status, joined_at) VALUES
-- Game 1 players
('gp-001', 'game-001', 'player-001', 0, 100.00, 125.50, 'active', '2024-09-19 10:30:00'),
('gp-002', 'game-001', 'player-002', 1, 100.00, 85.25, 'active', '2024-09-19 10:30:15'),
('gp-003', 'game-001', 'player-003', 2, 100.00, 140.75, 'active', '2024-09-19 10:30:30'),
('gp-004', 'game-001', 'player-004', 3, 50.00, 0.00, 'folded', '2024-09-19 10:30:45'),
('gp-005', 'game-001', 'player-006', 4, 100.00, 95.00, 'active', '2024-09-19 10:31:00'),
('gp-006', 'game-001', 'player-007', 5, 100.00, 110.25, 'active', '2024-09-19 10:31:15'),

-- Game 2 players (VIP Room)
('gp-007', 'game-002', 'player-005', 0, 1000.00, 2250.00, 'active', '2024-09-19 09:15:00'),
('gp-008', 'game-002', 'player-001', 1, 1000.00, 875.50, 'active', '2024-09-19 09:15:20'),
('gp-009', 'game-002', 'player-003', 2, 1000.00, 1150.25, 'active', '2024-09-19 09:15:40'),
('gp-010', 'game-002', 'player-009', 3, 1000.00, 950.75, 'active', '2024-09-19 09:16:00'),
('gp-011', 'game-002', 'player-007', 4, 1000.00, 0.00, 'all_in', '2024-09-19 09:16:20'),

-- Game 3 players (waiting)
('gp-012', 'game-003', 'player-004', 0, 25.00, 25.00, 'active', '2024-09-19 11:45:00'),
('gp-013', 'game-003', 'player-008', 1, 30.00, 30.00, 'active', '2024-09-19 11:45:30'),
('gp-014', 'game-003', 'player-010', 2, 20.00, 20.00, 'active', '2024-09-19 11:46:00'),

-- Game 5 players (tournament)
('gp-015', 'game-005', 'player-002', 0, 100.00, 145.75, 'active', '2024-09-19 11:00:00'),
('gp-016', 'game-005', 'player-006', 1, 100.00, 95.25, 'active', '2024-09-19 11:00:30'),
('gp-017', 'game-005', 'player-008', 2, 100.00, 125.50, 'active', '2024-09-19 11:01:00'),
('gp-018', 'game-005', 'player-009', 3, 100.00, 180.00, 'active', '2024-09-19 11:01:30')
ON DUPLICATE KEY UPDATE
    game_id = VALUES(game_id),
    player_id = VALUES(player_id),
    seat_position = VALUES(seat_position),
    buy_in_amount = VALUES(buy_in_amount),
    current_chips = VALUES(current_chips),
    status = VALUES(status),
    joined_at = VALUES(joined_at);