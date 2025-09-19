/**
 * Request Logging and Performance Monitoring Middleware
 * Provides comprehensive request logging and performance tracking
 */

/**
 * Request logging middleware
 * Logs incoming requests with detailed information
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  const timestamp = new Date().toISOString();

  // Generate unique request ID
  const requestId = generateRequestId();
  req.requestId = requestId;

  // Identify API endpoint type for poker-specific logging
  const endpointType = identifyEndpointType(req.path);
  const isPokerAPI = endpointType !== 'unknown';

  // Log incoming request with poker-specific context
  const requestInfo = {
    requestId,
    timestamp,
    method: req.method,
    url: req.url,
    path: req.path,
    query: req.query,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    contentType: req.get('Content-Type'),
    contentLength: req.get('Content-Length'),
    referer: req.get('Referer'),
    origin: req.get('Origin'),
    // Poker-specific fields
    endpointType,
    isPokerAPI,
    roundId: req.params?.roundId || req.query?.roundId,
    merchantCode: req.query?.merchantCode,
    hall: req.query?.hall,
    tableNo: req.query?.tableNo
  };

  // Enhanced logging for poker endpoints
  if (isPokerAPI) {
    console.log('🎰 Poker API Request:', requestInfo);
  } else {
    console.log('📥 Incoming Request:', requestInfo);
  }

  // Override res.json to capture response details
  const originalJson = res.json;
  res.json = function(data) {
    const endTime = Date.now();
    const responseTime = endTime - startTime;

    // Enhanced response logging with poker-specific metrics
    const responseInfo = {
      requestId,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      contentLength: JSON.stringify(data).length,
      success: data?.success !== false,
      endpointType,
      isPokerAPI
    };

    // Add poker-specific response metrics
    if (isPokerAPI && data?.data) {
      responseInfo.pokerMetrics = extractPokerMetrics(endpointType, data.data, req);
    }

    // Enhanced logging for poker endpoints
    if (isPokerAPI) {
      console.log('🎰 Poker API Response:', responseInfo);

      // Log performance alerts for poker endpoints (stricter thresholds)
      if (responseTime > 500) {
        console.warn('⚠️ Poker API Performance Warning:', {
          requestId,
          endpointType,
          responseTime: `${responseTime}ms`,
          threshold: '500ms',
          roundId: req.params?.roundId,
          merchantCode: req.query?.merchantCode
        });
      }
    } else {
      console.log('📤 Outgoing Response:', responseInfo);

      // Performance warning for non-poker requests (existing threshold)
      if (responseTime > 1000) {
        console.warn('⚠️ Slow Request Warning:', {
          requestId,
          responseTime: `${responseTime}ms`,
          url: req.url,
          method: req.method
        });
      }
    }

    // Call original json method
    return originalJson.call(this, data);
  };

  // Override res.send for non-JSON responses
  const originalSend = res.send;
  res.send = function(data) {
    const endTime = Date.now();
    const responseTime = endTime - startTime;

    console.log('📤 Outgoing Response:', {
      requestId,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      contentLength: typeof data === 'string' ? data.length : 0
    });

    return originalSend.call(this, data);
  };

  next();
};

/**
 * Performance monitoring middleware
 * Tracks and analyzes request performance
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const performanceMonitor = (req, res, next) => {
  const startTime = process.hrtime.bigint();
  const startMemory = process.memoryUsage();

  // Track CPU usage start
  const startCpuUsage = process.cpuUsage();

  // Override response methods to capture metrics
  const originalEnd = res.end;
  res.end = function(...args) {
    const endTime = process.hrtime.bigint();
    const endMemory = process.memoryUsage();
    const endCpuUsage = process.cpuUsage(startCpuUsage);

    // Calculate metrics
    const responseTimeNs = endTime - startTime;
    const responseTimeMs = Number(responseTimeNs) / 1000000; // Convert to milliseconds

    const memoryDelta = {
      heapUsed: endMemory.heapUsed - startMemory.heapUsed,
      heapTotal: endMemory.heapTotal - startMemory.heapTotal,
      external: endMemory.external - startMemory.external
    };

    const performanceMetrics = {
      requestId: req.requestId,
      responseTime: {
        ms: Math.round(responseTimeMs * 100) / 100,
        ns: Number(responseTimeNs)
      },
      memory: {
        delta: memoryDelta,
        current: endMemory
      },
      cpu: {
        user: endCpuUsage.user,
        system: endCpuUsage.system
      },
      statusCode: res.statusCode,
      path: req.path,
      method: req.method
    };

    // Log performance metrics
    if (responseTimeMs > 100) { // Only log if response time > 100ms
      console.log('⚡ Performance Metrics:', performanceMetrics);
    }

    // Alert for performance issues
    if (responseTimeMs > 5000) {
      console.error('🚨 Performance Alert - Very Slow Request:', {
        requestId: req.requestId,
        responseTime: `${Math.round(responseTimeMs)}ms`,
        path: req.path,
        method: req.method,
        memoryUsed: `${Math.round(memoryDelta.heapUsed / 1024 / 1024)}MB`
      });
    }

    // Store metrics for potential aggregation
    req.performanceMetrics = performanceMetrics;

    return originalEnd.apply(this, args);
  };

  next();
};

/**
 * Error logging middleware
 * Logs errors with request context
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const errorLogger = (err, req, res, next) => {
  const errorInfo = {
    requestId: req.requestId,
    timestamp: new Date().toISOString(),
    error: {
      name: err.name,
      message: err.message,
      stack: err.stack,
      statusCode: err.statusCode || err.status
    },
    request: {
      method: req.method,
      url: req.url,
      path: req.path,
      query: req.query,
      params: req.params,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    }
  };

  console.error('❌ Error Occurred:', errorInfo);

  // Forward to error handler
  next(err);
};

/**
 * Security logging middleware
 * Logs security-related events
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const securityLogger = (req, res, next) => {
  const suspiciousPatterns = [
    /\.\./,           // Directory traversal
    /<script/i,       // XSS attempts
    /union.*select/i, // SQL injection
    /javascript:/i,   // JavaScript protocol
    /vbscript:/i,     // VBScript protocol
    /data:/i          // Data URI
  ];

  const fullUrl = req.url;
  const query = JSON.stringify(req.query);
  const params = JSON.stringify(req.params);

  // Check for suspicious patterns
  const foundPatterns = suspiciousPatterns.filter(pattern =>
    pattern.test(fullUrl) || pattern.test(query) || pattern.test(params)
  );

  if (foundPatterns.length > 0) {
    console.warn('🔒 Security Alert - Suspicious Request:', {
      requestId: req.requestId,
      patterns: foundPatterns.map(p => p.toString()),
      url: fullUrl,
      query: req.query,
      params: req.params,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    });
  }

  // Check for unusual request headers
  const suspiciousHeaders = [
    'x-forwarded-for',
    'x-real-ip',
    'x-cluster-client-ip'
  ];

  suspiciousHeaders.forEach(header => {
    if (req.get(header)) {
      console.log('🔍 Header Info:', {
        requestId: req.requestId,
        header,
        value: req.get(header),
        ip: req.ip
      });
    }
  });

  next();
};

/**
 * Rate limiting logging middleware
 * Logs rate limiting events
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const rateLimitLogger = (req, res, next) => {
  // Track requests per IP
  if (!rateLimitLogger.requests) {
    rateLimitLogger.requests = new Map();
  }

  const ip = req.ip;
  const now = Date.now();
  const windowMs = 60000; // 1 minute window

  if (!rateLimitLogger.requests.has(ip)) {
    rateLimitLogger.requests.set(ip, []);
  }

  const requests = rateLimitLogger.requests.get(ip);

  // Remove old requests outside the window
  const validRequests = requests.filter(time => now - time < windowMs);
  validRequests.push(now);

  rateLimitLogger.requests.set(ip, validRequests);

  // Log if high request rate
  if (validRequests.length > 60) { // More than 60 requests per minute
    console.warn('🚦 Rate Limit Warning:', {
      requestId: req.requestId,
      ip,
      requestCount: validRequests.length,
      timeWindow: '1 minute',
      path: req.path,
      method: req.method,
      timestamp: new Date().toISOString()
    });
  }

  next();
};

/**
 * Generate unique request ID
 * @returns {string} Unique request identifier
 */
