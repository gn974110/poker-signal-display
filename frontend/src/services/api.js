import axios from 'axios'

/**
 * TypeScript-ready interfaces for API responses
 *
 * @typedef {Object} GameFilters
 * @property {string} [merchant_code] - Filter by merchant code
 * @property {string} [hall] - Filter by hall
 * @property {string} [table_no] - Filter by table number
 * @property {string} [result] - Filter by game result
 * @property {boolean} [has_error] - Filter by error status
 * @property {string} [startDate] - Filter from date (ISO string)
 * @property {string} [endDate] - Filter to date (ISO string)
 *
 * @typedef {Object} PaginationParams
 * @property {number} [page=1] - Page number
 * @property {number} [limit=20] - Items per page
 * @property {string} [sortBy=start_time] - Sort field
 * @property {string} [sortOrder=desc] - Sort order
 *
 * @typedef {Object} GameListResponse
 * @property {Array} data - Array of game objects
 * @property {Object} meta - Metadata with statistics
 * @property {Object} pagination - Pagination information
 * @property {GameFilters} filters - Applied filters
 * @property {boolean} success - Request success status
 *
 * @typedef {Object} GameDetailResponse
 * @property {Object} data - Complete game information
 * @property {Object} data.gameLog - Game log data
 * @property {Object} data.gameResult - Game result data
 * @property {Array} data.stateHistory - State history array
 * @property {Array} data.apiMonitorData - API monitor data
 * @property {Object} data.performance - Performance metrics
 * @property {boolean} success - Request success status
 *
 * @typedef {Object} GameStatsResponse
 * @property {Object} data - Statistics data
 * @property {Object} data.period - Time period information
 * @property {Object} data.games - Game statistics
 * @property {Object} data.results - Result statistics
 * @property {Object} data.derived - Derived metrics
 * @property {Object} data.performance - Performance metrics
 * @property {boolean} success - Request success status
 *
 * @typedef {Object} SearchResponse
 * @property {Array} data - Search result array
 * @property {Object} meta - Search metadata
 * @property {Object} searchParams - Search parameters used
 * @property {boolean} success - Request success status
 *
 * @typedef {Object} StateHistoryResponse
 * @property {Object} data - State history data
 * @property {Array} data.states - State array
 * @property {Object} data.analysis - State flow analysis
 * @property {Object} data.summary - Summary information
 * @property {boolean} success - Request success status
 */

// Simple response cache
const responseCache = new Map()
const CACHE_DURATION = {
  default: 5 * 60 * 1000, // 5 minutes
  stats: 2 * 60 * 1000,   // 2 minutes for stats
  recent: 30 * 1000,      // 30 seconds for recent games
  search: 1 * 60 * 1000   // 1 minute for search results
}

// Cache utility functions
const getCacheKey = (method, url, params) => {
  const paramStr = params ? JSON.stringify(params) : ''
  return `${method}:${url}:${paramStr}`
}

const getCachedResponse = (cacheKey, duration = CACHE_DURATION.default) => {
  const cached = responseCache.get(cacheKey)
  if (cached && (Date.now() - cached.timestamp) < duration) {
    return cached.data
  }
  return null
}

const setCachedResponse = (cacheKey, data) => {
  responseCache.set(cacheKey, {
    data,
    timestamp: Date.now()
  })

  // Clean up old cache entries periodically
  if (responseCache.size > 100) {
    const cutoff = Date.now() - Math.max(...Object.values(CACHE_DURATION))
    for (const [key, value] of responseCache.entries()) {
      if (value.timestamp < cutoff) {
        responseCache.delete(key)
      }
    }
  }
}

