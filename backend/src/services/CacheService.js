/**
 * CacheService
 * Advanced caching service with multi-level caching, cache warming, and intelligent invalidation
 * Provides performance optimization for frequently accessed data
 */

const BaseService = require('./BaseService');

class CacheService extends BaseService {
  constructor() {
    super();
    this.memoryCache = new Map();
    this.cacheStats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      evictions: 0
    };
    this.maxMemoryItems = 1000;
    this.defaultTTL = 5 * 60 * 1000; // 5 minutes
    this.cacheWarming = new Map(); // Track cache warming operations
  }

  /**
   * Get data with multi-level caching
   * @param {String} key - Cache key
   * @param {Function} dataLoader - Function to load data on cache miss
   * @param {Object} options - Cache options
   * @returns {*} Cached or fresh data
   */
  async get(key, dataLoader, options = {}) {
    const {
      ttl = this.defaultTTL,
      refreshThreshold = 0.8, // Refresh when 80% of TTL has passed
      enableBackgroundRefresh = true
    } = options;

    // Check memory cache first
    const cached = this.memoryCache.get(key);

    if (cached) {
      const age = Date.now() - cached.timestamp;

      // Return fresh data
      if (age < ttl) {
        this.cacheStats.hits++;

        // Background refresh if approaching expiry
        if (enableBackgroundRefresh && age > (ttl * refreshThreshold)) {
          this.scheduleBackgroundRefresh(key, dataLoader, options);
        }

        return cached.data;
      } else {
        // Expired, remove from cache
        this.memoryCache.delete(key);
      }
    }

    // Cache miss - load data
    this.cacheStats.misses++;
    const data = await dataLoader();

    // Store in cache
    this.set(key, data, ttl);

    return data;
  }

  /**
   * Set data in cache
   * @param {String} key - Cache key
   * @param {*} data - Data to cache
   * @param {Number} ttl - Time to live in ms
   */
  set(key, data, ttl = this.defaultTTL) {
    // Enforce memory limit
    if (this.memoryCache.size >= this.maxMemoryItems) {
      this.evictOldest();
    }

    this.memoryCache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
      hits: 0,
      lastAccessed: Date.now()
    });

    this.cacheStats.sets++;
  }

  /**
   * Delete from cache
   * @param {String|RegExp} keyPattern - Key or pattern to delete
   * @returns {Number} Number of deleted items
   */
  delete(keyPattern) {
    let deletedCount = 0;

    if (typeof keyPattern === 'string') {
      if (this.memoryCache.delete(keyPattern)) {
        deletedCount = 1;
      }
    } else if (keyPattern instanceof RegExp) {
      for (const key of this.memoryCache.keys()) {
        if (keyPattern.test(key)) {
          this.memoryCache.delete(key);
          deletedCount++;
        }
      }
    }

    this.cacheStats.deletes += deletedCount;
    return deletedCount;
  }

  /**
   * Check if key exists in cache
   * @param {String} key - Cache key
   * @returns {Boolean} True if key exists and not expired
   */
  has(key) {
    const cached = this.memoryCache.get(key);
    if (!cached) return false;

    const age = Date.now() - cached.timestamp;
    if (age >= cached.ttl) {
      this.memoryCache.delete(key);
      return false;
    }

    return true;
  }

  /**
   * Clear all cache
   */
  clear() {
    const size = this.memoryCache.size;
    this.memoryCache.clear();
    this.cacheStats.deletes += size;
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache statistics
   */
  getStats() {
    const totalRequests = this.cacheStats.hits + this.cacheStats.misses;
    const hitRate = totalRequests > 0 ? (this.cacheStats.hits / totalRequests * 100).toFixed(2) : 0;

    return {
      ...this.cacheStats,
      hitRate: `${hitRate}%`,
      totalRequests,
      cacheSize: this.memoryCache.size,
      memoryUsage: this.calculateMemoryUsage()
    };
  }

  /**
   * Warm cache with frequently accessed data
   * @param {Array} warmupRules - Array of cache warming rules
   * @returns {Object} Warmup results
   */
  async warmCache(warmupRules) {
    return this.executeOperation(async () => {
      const results = {
        successful: 0,
        failed: 0,
        errors: []
      };

      for (const rule of warmupRules) {
        try {
          await this.warmSingleRule(rule);
          results.successful++;
        } catch (error) {
          results.failed++;
          results.errors.push({
            rule: rule.name || rule.key,
            error: error.message
          });
        }
      }

      return results;
    }, 'warmCache', { rulesCount: warmupRules.length });
  }

  /**
   * Get cache performance insights
   * @returns {Object} Performance insights and recommendations
   */
  getPerformanceInsights() {
    const stats = this.getStats();
    const insights = {
      performance: 'good',
      recommendations: [],
      metrics: stats
    };

    // Analyze hit rate
    const hitRate = parseFloat(stats.hitRate);
    if (hitRate < 70) {
      insights.performance = 'poor';
      insights.recommendations.push({
        type: 'hit_rate',
        message: 'Low cache hit rate. Consider increasing TTL or implementing cache warming.',
        severity: 'high'
      });
    } else if (hitRate < 85) {
      insights.performance = 'fair';
      insights.recommendations.push({
        type: 'hit_rate',
        message: 'Moderate cache hit rate. Consider optimizing cache keys and TTL values.',
        severity: 'medium'
      });
    }

    // Analyze cache size
    if (this.memoryCache.size > this.maxMemoryItems * 0.9) {
      insights.recommendations.push({
        type: 'memory',
        message: 'Cache is near memory limit. Consider increasing maxMemoryItems or implementing LRU eviction.',
        severity: 'medium'
      });
    }

    // Analyze eviction rate
    const evictionRate = stats.totalRequests > 0 ? (stats.evictions / stats.totalRequests * 100) : 0;
    if (evictionRate > 10) {
      insights.recommendations.push({
        type: 'eviction',
        message: 'High eviction rate detected. Consider increasing cache size or reducing TTL.',
        severity: 'high'
      });
    }

    return insights;
  }

  /**
   * Get cache entries with metadata
   * @param {Object} filters - Filter options
   * @returns {Array} Cache entries with metadata
   */
  getCacheEntries(filters = {}) {
    const { pattern, sortBy = 'lastAccessed', limit = 50 } = filters;
    const entries = [];

    for (const [key, value] of this.memoryCache.entries()) {
      if (pattern && !new RegExp(pattern).test(key)) {
        continue;
      }

      const age = Date.now() - value.timestamp;
      const remainingTTL = Math.max(0, value.ttl - age);

      entries.push({
        key,
        age,
        remainingTTL,
        hits: value.hits || 0,
        lastAccessed: value.lastAccessed,
        size: this.estimateObjectSize(value.data),
        expired: remainingTTL === 0
      });
    }

    // Sort entries
    entries.sort((a, b) => {
      switch (sortBy) {
        case 'age':
          return b.age - a.age;
        case 'hits':
          return b.hits - a.hits;
        case 'size':
          return b.size - a.size;
        case 'remainingTTL':
          return a.remainingTTL - b.remainingTTL;
        default:
          return b.lastAccessed - a.lastAccessed;
      }
    });

    return entries.slice(0, limit);
  }

  /**
   * Optimize cache by removing expired entries and reorganizing
   * @returns {Object} Optimization results
   */
  optimize() {
    const beforeSize = this.memoryCache.size;
    const now = Date.now();
    let expiredCount = 0;
    let optimizedCount = 0;

    // Remove expired entries
    for (const [key, value] of this.memoryCache.entries()) {
      const age = now - value.timestamp;
      if (age >= value.ttl) {
        this.memoryCache.delete(key);
        expiredCount++;
      }
    }

    // Update last accessed time for recently accessed items
    for (const [key, value] of this.memoryCache.entries()) {
      if (value.hits > 0) {
        value.lastAccessed = now;
        optimizedCount++;
      }
    }

    const afterSize = this.memoryCache.size;

    return {
      beforeSize,
      afterSize,
      expiredRemoved: expiredCount,
      entriesOptimized: optimizedCount,
      memoryFreed: beforeSize - afterSize
    };
  }

  /**
   * Create cache key with consistent formatting
   * @param {String} prefix - Key prefix
   * @param {Object} params - Parameters to include in key
   * @returns {String} Formatted cache key
   */
  createKey(prefix, params = {}) {
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}:${params[key]}`)
      .join('|');

    return sortedParams ? `${prefix}:${sortedParams}` : prefix;
  }

  /**
   * Batch get multiple keys
   * @param {Array} keys - Array of cache keys
   * @returns {Object} Object with key-value pairs
   */
  getBatch(keys) {
    const results = {};

    for (const key of keys) {
      const cached = this.memoryCache.get(key);
      if (cached) {
        const age = Date.now() - cached.timestamp;
        if (age < cached.ttl) {
          results[key] = cached.data;
          cached.hits = (cached.hits || 0) + 1;
          cached.lastAccessed = Date.now();
          this.cacheStats.hits++;
        } else {
          this.memoryCache.delete(key);
          this.cacheStats.misses++;
        }
      } else {
        this.cacheStats.misses++;
      }
    }

    return results;
  }

  /**
   * Batch set multiple key-value pairs
   * @param {Object} items - Object with key-value pairs
   * @param {Number} ttl - Time to live for all items
   */
  setBatch(items, ttl = this.defaultTTL) {
    for (const [key, value] of Object.entries(items)) {
      this.set(key, value, ttl);
    }
  }

  // Private helper methods

  /**
   * Evict oldest cache entry
   */
  evictOldest() {
    let oldestKey = null;
    let oldestTime = Date.now();

    for (const [key, value] of this.memoryCache.entries()) {
      if (value.lastAccessed < oldestTime) {
        oldestTime = value.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.memoryCache.delete(oldestKey);
      this.cacheStats.evictions++;
    }
  }

  /**
   * Schedule background refresh for cache entry
   * @param {String} key - Cache key
   * @param {Function} dataLoader - Data loader function
   * @param {Object} options - Cache options
   */
  scheduleBackgroundRefresh(key, dataLoader, options) {
    // Prevent multiple background refreshes for same key
    if (this.cacheWarming.has(key)) {
      return;
    }

    this.cacheWarming.set(key, true);

    // Schedule refresh
    setImmediate(async () => {
      try {
        const freshData = await dataLoader();
        this.set(key, freshData, options.ttl);
      } catch (error) {
        console.warn(`Background cache refresh failed for key ${key}:`, error.message);
      } finally {
        this.cacheWarming.delete(key);
      }
    });
  }

  /**
   * Warm cache for a single rule
   * @param {Object} rule - Cache warming rule
   */
  async warmSingleRule(rule) {
    const { key, dataLoader, ttl, priority = 1 } = rule;

    if (this.has(key)) {
      // Already cached
      return;
    }

    // Add delay based on priority (lower priority = higher delay)
    const delay = (6 - Math.min(5, Math.max(1, priority))) * 100;
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    const data = await dataLoader();
    this.set(key, data, ttl);
  }

  /**
   * Calculate estimated memory usage
   * @returns {String} Memory usage estimate
   */
  calculateMemoryUsage() {
    let totalSize = 0;

    for (const [key, value] of this.memoryCache.entries()) {
      totalSize += key.length * 2; // Rough string size
      totalSize += this.estimateObjectSize(value);
    }

    return this.formatBytes(totalSize);
  }

  /**
   * Estimate object size in bytes
   * @param {*} obj - Object to estimate
   * @returns {Number} Estimated size in bytes
   */
  estimateObjectSize(obj) {
    let size = 0;

    if (obj === null || obj === undefined) {
      return 0;
    }

    switch (typeof obj) {
      case 'boolean':
        size = 1;
        break;
      case 'number':
        size = 8;
        break;
      case 'string':
        size = obj.length * 2;
        break;
      case 'object':
        if (Array.isArray(obj)) {
          size = obj.reduce((total, item) => total + this.estimateObjectSize(item), 0);
        } else {
          size = Object.keys(obj).reduce((total, key) => {
            return total + key.length * 2 + this.estimateObjectSize(obj[key]);
          }, 0);
        }
        break;
      default:
        size = 0;
    }

    return size;
  }

  /**
   * Format bytes to human readable string
   * @param {Number} bytes - Bytes
   * @returns {String} Formatted string
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.clear();
    this.cacheWarming.clear();
    this.cacheStats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      evictions: 0
    };
  }
}

module.exports = CacheService;