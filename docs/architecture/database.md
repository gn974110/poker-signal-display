# Database Schema

This document describes the database schema for the Poker Signal Display application.

## Overview

The application uses MySQL 8.0 as the primary database system. The schema is designed with simplicity and extensibility in mind, following database design best practices.

## Database Configuration

- **Engine:** MySQL 8.0
- **Character Set:** utf8mb4
- **Collation:** utf8mb4_unicode_ci
- **Storage Engine:** InnoDB
- **Connection Pool:** 10 connections

## Schema Diagram

```
┌─────────────────────────────────────────────┐
│                 signals                     │
├─────────────────────────────────────────────┤
│ id (PK)          │ INT AUTO_INCREMENT      │
│ name             │ VARCHAR(255) NOT NULL   │
│ description      │ TEXT                    │
│ status           │ ENUM('active','inactive')│
│ created_at       │ TIMESTAMP               │
│ updated_at       │ TIMESTAMP               │
└─────────────────────────────────────────────┘
```

## Tables

### signals

The main table storing poker signal information.

```sql
CREATE TABLE signals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    -- Indexes
    INDEX idx_status (status),
    INDEX idx_created_at (created_at),
    INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

#### Column Descriptions

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique identifier for each signal |
| `name` | VARCHAR(255) | NOT NULL | Display name of the signal |
| `description` | TEXT | NULL | Detailed description of the signal usage |
| `status` | ENUM | DEFAULT 'active' | Signal status (active/inactive) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Record creation timestamp |
| `updated_at` | TIMESTAMP | ON UPDATE CURRENT_TIMESTAMP | Last modification timestamp |

#### Indexes

- **Primary Key**: `id` - Unique identifier
- **idx_status**: `status` - For filtering by status
- **idx_created_at**: `created_at` - For chronological sorting
- **idx_name**: `name` - For name-based searches

#### Business Rules

1. **Name Uniqueness**: Signal names should be unique (enforced at application level)
2. **Status Values**: Only 'active' and 'inactive' are allowed
3. **Soft Delete**: Inactive status serves as soft delete
4. **Audit Trail**: created_at and updated_at provide change tracking

## Data Types and Constraints

### Character Set and Collation

- **Character Set**: `utf8mb4` - Full UTF-8 support including emoji
- **Collation**: `utf8mb4_unicode_ci` - Case-insensitive Unicode collation

### Storage Engine

- **InnoDB**: Chosen for ACID compliance, foreign key support, and crash recovery

## Sample Data

```sql
-- Sample signals for testing
INSERT INTO signals (name, description, status) VALUES
('Bluff Signal', 'Used to indicate a bluff situation during play', 'active'),
('Fold Signal', 'Indicates intention to fold the current hand', 'active'),
('Raise Signal', 'Shows confidence and intention to raise', 'active'),
('All-in Signal', 'Signals preparation for an all-in move', 'inactive');
```

## Database Migrations

### Initial Schema Creation

```sql
-- Create database
CREATE DATABASE IF NOT EXISTS poker_signals
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

-- Use the database
USE poker_signals;

-- Create signals table
CREATE TABLE signals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_status (status),
    INDEX idx_created_at (created_at),
    INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

## Performance Considerations

### Indexing Strategy

1. **Primary Key**: Clustered index on `id` for fast lookups
2. **Status Index**: Non-clustered index for filtering active/inactive signals
3. **Created Date Index**: For chronological ordering and date-range queries
4. **Name Index**: For search functionality

### Query Optimization

#### Common Queries and Their Optimization

**Get All Active Signals:**
```sql
SELECT * FROM signals WHERE status = 'active' ORDER BY created_at DESC;
-- Uses: idx_status, idx_created_at
```

**Search Signals by Name:**
```sql
SELECT * FROM signals WHERE name LIKE '%search_term%';
-- Uses: idx_name (for prefix searches)
```

**Get Signal by ID:**
```sql
SELECT * FROM signals WHERE id = ?;
-- Uses: PRIMARY KEY
```

### Connection Pooling

The application uses connection pooling to manage database connections efficiently:

```javascript
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});
```

## Security Considerations

### SQL Injection Prevention

All database queries use prepared statements:

```javascript
// Safe query with prepared statement
const [rows] = await pool.execute(
    'SELECT * FROM signals WHERE status = ?',
    [status]
);
```

### User Privileges

Database user has minimal required privileges:

```sql
-- Application user privileges
CREATE USER 'poker_user'@'%' IDENTIFIED BY 'secure_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON poker_signals.* TO 'poker_user'@'%';
FLUSH PRIVILEGES;
```

## Backup and Recovery

### Backup Strategy

1. **Daily Full Backups**: Complete database backup
2. **Binary Log**: For point-in-time recovery
3. **Data Export**: Regular exports for development/testing

### Backup Commands

```bash
# Full backup
mysqldump -u root -p poker_signals > backup_$(date +%Y%m%d).sql

# Binary log backup
mysqlbinlog mysql-bin.000001 > binlog_backup.sql
```

### Recovery Process

```bash
# Restore from backup
mysql -u root -p poker_signals < backup_20240919.sql

# Point-in-time recovery
mysql -u root -p poker_signals < backup_20240919.sql
mysql -u root -p poker_signals < binlog_backup.sql
```

## Future Schema Considerations

### Planned Enhancements

1. **User Management**:
   ```sql
   CREATE TABLE users (
       id INT AUTO_INCREMENT PRIMARY KEY,
       username VARCHAR(50) UNIQUE NOT NULL,
       email VARCHAR(255) UNIQUE NOT NULL,
       password_hash VARCHAR(255) NOT NULL,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );
   ```

2. **Signal Categories**:
   ```sql
   CREATE TABLE signal_categories (
       id INT AUTO_INCREMENT PRIMARY KEY,
       name VARCHAR(100) NOT NULL,
       description TEXT
   );

   ALTER TABLE signals ADD COLUMN category_id INT,
   ADD FOREIGN KEY (category_id) REFERENCES signal_categories(id);
   ```

3. **Signal History**:
   ```sql
   CREATE TABLE signal_history (
       id INT AUTO_INCREMENT PRIMARY KEY,
       signal_id INT NOT NULL,
       user_id INT NOT NULL,
       action ENUM('created', 'updated', 'activated', 'deactivated'),
       timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
       FOREIGN KEY (signal_id) REFERENCES signals(id),
       FOREIGN KEY (user_id) REFERENCES users(id)
   );
   ```

### Scalability Considerations

1. **Partitioning**: Consider date-based partitioning for large datasets
2. **Read Replicas**: For read-heavy workloads
3. **Archiving**: Move old signals to archive tables
4. **Caching**: Redis for frequently accessed data

## Database Monitoring

### Key Metrics to Monitor

1. **Connection Usage**: Active connections vs. pool size
2. **Query Performance**: Slow query log analysis
3. **Storage Growth**: Table and index size trends
4. **Lock Contention**: InnoDB lock monitoring

### Monitoring Queries

```sql
-- Show current connections
SHOW PROCESSLIST;

-- Check table sizes
SELECT
    table_name,
    ROUND(((data_length + index_length) / 1024 / 1024), 2) AS 'Size (MB)'
FROM information_schema.tables
WHERE table_schema = 'poker_signals';

-- Show slow queries
SELECT * FROM mysql.slow_log ORDER BY start_time DESC LIMIT 10;
```

---

**Last Updated:** September 2024