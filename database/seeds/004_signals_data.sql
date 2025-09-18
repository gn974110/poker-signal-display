-- ==========================================
-- Seed Data: Poker Signals
-- ==========================================

-- Insert sample poker signals for Game 1 (Main Table)
INSERT INTO poker_signals (id, game_id, player_id, room_id, signal_type, amount, round_stage, hand_number, sequence_number, pot_size_before, pot_size_after, player_chips_before, player_chips_after, is_forced_action, timestamp) VALUES
-- Hand 1 - Pre-flop
('signal-001', 'game-001', 'player-006', 'room-001', 'small_blind', 0.50, 'pre_flop', 1, 1, 0.00, 0.50, 100.00, 99.50, TRUE, '2024-09-19 10:30:30'),
('signal-002', 'game-001', 'player-007', 'room-001', 'big_blind', 1.00, 'pre_flop', 1, 2, 0.50, 1.50, 100.00, 99.00, TRUE, '2024-09-19 10:30:32'),
('signal-003', 'game-001', 'player-001', 'room-001', 'raise', 5.00, 'pre_flop', 1, 3, 1.50, 6.50, 100.00, 95.00, FALSE, '2024-09-19 10:30:35'),
('signal-004', 'game-001', 'player-002', 'room-001', 'call', 5.00, 'pre_flop', 1, 4, 6.50, 11.50, 100.00, 95.00, FALSE, '2024-09-19 10:30:38'),
('signal-005', 'game-001', 'player-003', 'room-001', 'call', 5.00, 'pre_flop', 1, 5, 11.50, 16.50, 100.00, 95.00, FALSE, '2024-09-19 10:30:41'),
('signal-006', 'game-001', 'player-004', 'room-001', 'fold', NULL, 'pre_flop', 1, 6, 16.50, 16.50, 50.00, 50.00, FALSE, '2024-09-19 10:30:44'),
('signal-007', 'game-001', 'player-006', 'room-001', 'call', 4.50, 'pre_flop', 1, 7, 16.50, 21.00, 99.50, 95.00, FALSE, '2024-09-19 10:30:47'),
('signal-008', 'game-001', 'player-007', 'room-001', 'call', 4.00, 'pre_flop', 1, 8, 21.00, 25.00, 99.00, 95.00, FALSE, '2024-09-19 10:30:50'),

-- Hand 1 - Flop
('signal-009', 'game-001', 'player-006', 'room-001', 'check', NULL, 'flop', 1, 9, 25.00, 25.00, 95.00, 95.00, FALSE, '2024-09-19 10:31:00'),
('signal-010', 'game-001', 'player-007', 'room-001', 'bet', 10.00, 'flop', 1, 10, 25.00, 35.00, 95.00, 85.00, FALSE, '2024-09-19 10:31:05'),
('signal-011', 'game-001', 'player-001', 'room-001', 'raise', 25.00, 'flop', 1, 11, 35.00, 60.00, 95.00, 70.00, FALSE, '2024-09-19 10:31:10'),
('signal-012', 'game-001', 'player-002', 'room-001', 'fold', NULL, 'flop', 1, 12, 60.00, 60.00, 95.00, 95.00, FALSE, '2024-09-19 10:31:15'),
('signal-013', 'game-001', 'player-003', 'room-001', 'call', 25.00, 'flop', 1, 13, 60.00, 85.00, 95.00, 70.00, FALSE, '2024-09-19 10:31:20'),
('signal-014', 'game-001', 'player-006', 'room-001', 'fold', NULL, 'flop', 1, 14, 85.00, 85.00, 95.00, 95.00, FALSE, '2024-09-19 10:31:25'),
('signal-015', 'game-001', 'player-007', 'room-001', 'call', 15.00, 'flop', 1, 15, 85.00, 100.00, 85.00, 70.00, FALSE, '2024-09-19 10:31:30'),

-- Hand 1 - Turn
('signal-016', 'game-001', 'player-007', 'room-001', 'bet', 20.00, 'turn', 1, 16, 100.00, 120.00, 70.00, 50.00, FALSE, '2024-09-19 10:32:00'),
('signal-017', 'game-001', 'player-001', 'room-001', 'call', 20.00, 'turn', 1, 17, 120.00, 140.00, 70.00, 50.00, FALSE, '2024-09-19 10:32:05'),
('signal-018', 'game-001', 'player-003', 'room-001', 'call', 20.00, 'turn', 1, 18, 140.00, 160.00, 70.00, 50.00, FALSE, '2024-09-19 10:32:10');

