-- ==========================================
-- Migration 001: Create Initial Tables
-- ==========================================

-- Create poker_rooms table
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

-- Create players table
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