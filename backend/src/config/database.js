<<<<<<< HEAD
// 資料庫配置模組
// 此檔案為 Task #3 預留，將實作 MySQL 連接配置

const mysql = require('mysql2');

// 資料庫連接配置 (將在 Task #3 中完整實作)
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'poker_signals',
    charset: 'utf8mb4',
    timezone: '+08:00',
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: true
};

// 連接池配置
const poolConfig = {
    ...dbConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// 創建連接池 (預留，Task #3 中啟用)
let pool = null;

// 初始化資料庫連接 (Task #3 中實作)
const initDatabase = async () => {
    try {
        // Task #3 中將實作實際的資料庫初始化邏輯
        console.log('📊 資料庫配置已載入，等待 Task #3 實作連接邏輯');
        return {
            success: true,
            message: '資料庫配置就緒，等待初始化'
        };
    } catch (error) {
        console.error('❌ 資料庫初始化失敗:', error);
        return {
            success: false,
            error: error.message
        };
    }
};

// 測試資料庫連接 (Task #3 中實作)
const testConnection = async () => {
    // Task #3 中將實作實際的連接測試
    return {
        connected: false,
        message: '資料庫連接測試將在 Task #3 中實作',
        config: {
            host: dbConfig.host,
            port: dbConfig.port,
            database: dbConfig.database,
            user: dbConfig.user
        }
    };
};

// 獲取資料庫連接 (Task #3 中實作)
const getConnection = () => {
    if (!pool) {
        throw new Error('資料庫連接池尚未初始化，請等待 Task #3 實作');
    }
    return pool;
};

// 關閉資料庫連接 (Task #3 中實作)
const closeConnection = async () => {
    if (pool) {
        await pool.end();
        console.log('🔌 資料庫連接已關閉');
    }
};

module.exports = {
    dbConfig,
    poolConfig,
    initDatabase,
    testConnection,
    getConnection,
    closeConnection
=======
/**
 * Database Configuration for MySQL Scanner Database
 * Supports UTF8MB4 encoding for Chinese characters and connection pooling
 */

require('dotenv').config();

const databaseConfig = {
  // Connection settings
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'scanner_stg',

  // UTF8MB4 charset for Chinese character support
  charset: 'utf8mb4',
  collation: 'utf8mb4_unicode_ci',

  // Connection pool settings
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT) || 10,

  // Additional MySQL options
  supportBigNumbers: true,
  bigNumberStrings: true,
  dateStrings: true,
  timezone: '+08:00', // Asian timezone support

  // Security settings
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false
  } : false,

  // Query performance settings
  queryTimeout: 30000,
  maxConnections: 50,
  minConnections: 2,

  // Pool event configuration
  pool: {
    handleDisconnects: true,
    reconnect: true,
    reconnectTimeout: 2000,
    maxReconnects: 3
  }
};

/**
 * Table configurations for scanner database schema
 */
const tableConfig = {
  tables: {
    gameLog: 'scanner_game_log',
    gameResult: 'scanner_game_result',
    gameStateHistory: 'scanner_game_state_history',
    apiMonitor: 'scanner_api_monitor',
    cardShoe: 'scanner_card_shoe'
  },

  // Common column mappings
  columns: {
    roundId: 'round_id',
    shoeId: 'shoe_id',
    merchantCode: 'merchant_code',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
};

/**
 * Query optimization settings
 */
const queryConfig = {
  // Default pagination limits
  defaultPageSize: 20,
  maxPageSize: 100,

  // Query timeouts
  selectTimeout: 10000,
  insertTimeout: 5000,
  updateTimeout: 5000,
  deleteTimeout: 5000,

  // Index optimization hints
  useIndex: true,
  forceIndex: false
};

/**
 * Validation rules for database operations
 */
const validationRules = {
  roundId: {
    type: 'string',
    minLength: 1,
    maxLength: 50,
    pattern: /^[A-Za-z0-9_-]+$/
  },

  shoeId: {
    type: 'string',
    minLength: 1,
    maxLength: 50,
    pattern: /^[A-Za-z0-9_-]+$/
  },

  merchantCode: {
    type: 'string',
    minLength: 1,
    maxLength: 20,
    pattern: /^[A-Za-z0-9_-]+$/
  },

  pagination: {
    page: {
      type: 'number',
      min: 1,
      max: 10000
    },
    limit: {
      type: 'number',
      min: 1,
      max: 100
    }
  }
};

module.exports = {
  databaseConfig,
  tableConfig,
  queryConfig,
  validationRules
>>>>>>> epic/poker-signal-display
};