-- Insert signals for Game 2 (VIP Room) - High stakes
INSERT INTO poker_signals (id, game_id, player_id, room_id, signal_type, amount, round_stage, hand_number, sequence_number, pot_size_before, pot_size_after, player_chips_before, player_chips_after, is_forced_action, timestamp) VALUES
-- VIP Game signals
('signal-019', 'game-002', 'player-009', 'room-002', 'small_blind', 5.00, 'pre_flop', 1, 1, 0.00, 5.00, 1000.00, 995.00, TRUE, '2024-09-19 09:15:30'),
('signal-020', 'game-002', 'player-005', 'room-002', 'big_blind', 10.00, 'pre_flop', 1, 2, 5.00, 15.00, 1000.00, 990.00, TRUE, '2024-09-19 09:15:32'),
('signal-021', 'game-002', 'player-001', 'room-002', 'raise', 50.00, 'pre_flop', 1, 3, 15.00, 65.00, 1000.00, 950.00, FALSE, '2024-09-19 09:15:40'),
('signal-022', 'game-002', 'player-003', 'room-002', 'call', 50.00, 'pre_flop', 1, 4, 65.00, 115.00, 1000.00, 950.00, FALSE, '2024-09-19 09:15:45'),
('signal-023', 'game-002', 'player-007', 'room-002', 'raise', 150.00, 'pre_flop', 1, 5, 115.00, 265.00, 1000.00, 850.00, FALSE, '2024-09-19 09:15:50'),
('signal-024', 'game-002', 'player-009', 'room-002', 'fold', NULL, 'pre_flop', 1, 6, 265.00, 265.00, 995.00, 995.00, FALSE, '2024-09-19 09:15:55'),
('signal-025', 'game-002', 'player-005', 'room-002', 'call', 140.00, 'pre_flop', 1, 7, 265.00, 405.00, 990.00, 850.00, FALSE, '2024-09-19 09:16:00'),
('signal-026', 'game-002', 'player-001', 'room-002', 'call', 100.00, 'pre_flop', 1, 8, 405.00, 505.00, 950.00, 850.00, FALSE, '2024-09-19 09:16:05'),
('signal-027', 'game-002', 'player-003', 'room-002', 'call', 100.00, 'pre_flop', 1, 9, 505.00, 605.00, 950.00, 850.00, FALSE, '2024-09-19 09:16:10'),

-- VIP Game - Flop
('signal-028', 'game-002', 'player-005', 'room-002', 'bet', 200.00, 'flop', 1, 10, 605.00, 805.00, 850.00, 650.00, FALSE, '2024-09-19 09:16:30'),
('signal-029', 'game-002', 'player-001', 'room-002', 'fold', NULL, 'flop', 1, 11, 805.00, 805.00, 850.00, 850.00, FALSE, '2024-09-19 09:16:35'),
('signal-030', 'game-002', 'player-003', 'room-002', 'raise', 500.00, 'flop', 1, 12, 805.00, 1305.00, 850.00, 350.00, FALSE, '2024-09-19 09:16:40'),
('signal-031', 'game-002', 'player-007', 'room-002', 'all_in', 850.00, 'flop', 1, 13, 1305.00, 2155.00, 850.00, 0.00, FALSE, '2024-09-19 09:16:45'),
('signal-032', 'game-002', 'player-005', 'room-002', 'call', 650.00, 'flop', 1, 14, 2155.00, 2805.00, 650.00, 0.00, FALSE, '2024-09-19 09:16:50'),
('signal-033', 'game-002', 'player-003', 'room-002', 'fold', NULL, 'flop', 1, 15, 2805.00, 2805.00, 350.00, 350.00, FALSE, '2024-09-19 09:16:55');

-- Insert signals for Game 5 (Tournament Room)
INSERT INTO poker_signals (id, game_id, player_id, room_id, signal_type, amount, round_stage, hand_number, sequence_number, pot_size_before, pot_size_after, player_chips_before, player_chips_after, is_forced_action, timestamp) VALUES
-- Tournament signals
('signal-034', 'game-005', 'player-006', 'room-004', 'small_blind', 1.00, 'pre_flop', 1, 1, 0.00, 1.00, 100.00, 99.00, TRUE, '2024-09-19 11:00:30'),
('signal-035', 'game-005', 'player-008', 'room-004', 'big_blind', 2.00, 'pre_flop', 1, 2, 1.00, 3.00, 100.00, 98.00, TRUE, '2024-09-19 11:00:32'),
('signal-036', 'game-005', 'player-009', 'room-004', 'raise', 8.00, 'pre_flop', 1, 3, 3.00, 11.00, 100.00, 92.00, FALSE, '2024-09-19 11:00:40'),
('signal-037', 'game-005', 'player-002', 'room-004', 'call', 8.00, 'pre_flop', 1, 4, 11.00, 19.00, 100.00, 92.00, FALSE, '2024-09-19 11:00:45'),
('signal-038', 'game-005', 'player-006', 'room-004', 'fold', NULL, 'pre_flop', 1, 5, 19.00, 19.00, 99.00, 99.00, FALSE, '2024-09-19 11:00:50'),
('signal-039', 'game-005', 'player-008', 'room-004', 'call', 6.00, 'pre_flop', 1, 6, 19.00, 25.00, 98.00, 92.00, FALSE, '2024-09-19 11:00:55')
ON DUPLICATE KEY UPDATE
    game_id = VALUES(game_id),
    player_id = VALUES(player_id),
    room_id = VALUES(room_id),
    signal_type = VALUES(signal_type),
    amount = VALUES(amount),
    round_stage = VALUES(round_stage),
    hand_number = VALUES(hand_number),
    sequence_number = VALUES(sequence_number),
    pot_size_before = VALUES(pot_size_before),
    pot_size_after = VALUES(pot_size_after),
    player_chips_before = VALUES(player_chips_before),
    player_chips_after = VALUES(player_chips_after),
    is_forced_action = VALUES(is_forced_action),
    timestamp = VALUES(timestamp);