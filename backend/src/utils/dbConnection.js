/**
 * Database Connection Pool Management
 * Handles MySQL connection pooling, error recovery, and query execution
 */

const mysql = require('mysql2/promise');
const { databaseConfig } = require('../config/database');
const logger = require('./logger');

class DatabaseConnection {
  constructor() {
    this.pool = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 2000;
  }

  /**
   * Initialize database connection pool
   */
  async initialize() {
    try {
      this.pool = mysql.createPool({
        host: databaseConfig.host,
        port: databaseConfig.port,
        user: databaseConfig.user,
        password: databaseConfig.password,
        database: databaseConfig.database,
        charset: databaseConfig.charset,
        connectionLimit: databaseConfig.connectionLimit,
        supportBigNumbers: databaseConfig.supportBigNumbers,
        bigNumberStrings: databaseConfig.bigNumberStrings,
        dateStrings: databaseConfig.dateStrings,
        timezone: databaseConfig.timezone,
        ssl: databaseConfig.ssl
      });

      // Test initial connection
      await this.testConnection();
      this.isConnected = true;
      this.reconnectAttempts = 0;

      logger.info('Database connection pool initialized successfully', {
        host: databaseConfig.host,
        database: databaseConfig.database,
        connectionLimit: databaseConfig.connectionLimit
      });

      // Set up pool event handlers
      this.setupPoolEventHandlers();

      return true;
    } catch (error) {
      logger.error('Failed to initialize database connection pool', {
        error: error.message,
        stack: error.stack
      });
      throw error;
    }
  }

  /**
   * Set up pool event handlers for monitoring and error handling
   */
  setupPoolEventHandlers() {
    this.pool.on('connection', (connection) => {
      logger.debug('New database connection established', {
        connectionId: connection.threadId
      });
    });

    this.pool.on('acquire', (connection) => {
      logger.debug('Connection acquired from pool', {
        connectionId: connection.threadId
      });
    });

    this.pool.on('release', (connection) => {
      logger.debug('Connection returned to pool', {
        connectionId: connection.threadId
      });
    });

    this.pool.on('error', (error) => {
      logger.error('Database pool error', {
        error: error.message,
        code: error.code
      });
      this.handlePoolError(error);
    });
  }

  /**
   * Handle pool errors and attempt reconnection
   */
  async handlePoolError(error) {
    this.isConnected = false;

    if (error.code === 'PROTOCOL_CONNECTION_LOST' ||
        error.code === 'ECONNRESET' ||
        error.code === 'ER_SERVER_SHUTDOWN') {

      logger.warn('Connection lost, attempting to reconnect...', {
        attempt: this.reconnectAttempts + 1,
        maxAttempts: this.maxReconnectAttempts
      });

      await this.attemptReconnection();
    }
  }

  /**
   * Attempt to reconnect to database
   */
  async attemptReconnection() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached, giving up');
      return false;
    }

    this.reconnectAttempts++;

    try {
      await new Promise(resolve => setTimeout(resolve, this.reconnectDelay));
      await this.testConnection();
      this.isConnected = true;
      this.reconnectAttempts = 0;

      logger.info('Database reconnection successful');
      return true;
    } catch (error) {
      logger.error('Reconnection attempt failed', {
        attempt: this.reconnectAttempts,
        error: error.message
      });

      // Exponential backoff
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30000);
      return this.attemptReconnection();
    }
  }

  /**
   * Test database connection
   */
  async testConnection() {
    if (!this.pool) {
      throw new Error('Database pool not initialized');
    }

    const connection = await this.pool.getConnection();
    try {
      await connection.ping();
      logger.debug('Database connection test successful');
    } finally {
      connection.release();
    }
  }

  /**
   * Execute a query with error handling and logging
   */
  async query(sql, params = []) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    const startTime = Date.now();

    try {
      logger.debug('Executing database query', {
        sql: sql.substring(0, 100) + (sql.length > 100 ? '...' : ''),
        paramsCount: params.length
      });

      const [rows, fields] = await this.pool.execute(sql, params);
      const duration = Date.now() - startTime;

      logger.debug('Query executed successfully', {
        duration,
        rowCount: Array.isArray(rows) ? rows.length : 'N/A'
      });

      return { rows, fields, duration };
    } catch (error) {
      const duration = Date.now() - startTime;

      logger.error('Database query failed', {
        sql: sql.substring(0, 100) + (sql.length > 100 ? '...' : ''),
        error: error.message,
        code: error.code,
        duration
      });

      // Handle specific MySQL errors
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error('Duplicate entry detected');
      } else if (error.code === 'ER_NO_SUCH_TABLE') {
        throw new Error('Table does not exist');
      } else if (error.code === 'ER_BAD_FIELD_ERROR') {
        throw new Error('Invalid column name');
      }

      throw error;
    }
  }

  /**
   * Execute a transaction
   */
  async transaction(callback) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    const connection = await this.pool.getConnection();

    try {
      await connection.beginTransaction();
      logger.debug('Transaction started');

      const result = await callback(connection);

      await connection.commit();
      logger.debug('Transaction committed successfully');

      return result;
    } catch (error) {
      await connection.rollback();
      logger.error('Transaction rolled back', {
        error: error.message
      });
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Get connection pool statistics
   */
  getPoolStats() {
    if (!this.pool) {
      return null;
    }

    return {
      totalConnections: this.pool.pool._allConnections.length,
      freeConnections: this.pool.pool._freeConnections.length,
      usedConnections: this.pool.pool._usedConnections.length,
      acquiringConnections: this.pool.pool._acquiringConnections.length,
      connectionLimit: databaseConfig.connectionLimit,
      isConnected: this.isConnected
    };
  }

  /**
   * Close database connection pool
   */
  async close() {
    if (this.pool) {
      try {
        await this.pool.end();
        this.isConnected = false;
        logger.info('Database connection pool closed successfully');
      } catch (error) {
        logger.error('Error closing database connection pool', {
          error: error.message
        });
        throw error;
      }
    }
  }

  /**
   * Health check for monitoring
   */
  async healthCheck() {
    try {
      await this.testConnection();
      const stats = this.getPoolStats();

      return {
        status: 'healthy',
        isConnected: this.isConnected,
        poolStats: stats,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        isConnected: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Create singleton instance
const dbConnection = new DatabaseConnection();

module.exports = dbConnection;