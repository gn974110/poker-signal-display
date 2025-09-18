-- Initialize poker signals database
USE poker_signals;

-- Create poker_rooms table
CREATE TABLE IF NOT EXISTS poker_rooms (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create poker_signals table
CREATE TABLE IF NOT EXISTS poker_signals (
    id VARCHAR(36) PRIMARY KEY,
    room_id VARCHAR(36) NOT NULL,
    signal_type ENUM('fold', 'call', 'raise', 'all_in', 'check') NOT NULL,
    player_name VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) DEFAULT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES poker_rooms(id) ON DELETE CASCADE,
    INDEX idx_room_timestamp (room_id, timestamp),
    INDEX idx_signal_type (signal_type)
);

-- Insert sample data
INSERT INTO poker_rooms (id, name) VALUES
('room-001', 'Main Table'),
('room-002', 'VIP Room')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Insert sample signals
INSERT INTO poker_signals (id, room_id, signal_type, player_name, amount) VALUES
('signal-001', 'room-001', 'raise', 'Player1', 100.00),
('signal-002', 'room-001', 'call', 'Player2', 100.00),
('signal-003', 'room-001', 'fold', 'Player3', NULL)
ON DUPLICATE KEY UPDATE signal_type = VALUES(signal_type);