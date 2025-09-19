import axios from 'axios'

// Create axios instance with base configuration
const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('auth_token')
      // Redirect to login if needed
    }
    return Promise.reject(error)
  }
)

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

// Game API endpoints
export const gameApi = {
  // Get all games with optional filters and pagination
  getGames(params = {}) {
    return api.get('/games', { params })
  },

  // Get game by ID
  getGame(id) {
    return api.get(`/games/${id}`)
  },

  // Create new game
  createGame(gameData) {
    return api.post('/games', gameData)
  },

  // Update game
  updateGame(id, gameData) {
    return api.put(`/games/${id}`, gameData)
  },

  // Delete game
  deleteGame(id) {
    return api.delete(`/games/${id}`)
  },

  // Get game statistics
  getGameStatistics() {
    return api.get('/games/statistics')
  },

  // Search games
  searchGames(query, filters = {}) {
    return api.get('/games/search', {
      params: { q: query, ...filters }
    })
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