-- Initialize poker signals database
CREATE DATABASE IF NOT EXISTS poker_signals;
USE poker_signals;

-- Source the complete schema
-- Note: The full schema will be applied via migration scripts
-- This file provides basic initialization for Docker startup

-- Basic tables for initial startup
CREATE TABLE IF NOT EXISTS poker_rooms (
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

-- Players table
CREATE TABLE IF NOT EXISTS players (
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

-- Basic sample data for initial startup
INSERT INTO poker_rooms (id, name, description, max_players, min_buy_in, max_buy_in, small_blind, big_blind, status) VALUES
('room-001', 'Main Table', 'Primary poker room for regular players', 10, 20.00, 1000.00, 0.50, 1.00, 'active'),
('room-002', 'VIP Room', 'High-stakes poker room for VIP players', 8, 100.00, 10000.00, 5.00, 10.00, 'active')
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    description = VALUES(description),
    max_players = VALUES(max_players),
    min_buy_in = VALUES(min_buy_in),
    max_buy_in = VALUES(max_buy_in),
    small_blind = VALUES(small_blind),
    big_blind = VALUES(big_blind),
    status = VALUES(status);

-- Basic sample players
INSERT INTO players (id, username, display_name, email, total_games_played, total_winnings, status) VALUES
('player-001', 'pokerpro', 'Poker Pro', 'pokerpro@example.com', 0, 0.00, 'active'),
('player-002', 'bluffmaster', 'Bluff Master', 'bluffmaster@example.com', 0, 0.00, 'active')
ON DUPLICATE KEY UPDATE
    username = VALUES(username),
    display_name = VALUES(display_name),
    email = VALUES(email);