# Database Setup for Poker Signal Display

This directory contains the complete database schema, migrations, seeds, and configuration for the Poker Signal Display application.

## Directory Structure

```
database/
├── schema.sql              # Complete database schema
├── config/                 # Database configuration and utilities
│   ├── database.js        # Database connection configuration
│   ├── migration.js       # Migration manager
│   └── setup.js           # CLI setup tool
├── migrations/            # Database migration scripts
│   ├── 001_create_initial_tables.sql
│   ├── 002_create_games_tables.sql
│   ├── 003_create_signals_tables.sql
│   ├── 004_create_views_and_procedures.sql
│   └── 005_create_triggers.sql
└── seeds/                 # Sample data for development
    ├── 001_rooms_data.sql
    ├── 002_players_data.sql
    ├── 003_games_data.sql
    ├── 004_signals_data.sql
    └── 005_analytics_data.sql
```

## Database Schema Overview

### Core Tables

1. **poker_rooms** - Poker rooms/tables configuration
2. **players** - Player information and statistics
3. **games** - Individual poker game sessions
4. **game_players** - Junction table for players in games
5. **poker_signals** - Player actions/signals during games
6. **signal_analytics** - Pre-computed analytics for performance

### Views

- **active_games** - Currently active games with room information
- **recent_signals** - Recent player signals (last hour)
- **player_stats** - Player statistics aggregated

### Stored Procedures

- **GetRoomStatistics** - Get comprehensive room statistics
- **GetPlayerRoomPerformance** - Get player performance in specific room

### Triggers

- **update_player_games_count** - Auto-update player game counts
- **update_game_players_count** - Auto-update current players in games

## Configuration

The database uses MySQL 8.0 with the following configuration:

- **Host**: localhost (configurable via DB_HOST)
- **Port**: 3306 (configurable via DB_PORT)
- **Database**: poker_signals
- **User**: poker_user
- **Password**: poker_password

## Setup Instructions

### 1. Docker Setup (Recommended)

The database will be automatically initialized when using Docker Compose:

```bash
# Start all services including MySQL
docker-compose up -d

# Check MySQL health
docker-compose ps mysql
```

### 2. Manual Setup

If you prefer to set up the database manually:

```bash
# Navigate to database config directory
cd database/config

# Install dependencies
npm install mysql2

# Run full setup (reset + migrate + seed)
node setup.js setup

# Or run individual commands
node setup.js migrate  # Run migrations only
node setup.js seed     # Run seeds only
node setup.js reset    # Reset database
```

### 3. Environment Variables

Configure these environment variables in your `.env` file:

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=poker_signals
DB_USER=poker_user
DB_PASSWORD=poker_password
DB_CONNECTION_LIMIT=10
DB_ACQUIRE_TIMEOUT=60000
DB_TIMEOUT=60000
```

## Usage in Application

### Basic Connection

```javascript
const { pool, executeQuery } = require('./database/config/database');

// Simple query
const result = await executeQuery('SELECT * FROM poker_rooms WHERE status = ?', ['active']);

// With error handling
if (result.success) {
  console.log('Rooms:', result.data);
} else {
  console.error('Query failed:', result.error);
}
```

### Transaction Example

```javascript
const { executeTransaction } = require('./database/config/database');

const queries = [
  { query: 'INSERT INTO games (id, room_id, ...) VALUES (?, ?, ...)', params: [...] },
  { query: 'INSERT INTO game_players (id, game_id, ...) VALUES (?, ?, ...)', params: [...] }
];

const result = await executeTransaction(queries);
```

### Health Check

```javascript
const { getHealthStatus } = require('./database/config/database');

const health = await getHealthStatus();
console.log('Database health:', health);
```

## API Integration

The database is designed to support the following API endpoints:

- `GET /api/rooms` - List poker rooms
- `GET /api/games` - List games (active/all)
- `GET /api/players` - List players
- `GET /api/signals` - List recent signals
- `POST /api/signals` - Create new signal
- `GET /api/analytics` - Get analytics data

## Performance Considerations

### Indexes

The schema includes comprehensive indexes for:
- Room and game lookups
- Signal queries by room and timestamp
- Player statistics aggregation
- Analytics queries

### Connection Pooling

The configuration uses connection pooling with:
- Maximum 10 connections by default
- 60-second timeout
- Automatic reconnection

### Analytics Table

Pre-computed analytics reduce query load for statistics:
- Daily aggregations per player/room/game
- Common metrics pre-calculated
- Efficient for dashboard queries

## Maintenance

### Regular Tasks

1. **Backup Database**
   ```bash
   mysqldump -u poker_user -p poker_signals > backup_$(date +%Y%m%d).sql
   ```

2. **Update Analytics**
   ```sql
   -- Run daily to update analytics
   CALL UpdateAnalytics('2024-09-19');
   ```

3. **Clean Old Data**
   ```sql
   -- Remove old signals (optional, consider archiving)
   DELETE FROM poker_signals WHERE timestamp < DATE_SUB(NOW(), INTERVAL 30 DAY);
   ```

### Monitoring Queries

```sql
-- Check database size
SELECT table_name,
       ROUND(((data_length + index_length) / 1024 / 1024), 2) AS 'Size (MB)'
FROM information_schema.tables
WHERE table_schema = 'poker_signals';

-- Check active connections
SHOW PROCESSLIST;

-- Check slow queries (if enabled)
SELECT * FROM mysql.slow_log ORDER BY start_time DESC LIMIT 10;
```

## Troubleshooting

### Common Issues

1. **Connection Refused**
   - Check MySQL service is running
   - Verify connection parameters
   - Check firewall settings

2. **Permission Denied**
   - Verify user permissions
   - Check password is correct
   - Ensure user has access to database

3. **Table Not Found**
   - Run migrations: `node setup.js migrate`
   - Check database name is correct

4. **Foreign Key Errors**
   - Ensure parent records exist
   - Check foreign key constraints
   - Verify data integrity

### Logging

Enable MySQL query logging for debugging:

```sql
-- Enable general log
SET GLOBAL general_log = 'ON';
SET GLOBAL general_log_file = '/var/log/mysql/general.log';

-- Enable slow query log
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 2;
```

## Security Considerations

1. **Database User Permissions**
   - Use dedicated user with minimal required permissions
   - Avoid using root user for application connections

2. **Connection Security**
   - Use SSL connections in production
   - Secure database credentials

3. **Data Validation**
   - All inputs should be validated before database queries
   - Use parameterized queries to prevent SQL injection

4. **Backup Security**
   - Encrypt database backups
   - Secure backup storage location