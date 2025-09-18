-- ==========================================
-- Seed Data: Signal Analytics
-- ==========================================

-- Insert sample analytics data for today
INSERT INTO signal_analytics (id, room_id, game_id, player_id, date_period, total_signals, fold_count, call_count, raise_count, all_in_count, check_count, bet_count, total_amount_wagered, avg_bet_size, win_rate) VALUES
-- Main Table Analytics
('analytics-001', 'room-001', 'game-001', 'player-001', '2024-09-19', 4, 0, 2, 2, 0, 0, 0, 50.00, 12.50, 65.50),
('analytics-002', 'room-001', 'game-001', 'player-002', '2024-09-19', 3, 1, 1, 0, 0, 0, 0, 5.00, 5.00, 15.25),
('analytics-003', 'room-001', 'game-001', 'player-003', '2024-09-19', 3, 0, 3, 0, 0, 0, 0, 50.00, 16.67, 45.75),
('analytics-004', 'room-001', 'game-001', 'player-004', '2024-09-19', 1, 1, 0, 0, 0, 0, 0, 0.00, 0.00, 0.00),
('analytics-005', 'room-001', 'game-001', 'player-006', '2024-09-19', 4, 1, 1, 0, 0, 1, 0, 5.00, 2.50, 25.00),
('analytics-006', 'room-001', 'game-001', 'player-007', '2024-09-19', 5, 0, 2, 0, 0, 0, 2, 49.00, 12.25, 55.25),

-- VIP Room Analytics
('analytics-007', 'room-002', 'game-002', 'player-001', '2024-09-19', 3, 1, 1, 1, 0, 0, 0, 150.00, 75.00, 35.50),
('analytics-008', 'room-002', 'game-002', 'player-003', '2024-09-19', 4, 1, 2, 1, 0, 0, 0, 650.00, 216.67, 25.25),
('analytics-009', 'room-002', 'game-002', 'player-005', '2024-09-19', 3, 0, 1, 0, 0, 0, 1, 850.00, 425.00, 80.75),
('analytics-010', 'room-002', 'game-002', 'player-007', '2024-09-19', 2, 0, 0, 1, 1, 0, 0, 1000.00, 500.00, 45.00),
('analytics-011', 'room-002', 'game-002', 'player-009', '2024-09-19', 2, 1, 0, 0, 0, 0, 0, 5.00, 5.00, 15.75),

-- Tournament Room Analytics
('analytics-012', 'room-004', 'game-005', 'player-002', '2024-09-19', 2, 0, 1, 0, 0, 0, 0, 8.00, 8.00, 55.25),
('analytics-013', 'room-004', 'game-005', 'player-006', '2024-09-19', 2, 1, 0, 0, 0, 0, 0, 1.00, 1.00, 25.00),
('analytics-014', 'room-004', 'game-005', 'player-008', '2024-09-19', 2, 0, 1, 0, 0, 0, 0, 8.00, 8.00, 45.50),
('analytics-015', 'room-004', 'game-005', 'player-009', '2024-09-19', 1, 0, 0, 1, 0, 0, 0, 8.00, 8.00, 70.25),

-- Historical analytics data (yesterday)
('analytics-016', 'room-001', 'game-004', 'player-001', '2024-09-18', 8, 2, 3, 2, 1, 0, 1, 125.50, 20.92, 75.50),
('analytics-017', 'room-001', 'game-004', 'player-003', '2024-09-18', 6, 1, 2, 2, 0, 1, 0, 85.25, 21.31, 65.25),
('analytics-018', 'room-002', 'game-002', 'player-005', '2024-09-18', 12, 3, 4, 3, 2, 0, 2, 2250.00, 225.00, 85.75),
('analytics-019', 'room-003', 'game-003', 'player-004', '2024-09-18', 4, 2, 2, 0, 0, 0, 0, 15.00, 7.50, 25.00),
('analytics-020', 'room-003', 'game-003', 'player-010', '2024-09-18', 3, 1, 1, 1, 0, 0, 0, 12.50, 6.25, 35.50)
ON DUPLICATE KEY UPDATE
    total_signals = VALUES(total_signals),
    fold_count = VALUES(fold_count),
    call_count = VALUES(call_count),
    raise_count = VALUES(raise_count),
    all_in_count = VALUES(all_in_count),
    check_count = VALUES(check_count),
    bet_count = VALUES(bet_count),
    total_amount_wagered = VALUES(total_amount_wagered),
    avg_bet_size = VALUES(avg_bet_size),
    win_rate = VALUES(win_rate);