function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Identify endpoint type for poker-specific logging
 * @param {string} path - Request path
 * @returns {string} Endpoint type
 */
function identifyEndpointType(path) {
  if (path.includes('/api/rounds') && path.includes('/states')) {
    return 'round-states';
  } else if (path.includes('/api/rounds') && path.includes('/monitor')) {
    return 'round-monitor';
  } else if (path.includes('/api/rounds/') && !path.includes('/states') && !path.includes('/monitor')) {
    return 'round-detail';
  } else if (path === '/api/rounds') {
    return 'rounds-list';
  } else if (path === '/api/stats') {
    return 'statistics';
  } else if (path === '/api/result-types') {
    return 'result-types';
  }
  return 'unknown';
}

/**
 * Extract poker-specific metrics from response data
 * @param {string} endpointType - Type of endpoint
 * @param {Object} data - Response data
 * @param {Object} req - Request object
 * @returns {Object} Poker-specific metrics
 */
function extractPokerMetrics(endpointType, data, req) {
  const metrics = {
    endpointType,
    timestamp: new Date().toISOString()
  };

  switch (endpointType) {
    case 'round-detail':
      metrics.roundId = data.roundId;
      metrics.gameState = data.stateSequence;
      metrics.hasError = data.hasError;
      metrics.duration = data.duration;
      metrics.result = data.result?.outcome;
      break;

    case 'rounds-list':
      metrics.totalResults = data.length;
      metrics.pagination = req.query.page ? {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 20
      } : null;
      metrics.filters = {
        merchantCode: req.query.merchantCode,
        hall: req.query.hall,
        tableNo: req.query.tableNo,
        result: req.query.result,
        hasError: req.query.hasError
      };
      break;

    case 'round-states':
      metrics.roundId = data.roundId;
      metrics.stateCount = data.states ? data.states.length : 0;
      metrics.hasStates = data.states && data.states.length > 0;
      break;

    case 'round-monitor':
      metrics.roundId = data.roundId;
      metrics.apiCallCount = data.apiCalls ? data.apiCalls.length : 0;
      metrics.hasMonitoringData = data.apiCalls && data.apiCalls.length > 0;
      if (data.apiCalls && data.apiCalls.length > 0) {
        metrics.avgLatency = data.apiCalls.reduce((sum, call) => sum + (call.latency || 0), 0) / data.apiCalls.length;
        metrics.successRate = data.apiCalls.filter(call => call.isSuccess).length / data.apiCalls.length * 100;
      }
      break;

    case 'statistics':
      metrics.period = req.query.period || 'today';
      metrics.totalRounds = data.totalRounds;
      metrics.todayRounds = data.todayRounds;
      metrics.avgLatency = data.avgLatency;
      metrics.successRate = data.successRate;
      metrics.errorCount = data.errorStats?.totalErrors || 0;
      break;

    case 'result-types':
      metrics.typesCount = data.types ? data.types.length : 0;
      metrics.types = data.types;
      break;
  }

  return metrics;
}

