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

  // Log incoming request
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
    origin: req.get('Origin')
  };

  console.log('📥 Incoming Request:', requestInfo);

  // Override res.json to capture response details
  const originalJson = res.json;
  res.json = function(data) {
    const endTime = Date.now();
    const responseTime = endTime - startTime;

    // Log response details
    const responseInfo = {
      requestId,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      contentLength: JSON.stringify(data).length,
      success: data?.success !== false
    };

    console.log('📤 Outgoing Response:', responseInfo);

    // Performance warning for slow requests
    if (responseTime > 1000) {
      console.warn('⚠️ Slow Request Warning:', {
        requestId,
        responseTime: `${responseTime}ms`,
        url: req.url,
        method: req.method
      });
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

// Run cleanup every 5 minutes
setInterval(cleanup, 5 * 60 * 1000);

module.exports = {
  requestLogger,
  performanceMonitor,
  errorLogger,
  securityLogger,
  rateLimitLogger,
  generateRequestId
};