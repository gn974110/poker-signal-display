import { defineStore } from 'pinia'
import { gameApi } from '@/services/api'

export const useGameStore = defineStore('game', {
  state: () => ({
    // Current filters for game search/filtering
    currentFilters: {
      dateRange: null,
      gameType: null,
      minPot: null,
      maxPot: null,
      playerCount: null,
      status: 'all'
    },

    // List of games
    gameList: [],

    // Currently selected/viewed game
    currentGame: null,

    // Game statistics data
    stats: {
      totalGames: 0,
      totalPot: 0,
      averagePot: 0,
      winRate: 0,
      gamesByType: {},
      gamesOverTime: []
    },

    // Loading states for different operations
    loading: {
      games: false,
      gameDetail: false,
      stats: false
    },

    // Error states
    errors: {
      games: null,
      gameDetail: null,
      stats: null
    },

    // Pagination for game list
    pagination: {
      page: 1,
      pageSize: 20,
      total: 0,
      totalPages: 0
    },

    // Last updated timestamps
    lastUpdated: {
      games: null,
      stats: null
    }
  }),

  getters: {
    // Filtered games based on current filters
    filteredGames: (state) => {
      if (!state.currentFilters || Object.keys(state.currentFilters).every(key =>
        !state.currentFilters[key] || state.currentFilters[key] === 'all'
      )) {
        return state.gameList
      }

      return state.gameList.filter(game => {
        const filters = state.currentFilters

        // Filter by game type
        if (filters.gameType && filters.gameType !== 'all' && game.gameType !== filters.gameType) {
          return false
        }

        // Filter by pot range
        if (filters.minPot && game.totalPot < filters.minPot) {
          return false
        }
        if (filters.maxPot && game.totalPot > filters.maxPot) {
          return false
        }

        // Filter by player count
        if (filters.playerCount && game.playerCount !== filters.playerCount) {
          return false
        }

        // Filter by status
        if (filters.status && filters.status !== 'all' && game.status !== filters.status) {
          return false
        }

        // Filter by date range
        if (filters.dateRange && filters.dateRange.length === 2) {
          const gameDate = new Date(game.createdAt)
          const [startDate, endDate] = filters.dateRange
          if (gameDate < startDate || gameDate > endDate) {
            return false
          }
        }

        return true
      })
    },

    // Get games by status
    activeGames: (state) => state.gameList.filter(game => game.status === 'active'),
    completedGames: (state) => state.gameList.filter(game => game.status === 'completed'),

    // Get total count of filtered games
    filteredGameCount: (state, getters) => getters.filteredGames.length,

    // Check if any data is loading
    isLoading: (state) => Object.values(state.loading).some(loading => loading),

    // Check if there are any errors
    hasErrors: (state) => Object.values(state.errors).some(error => error !== null),

    // Get latest games (last 10)
    latestGames: (state) => {
      return [...state.gameList]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 10)
    },

    // Get games by type distribution
    gamesByType: (state) => {
      const distribution = {}
      state.gameList.forEach(game => {
        distribution[game.gameType] = (distribution[game.gameType] || 0) + 1
      })
      return distribution
    },

    // Check if data needs refresh (older than 5 minutes)
    needsRefresh: (state) => {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
      return !state.lastUpdated.games || new Date(state.lastUpdated.games) < fiveMinutesAgo
    }
  },

  actions: {
    // Fetch game list with optional filters
    async fetchGameList(filters = {}, page = 1) {
      this.loading.games = true
      this.errors.games = null

      try {
        const params = {
          page,
          pageSize: this.pagination.pageSize,
          ...filters
        }

        const response = await gameApi.getGames(params)

        this.gameList = response.data.games || response.data
        this.pagination = {
          page: response.data.page || page,
          pageSize: response.data.pageSize || this.pagination.pageSize,
          total: response.data.total || this.gameList.length,
          totalPages: response.data.totalPages || Math.ceil((response.data.total || this.gameList.length) / this.pagination.pageSize)
        }

        this.lastUpdated.games = new Date()
        return this.gameList
      } catch (error) {
        this.errors.games = error.message || 'Failed to fetch games'
        console.error('Failed to fetch game list:', error)
        throw error
      } finally {
        this.loading.games = false
      }
    },

    // Fetch specific game details
    async fetchGameDetail(gameId) {
      this.loading.gameDetail = true
      this.errors.gameDetail = null

      try {
        const response = await gameApi.getGame(gameId)
        this.currentGame = response.data

        // Update the game in the list if it exists
        const index = this.gameList.findIndex(game => game.id === gameId)
        if (index !== -1) {
          this.gameList[index] = { ...this.gameList[index], ...response.data }
        }

        return this.currentGame
      } catch (error) {
        this.errors.gameDetail = error.message || 'Failed to fetch game details'
        console.error('Failed to fetch game detail:', error)
        throw error
      } finally {
        this.loading.gameDetail = false
      }
    },

    // Fetch game statistics
    async fetchStats() {
      this.loading.stats = true
      this.errors.stats = null

      try {
        // Since gameApi doesn't have a specific stats endpoint, calculate from games
        if (this.gameList.length === 0) {
          await this.fetchGameList()
        }

        const games = this.gameList
        const totalGames = games.length
        const totalPot = games.reduce((sum, game) => sum + (game.totalPot || 0), 0)
        const averagePot = totalGames > 0 ? totalPot / totalGames : 0

        // Calculate win rate (assuming there's a winner field)
        const wonGames = games.filter(game => game.winner === 'player').length
        const winRate = totalGames > 0 ? (wonGames / totalGames) * 100 : 0

        // Games by type
        const gamesByType = {}
        games.forEach(game => {
          gamesByType[game.gameType] = (gamesByType[game.gameType] || 0) + 1
        })

        // Games over time (grouped by date)
        const gamesOverTime = this.calculateGamesOverTime(games)

        this.stats = {
          totalGames,
          totalPot,
          averagePot,
          winRate,
          gamesByType,
          gamesOverTime
        }

        this.lastUpdated.stats = new Date()
        return this.stats
      } catch (error) {
        this.errors.stats = error.message || 'Failed to fetch statistics'
        console.error('Failed to fetch stats:', error)
        throw error
      } finally {
        this.loading.stats = false
      }
    },

    // Update current filters
    updateFilters(newFilters) {
      this.currentFilters = { ...this.currentFilters, ...newFilters }
      // Reset pagination when filters change
      this.pagination.page = 1
    },

    // Clear all filters
    clearFilters() {
      this.currentFilters = {
        dateRange: null,
        gameType: null,
        minPot: null,
        maxPot: null,
        playerCount: null,
        status: 'all'
      }
      this.pagination.page = 1
    },

    // Set current game
    setCurrentGame(game) {
      this.currentGame = game
    },

    // Clear current game
    clearCurrentGame() {
      this.currentGame = null
    },

    // Add new game to list
    addGame(game) {
      this.gameList.unshift(game)
      this.pagination.total += 1
    },

    // Update existing game in list
    updateGame(gameId, gameData) {
      const index = this.gameList.findIndex(game => game.id === gameId)
      if (index !== -1) {
        this.gameList[index] = { ...this.gameList[index], ...gameData }

        // Update current game if it's the same game
        if (this.currentGame && this.currentGame.id === gameId) {
          this.currentGame = { ...this.currentGame, ...gameData }
        }
      }
    },

    // Remove game from list
    removeGame(gameId) {
      this.gameList = this.gameList.filter(game => game.id !== gameId)
      this.pagination.total = Math.max(0, this.pagination.total - 1)

      // Clear current game if it's the removed game
      if (this.currentGame && this.currentGame.id === gameId) {
        this.currentGame = null
      }
    },

    // Set pagination
    setPagination(page) {
      this.pagination.page = page
    },

    // Clear specific error
    clearError(errorType) {
      if (this.errors.hasOwnProperty(errorType)) {
        this.errors[errorType] = null
      }
    },

    // Clear all errors
    clearAllErrors() {
      Object.keys(this.errors).forEach(key => {
        this.errors[key] = null
      })
    },

    // Helper method to calculate games over time
    calculateGamesOverTime(games) {
      const groupedByDate = {}

      games.forEach(game => {
        const date = new Date(game.createdAt).toISOString().split('T')[0]
        groupedByDate[date] = (groupedByDate[date] || 0) + 1
      })

      return Object.entries(groupedByDate)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => new Date(a.date) - new Date(b.date))
    },

    // Refresh data if needed
    async refreshIfNeeded() {
      if (this.needsRefresh) {
        await this.fetchGameList(this.currentFilters, this.pagination.page)
      }
    }
  }
})