/**
 * Cleanup function to prevent memory leaks
 * Runs periodically to clean up old data
 */
function cleanup() {
  const now = Date.now();
  const maxAge = 60000; // 1 minute

  if (rateLimitLogger.requests) {
    for (const [ip, requests] of rateLimitLogger.requests.entries()) {
      const validRequests = requests.filter(time => now - time < maxAge);
      if (validRequests.length === 0) {
        rateLimitLogger.requests.delete(ip);
      } else {
        rateLimitLogger.requests.set(ip, validRequests);
      }
    }
  }
}

/**
 * Poker API specific monitoring middleware
 * Provides enhanced monitoring for poker game endpoints
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const pokerApiMonitor = (req, res, next) => {
  const startTime = process.hrtime.bigint();
  const endpointType = identifyEndpointType(req.path);

  if (endpointType === 'unknown') {
    return next(); // Skip poker monitoring for non-poker endpoints
  }

  // Track poker-specific metrics
  const originalEnd = res.end;
  res.end = function(...args) {
    const endTime = process.hrtime.bigint();
    const responseTimeMs = Number(endTime - startTime) / 1000000;

    // Enhanced poker API monitoring
    const pokerMetrics = {
      requestId: req.requestId,
      endpointType,
      responseTime: Math.round(responseTimeMs * 100) / 100,
      timestamp: new Date().toISOString(),
      statusCode: res.statusCode,
      roundId: req.params?.roundId,
      merchantCode: req.query?.merchantCode,
      hall: req.query?.hall,
      tableNo: req.query?.tableNo,
      success: res.statusCode < 400
    };

    // Log poker API metrics
    console.log('🎲 Poker API Metrics:', pokerMetrics);

    // Performance thresholds for different poker endpoints
    const thresholds = {
      'round-detail': 300,      // Single round queries should be fast
      'rounds-list': 500,       // List queries can be slower
      'round-states': 400,      // State history queries
      'round-monitor': 400,     // Monitoring data queries
      'statistics': 800,        // Statistics can be complex
      'result-types': 200       // Simple lookup, should be very fast
    };

    const threshold = thresholds[endpointType] || 500;

    // Alert for slow poker API responses
    if (responseTimeMs > threshold) {
      console.warn('🎰 Poker API Performance Alert:', {
        requestId: req.requestId,
        endpointType,
        responseTime: `${Math.round(responseTimeMs)}ms`,
        threshold: `${threshold}ms`,
        slowness: `${Math.round(((responseTimeMs - threshold) / threshold) * 100)}% over threshold`,
        roundId: req.params?.roundId,
        merchantCode: req.query?.merchantCode
      });
    }

    // Alert for very slow responses that might indicate system issues
    if (responseTimeMs > 2000) {
      console.error('🚨 Critical Poker API Performance Issue:', {
        requestId: req.requestId,
        endpointType,
        responseTime: `${Math.round(responseTimeMs)}ms`,
        severity: 'critical',
        roundId: req.params?.roundId,
        merchantCode: req.query?.merchantCode,
        timestamp: new Date().toISOString()
      });
    }

    return originalEnd.apply(this, args);
  };

  next();
};

/**
 * Game operation tracking middleware
 * Tracks specific game operations for business intelligence
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const gameOperationTracker = (req, res, next) => {
  const endpointType = identifyEndpointType(req.path);

  if (endpointType === 'unknown') {
    return next();
  }

  // Track business-relevant operations
  const operationInfo = {
    requestId: req.requestId,
    operation: endpointType,
    timestamp: new Date().toISOString(),
    roundId: req.params?.roundId,
    merchantCode: req.query?.merchantCode,
    hall: req.query?.hall,
    tableNo: req.query?.tableNo,
    filters: extractBusinessFilters(req.query)
  };

  console.log('💼 Game Operation:', operationInfo);

  // Track response for business metrics
  const originalJson = res.json;
  res.json = function(data) {
    if (data?.success && data?.data) {
      const businessMetrics = extractBusinessMetrics(endpointType, data.data, req);
      if (businessMetrics) {
        console.log('📊 Business Metrics:', {
          requestId: req.requestId,
          operation: endpointType,
          ...businessMetrics
        });
      }
    }
    return originalJson.call(this, data);
  };

  next();
};

/**
 * Extract business-relevant filters from query parameters
 * @param {Object} query - Request query parameters
 * @returns {Object} Business filters
 */
