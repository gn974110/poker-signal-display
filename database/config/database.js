/**
 * Database Configuration
 * MySQL connection configuration for poker signals application
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

// Database configuration
const config = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'poker_user',
  password: process.env.DB_PASSWORD || 'poker_password',
  database: process.env.DB_NAME || 'poker_signals',
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10'),
  queueLimit: 0,
  acquireTimeout: parseInt(process.env.DB_ACQUIRE_TIMEOUT || '60000'),
  timeout: parseInt(process.env.DB_TIMEOUT || '60000'),
  reconnect: true,
  charset: 'utf8mb4',
  timezone: '+00:00'
};

// Create connection pool
const pool = mysql.createPool(config);

// Test database connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Database connected successfully');

    // Test basic query
    const [rows] = await connection.execute('SELECT 1 as test');
    console.log('✅ Database query test passed');

    connection.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
}

// Execute query with error handling
async function executeQuery(query, params = []) {
  try {
    const [rows] = await pool.execute(query, params);
    return { success: true, data: rows };
  } catch (error) {
    console.error('Database query error:', error.message);
    return { success: false, error: error.message };
  }
}

// Execute transaction
async function executeTransaction(queries) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const results = [];
    for (const { query, params } of queries) {
      const [rows] = await connection.execute(query, params || []);
      results.push(rows);
    }

    await connection.commit();
    return { success: true, data: results };
  } catch (error) {
    await connection.rollback();
    console.error('Transaction error:', error.message);
    return { success: false, error: error.message };
  } finally {
    connection.release();
  }
}

// Get database health status
async function getHealthStatus() {
  try {
    const connection = await pool.getConnection();
    const [processlist] = await connection.execute('SHOW PROCESSLIST');
    const [status] = await connection.execute("SHOW STATUS LIKE 'Threads_connected'");

    connection.release();

    return {
      status: 'healthy',
      connections: {
        active: processlist.length,
        max: config.connectionLimit
      },
      threadsConnected: status[0]?.Value || 0
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error.message
    };
  }
}

// Close all connections gracefully
async function closePool() {
  try {
    await pool.end();
    console.log('✅ Database connections closed gracefully');
  } catch (error) {
    console.error('❌ Error closing database connections:', error.message);
  }
}

module.exports = {
  pool,
  testConnection,
  executeQuery,
  executeTransaction,
  getHealthStatus,
  closePool
};