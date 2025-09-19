const express = require('express');
const router = express.Router();
const MonitoringService = require('../services/MonitoringService');

/**
 * @route GET /health
 * @desc Basic health check endpoint
 * @access Public
 * @returns {Object} Basic health status
 */
router.get('/', async (req, res) => {
  try {
    const startTime = Date.now();

    // Basic system checks
    const healthData = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.APP_VERSION || '1.0.0',
      node: process.version,
      memory: process.memoryUsage(),
      checks: {
        basic: 'passed'
      }
    };

    // Check response time
    const responseTime = Date.now() - startTime;
    healthData.responseTime = `${responseTime}ms`;

    // Determine overall status
    if (responseTime > 1000) {
      healthData.status = 'degraded';
    }

    const statusCode = healthData.status === 'healthy' ? 200 : 207;

    res.status(statusCode).json({
      success: true,
      data: healthData
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'unhealthy',
      error: 'Health check failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /health/detailed
 * @desc Detailed health check with component status
 * @access Public
 * @returns {Object} Comprehensive health information
 */
router.get('/detailed', async (req, res) => {
  try {
    const startTime = Date.now();
    const monitoringService = new MonitoringService();

    // Get comprehensive health from monitoring service
    const systemHealth = await monitoringService.getSystemHealth({ includeDetails: true });

    // Add additional system information
    const healthData = {
      ...systemHealth,
      system: {
        uptime: process.uptime(),
        version: process.env.APP_VERSION || '1.0.0',
        node: process.version,
        platform: process.platform,
        arch: process.arch,
        memory: process.memoryUsage(),
        cpu: process.cpuUsage(),
        pid: process.pid
      },
      environment: {
        nodeEnv: process.env.NODE_ENV || 'development',
        port: process.env.PORT || 3000,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      performance: {
        responseTime: `${Date.now() - startTime}ms`,
        eventLoopLag: getEventLoopLag()
      }
    };

    // Determine HTTP status based on health
    let statusCode = 200;
    if (systemHealth.status === 'degraded') {
      statusCode = 207; // Multi-Status
    } else if (systemHealth.status === 'unhealthy') {
      statusCode = 503; // Service Unavailable
    }

    res.status(statusCode).json({
      success: true,
      data: healthData
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'unhealthy',
      error: 'Detailed health check failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /health/ready
 * @desc Readiness probe for deployment systems
 * @access Public
 * @returns {Object} Readiness status
 */
router.get('/ready', async (req, res) => {
  try {
    const checks = {
      services: true,
      database: true,
      dependencies: true
    };

    // Check if services are initialized
    try {
      const monitoringService = new MonitoringService();
      await monitoringService.getSystemHealth({ includeDetails: false });
    } catch (error) {
      checks.services = false;
    }

    // Check database connectivity (would be actual DB check in real implementation)
    try {
      // This would be a real database ping
      checks.database = true;
    } catch (error) {
      checks.database = false;
    }

    const allChecksPass = Object.values(checks).every(check => check === true);
    const status = allChecksPass ? 'ready' : 'not_ready';
    const statusCode = allChecksPass ? 200 : 503;

    res.status(statusCode).json({
      success: allChecksPass,
      status,
      checks,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'not_ready',
      error: 'Readiness check failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /health/live
 * @desc Liveness probe for deployment systems
 * @access Public
 * @returns {Object} Liveness status
 */
router.get('/live', (req, res) => {
  try {
    // Basic liveness check - if we can respond, we're alive
    const memoryUsage = process.memoryUsage();
    const maxMemory = 1024 * 1024 * 1024; // 1GB limit

    let status = 'alive';
    let statusCode = 200;

    // Check memory usage
    if (memoryUsage.heapUsed > maxMemory) {
      status = 'unhealthy';
      statusCode = 503;
    }

    res.status(statusCode).json({
      success: statusCode === 200,
      status,
      uptime: process.uptime(),
      memory: memoryUsage,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'dead',
      error: 'Liveness check failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /health/metrics
 * @desc System metrics endpoint
 * @access Public
 * @returns {Object} System performance metrics
 */
router.get('/metrics', async (req, res) => {
  try {
    const startTime = Date.now();

    const metrics = {
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      eventLoop: {
        lag: getEventLoopLag(),
        utilization: getEventLoopUtilization()
      },
      gc: getGCStats(),
      requests: getRequestStats(),
      errors: getErrorStats(),
      responseTime: `${Date.now() - startTime}ms`
    };

    res.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch metrics',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /health/ping
 * @desc Simple ping endpoint for monitoring tools
 * @access Public
 * @returns {Object} Simple pong response
 */
router.get('/ping', (req, res) => {
  res.json({
    success: true,
    message: 'pong',
    timestamp: new Date().toISOString()
  });
});

// Helper functions

/**
 * Get event loop lag (simplified implementation)
 * @returns {number} Event loop lag in milliseconds
 */
function getEventLoopLag() {
  const start = process.hrtime.bigint();
  setImmediate(() => {
    const lag = Number(process.hrtime.bigint() - start) / 1000000;
    getEventLoopLag.lastLag = lag;
  });
  return getEventLoopLag.lastLag || 0;
}

/**
 * Get event loop utilization
 * @returns {Object} Event loop utilization data
 */
function getEventLoopUtilization() {
  try {
    if (process.performance && process.performance.eventLoopUtilization) {
      return process.performance.eventLoopUtilization();
    }
  } catch (error) {
    // Fallback for older Node.js versions
  }
  return { idle: 0, active: 0, utilization: 0 };
}

/**
 * Get garbage collection statistics
 * @returns {Object} GC statistics
 */
function getGCStats() {
  try {
    if (process.performance && process.performance.getEntriesByType) {
      const gcEntries = process.performance.getEntriesByType('gc');
      return {
        count: gcEntries.length,
        totalDuration: gcEntries.reduce((sum, entry) => sum + entry.duration, 0),
        avgDuration: gcEntries.length > 0
          ? gcEntries.reduce((sum, entry) => sum + entry.duration, 0) / gcEntries.length
          : 0
      };
    }
  } catch (error) {
    // Fallback
  }
  return { count: 0, totalDuration: 0, avgDuration: 0 };
}

/**
 * Get request statistics (placeholder - would integrate with actual metrics)
 * @returns {Object} Request statistics
 */
function getRequestStats() {
  return {
    total: 0,
    perMinute: 0,
    avgResponseTime: 0,
    active: 0
  };
}

/**
 * Get error statistics (placeholder - would integrate with actual metrics)
 * @returns {Object} Error statistics
 */
function getErrorStats() {
  return {
    total: 0,
    perMinute: 0,
    rate: 0,
    types: {}
  };
}

module.exports = router;