function extractBusinessFilters(query) {
  const filters = {};

  // Date range filters
  if (query.startDate || query.endDate) {
    filters.dateRange = {
      start: query.startDate,
      end: query.endDate
    };
  }

  // Game filters
  if (query.result) filters.result = query.result;
  if (query.hasError !== undefined) filters.hasError = query.hasError === 'true';
  if (query.period) filters.period = query.period;

  return Object.keys(filters).length > 0 ? filters : null;
}

/**
 * Extract business metrics from response data
 * @param {string} endpointType - Type of endpoint
 * @param {Object} data - Response data
 * @param {Object} req - Request object
 * @returns {Object} Business metrics
 */
function extractBusinessMetrics(endpointType, data, req) {
  switch (endpointType) {
    case 'rounds-list':
      return {
        totalRounds: Array.isArray(data) ? data.length : 0,
        uniqueMerchants: Array.isArray(data) ? new Set(data.map(r => r.merchantCode)).size : 0,
        errorRate: Array.isArray(data) ?
          (data.filter(r => r.hasError).length / data.length * 100).toFixed(2) + '%' : '0%'
      };

    case 'statistics':
      return {
        totalRounds: data.totalRounds || 0,
        todayRounds: data.todayRounds || 0,
        successRate: data.successRate ? data.successRate.toFixed(2) + '%' : '100%',
        avgLatency: data.avgLatency ? data.avgLatency.toFixed(2) + 'ms' : '0ms',
        errorCount: data.errorStats?.totalErrors || 0
      };

    default:
      return null;
  }
}

// Run cleanup every 5 minutes
setInterval(cleanup, 5 * 60 * 1000);

module.exports = {
  requestLogger,
  performanceMonitor,
  errorLogger,
  securityLogger,
  rateLimitLogger,
  generateRequestId,
  // Poker-specific middleware
  pokerApiMonitor,
  gameOperationTracker,
  identifyEndpointType,
  extractPokerMetrics
};