// Create axios instance with base configuration
const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor with enhanced authentication and request preparation
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Add request timestamp for debugging
    config.headers['X-Request-Time'] = new Date().toISOString()

    // Add request ID for tracing
    config.headers['X-Request-ID'] = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Log request in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`, {
        params: config.params,
        data: config.data,
        headers: config.headers
      })
    }

    return config
  },
  (error) => {
    console.error('Request setup error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor with enhanced error handling and data transformation
api.interceptors.response.use(
  (response) => {
    // Transform response data for consistent structure
    if (response.data?.success !== undefined) {
      // Backend returns { success: true, data: ..., meta: ... }
      return {
        ...response,
        data: response.data.data,
        meta: response.data.meta,
        filters: response.data.filters,
        pagination: response.data.pagination,
        success: response.data.success
      }
    }
    return response
  },
  (error) => {
    // Enhanced error handling
    const errorInfo = {
      message: 'An unexpected error occurred',
      status: null,
      code: null,
      details: null
    }

    if (error.response) {
      // Server responded with error status
      errorInfo.status = error.response.status
      errorInfo.message = error.response.data?.message || error.response.statusText || 'Server error'
      errorInfo.code = error.response.data?.code
      errorInfo.details = error.response.data?.details

      // Handle specific status codes
      switch (error.response.status) {
        case 401:
          // Handle unauthorized access
          localStorage.removeItem('auth_token')
          errorInfo.message = 'Authentication required. Please log in again.'
          // Could emit event for global handling
          break
        case 403:
          errorInfo.message = 'Access forbidden. You do not have permission to perform this action.'
          break
        case 404:
          errorInfo.message = 'The requested resource was not found.'
          break
        case 422:
          errorInfo.message = 'Validation error. Please check your input.'
          break
        case 429:
          errorInfo.message = 'Too many requests. Please try again later.'
          break
        case 500:
          errorInfo.message = 'Internal server error. Please try again later.'
          break
      }
    } else if (error.request) {
      // Network error
      errorInfo.message = 'Network error. Please check your connection and try again.'
      errorInfo.code = 'NETWORK_ERROR'
    } else {
      // Other error
      errorInfo.message = error.message || 'An unexpected error occurred'
    }

    // Create enhanced error object
    const enhancedError = new Error(errorInfo.message)
    enhancedError.status = errorInfo.status
    enhancedError.code = errorInfo.code
    enhancedError.details = errorInfo.details
    enhancedError.originalError = error

    console.error('API Error:', enhancedError)
    return Promise.reject(enhancedError)
  }
)

// Cached API request wrapper
const cachedRequest = async (method, url, config = {}, cacheDuration) => {
  const cacheKey = getCacheKey(method, url, config.params)

  // Check cache first
  const cachedResponse = getCachedResponse(cacheKey, cacheDuration)
  if (cachedResponse) {
    return Promise.resolve(cachedResponse)
  }

  // Make actual request
  const response = await api.request({
    method,
    url,
    ...config
  })

  // Cache successful responses
  if (response && !response.error) {
    setCachedResponse(cacheKey, response)
  }

  return response
}

// Signal API endpoints
export const signalApi = {
  // Get all signals
  getSignals() {
    return api.get('/signals')
  },

  // Get signal by ID
  getSignal(id) {
    return api.get(`/signals/${id}`)
  },

  // Create new signal
  createSignal(signalData) {
    return api.post('/signals', signalData)
  },

  // Update signal
  updateSignal(id, signalData) {
    return api.put(`/signals/${id}`, signalData)
  },

  // Delete signal
  deleteSignal(id) {
    return api.delete(`/signals/${id}`)
  },

  // Get signal statistics
  getStatistics() {
    return api.get('/signals/statistics')
  },

  // Get signal analysis
  getAnalysis(id) {
    return api.get(`/signals/${id}/analysis`)
  }
}

/**
 * Game API endpoints with caching
 *
 * All methods return a Promise that resolves to the response data.
 * Response structure: { data, meta, filters, pagination, success }
 *
 * Caching strategy:
 * - Game lists and details: 5 minutes
 * - Statistics and result types: 2 minutes
 * - Recent games: 30 seconds
 * - Search results: 1 minute
 *
 * @example
 * // Basic usage
 * const games = await gameApi.getGames({ page: 1, limit: 20 })
 * const game = await gameApi.getGame('round_123')
 * const stats = await gameApi.getGameStats({ startDate: '2023-01-01', endDate: '2023-01-31' })
 *
 * // With error handling
 * try {
 *   const games = await gameApi.getGames()
 *   console.log('Games:', games.data)
 *   console.log('Pagination:', games.pagination)
 * } catch (error) {
 *   console.error('Error fetching games:', error.message)
 *   console.error('Status:', error.status)
 * }
 */
export const gameApi = {
  /**
   * Get paginated list of games with filtering options
   * @param {Object} params - Query parameters
   * @param {string} [params.merchant_code] - Filter by merchant code
   * @param {string} [params.hall] - Filter by hall
   * @param {string} [params.table_no] - Filter by table number
   * @param {string} [params.result] - Filter by game result (Banker Win/Player Win/Tie)
   * @param {boolean} [params.has_error] - Filter by error status
   * @param {string} [params.startDate] - Filter from date (ISO string)
   * @param {string} [params.endDate] - Filter to date (ISO string)
   * @param {number} [params.page=1] - Page number
   * @param {number} [params.limit=20] - Items per page (max 100)
   * @param {string} [params.sortBy=start_time] - Sort field
   * @param {string} [params.sortOrder=desc] - Sort order (asc/desc)
   * @returns {Promise<{data: Array, meta: Object, pagination: Object}>}
   */
  getGames(params = {}) {
    return cachedRequest('GET', '/games', { params }, CACHE_DURATION.default)
  },

  /**
   * Get complete game information by round ID
   * @param {string} roundId - Game round ID
   * @returns {Promise<{data: Object}>} Complete game information including log, result, state history, and API monitor data
   */
  getGame(roundId) {
    return cachedRequest('GET', `/games/${roundId}`, {}, CACHE_DURATION.default)
  },

  /**
   * Get game statistics for dashboard and reporting
   * @param {Object} [dateRange] - Date range options
   * @param {string} [dateRange.startDate] - Start date (ISO string)
   * @param {string} [dateRange.endDate] - End date (ISO string)
   * @returns {Promise<{data: Object}>} Comprehensive game statistics
   */
  getGameStats(dateRange = {}) {
    return cachedRequest('GET', '/games/stats', { params: dateRange }, CACHE_DURATION.stats)
  },

  /**
   * Get all result types with statistics
   * @param {Object} [filters] - Filter options
   * @param {string} [filters.merchant_code] - Filter by merchant code
   * @param {string} [filters.hall] - Filter by hall
   * @param {string} [filters.startDate] - Filter from date (ISO string)
   * @param {string} [filters.endDate] - Filter to date (ISO string)
   * @returns {Promise<{data: Array}>} Result types with counts and percentages
   */
  getResultTypes(filters = {}) {
    return cachedRequest('GET', '/games/results/types', { params: filters }, CACHE_DURATION.stats)
  },

  /**
   * Get recent game activity
   * @param {number} [limit=10] - Number of recent games (max 50)
   * @returns {Promise<{data: Array}>} Recent games with status information
   */
  getRecentGames(limit = 10) {
    return cachedRequest('GET', '/games/recent', { params: { limit } }, CACHE_DURATION.recent)
  },

  /**
   * Search games by various criteria
   * @param {string} query - Search query
   * @param {string} [type='round_id'] - Search type (round_id, merchant_code, table)
   * @param {Object} [filters] - Additional filters
   * @param {string} [filters.merchant_code] - Filter by merchant code
   * @param {string} [filters.hall] - Filter by hall
   * @param {Object} [pagination] - Pagination options
   * @param {number} [pagination.page=1] - Page number
   * @param {number} [pagination.limit=20] - Items per page (max 100)
   * @returns {Promise<{data: Array, meta: Object}>} Search results with highlights
   */
  searchGames(query, type = 'round_id', filters = {}, pagination = {}) {
    const params = {
      query,
      type,
      ...filters,
      ...pagination
    }
    return cachedRequest('GET', '/games/search', { params }, CACHE_DURATION.search)
  },

  /**
   * Get game state history for a specific round
   * @param {string} roundId - Game round ID
   * @returns {Promise<{data: Object}>} State history with analysis including transitions, summary, and anomalies
   */
  getGameStateHistory(roundId) {
    return cachedRequest('GET', `/games/${roundId}/states`, {}, CACHE_DURATION.default)
  },

  // Legacy methods (deprecated but kept for backwards compatibility)
  // Create new game (no caching for mutations)
  createGame(gameData) {
    return api.post('/games', gameData)
  },

  // Update game (no caching for mutations)
  updateGame(id, gameData) {
    return api.put(`/games/${id}`, gameData)
  },

  // Delete game (no caching for mutations)
  deleteGame(id) {
    return api.delete(`/games/${id}`)
  },

  // Alias for backwards compatibility
  getGameStatistics(dateRange = {}) {
    return this.getGameStats(dateRange)
  },

  // Cache management utilities
  clearCache() {
    responseCache.clear()
  },

  clearGameCache(roundId = null) {
    if (roundId) {
      // Clear specific game cache
      for (const [key] of responseCache.entries()) {
        if (key.includes(`/games/${roundId}`)) {
          responseCache.delete(key)
        }
      }
    } else {
      // Clear all game-related cache
      for (const [key] of responseCache.entries()) {
        if (key.includes('/games')) {
          responseCache.delete(key)
        }
      }
    }
  }
}

// User API endpoints (for future use)
export const userApi = {
  // Login
  login(credentials) {
    return api.post('/auth/login', credentials)
  },

  // Logout
  logout() {
    return api.post('/auth/logout')
  },

  // Get current user
  getCurrentUser() {
    return api.get('/auth/me')
  }
}

export default api