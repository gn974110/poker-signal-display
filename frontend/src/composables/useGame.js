import { computed } from 'vue'
import { useGameStore } from '@/store/game'

/**
 * Composable for game state management
 * Provides reactive access to game store state and actions
 */
export function useGame() {
  const gameStore = useGameStore()

  // Reactive state
  const gameList = computed(() => gameStore.gameList)
  const filteredGames = computed(() => gameStore.filteredGames)
  const currentGame = computed(() => gameStore.currentGame)
  const currentFilters = computed(() => gameStore.currentFilters)
  const stats = computed(() => gameStore.stats)
  const pagination = computed(() => gameStore.pagination)
  const loading = computed(() => gameStore.loading)
  const errors = computed(() => gameStore.errors)
  const isLoading = computed(() => gameStore.isLoading)
  const hasErrors = computed(() => gameStore.hasErrors)

  // Convenience getters
  const activeGames = computed(() => gameStore.activeGames)
  const completedGames = computed(() => gameStore.completedGames)
  const latestGames = computed(() => gameStore.latestGames)
  const gamesByType = computed(() => gameStore.gamesByType)
  const filteredGameCount = computed(() => gameStore.filteredGameCount)
  const needsRefresh = computed(() => gameStore.needsRefresh)

  // Actions
  const fetchGameList = (filters, page) => gameStore.fetchGameList(filters, page)
  const fetchGameDetail = (gameId) => gameStore.fetchGameDetail(gameId)
  const fetchStats = () => gameStore.fetchStats()
  const updateFilters = (filters) => gameStore.updateFilters(filters)
  const clearFilters = () => gameStore.clearFilters()
  const setCurrentGame = (game) => gameStore.setCurrentGame(game)
  const clearCurrentGame = () => gameStore.clearCurrentGame()
  const addGame = (game) => gameStore.addGame(game)
  const updateGame = (gameId, gameData) => gameStore.updateGame(gameId, gameData)
  const removeGame = (gameId) => gameStore.removeGame(gameId)
  const setPagination = (page) => gameStore.setPagination(page)
  const clearError = (errorType) => gameStore.clearError(errorType)
  const clearAllErrors = () => gameStore.clearAllErrors()
  const refreshIfNeeded = () => gameStore.refreshIfNeeded()

  return {
    // State
    gameList,
    filteredGames,
    currentGame,
    currentFilters,
    stats,
    pagination,
    loading,
    errors,
    isLoading,
    hasErrors,

    // Getters
    activeGames,
    completedGames,
    latestGames,
    gamesByType,
    filteredGameCount,
    needsRefresh,

    // Actions
    fetchGameList,
    fetchGameDetail,
    fetchStats,
    updateFilters,
    clearFilters,
    setCurrentGame,
    clearCurrentGame,
    addGame,
    updateGame,
    removeGame,
    setPagination,
    clearError,
    clearAllErrors,
    refreshIfNeeded
  }
}

/**
 * Composable for game filtering
 * Provides helper functions for managing game filters
 */
export function useGameFilters() {
  const gameStore = useGameStore()

  const currentFilters = computed(() => gameStore.currentFilters)
  const filteredGames = computed(() => gameStore.filteredGames)
  const filteredGameCount = computed(() => gameStore.filteredGameCount)

  // Filter helper functions
  const setDateRangeFilter = (startDate, endDate) => {
    gameStore.updateFilters({ dateRange: [startDate, endDate] })
  }

  const setGameTypeFilter = (gameType) => {
    gameStore.updateFilters({ gameType })
  }

  const setPotRangeFilter = (minPot, maxPot) => {
    gameStore.updateFilters({ minPot, maxPot })
  }

  const setPlayerCountFilter = (playerCount) => {
    gameStore.updateFilters({ playerCount })
  }

  const setStatusFilter = (status) => {
    gameStore.updateFilters({ status })
  }

  const clearDateRangeFilter = () => {
    gameStore.updateFilters({ dateRange: null })
  }

  const clearGameTypeFilter = () => {
    gameStore.updateFilters({ gameType: null })
  }

  const clearPotRangeFilter = () => {
    gameStore.updateFilters({ minPot: null, maxPot: null })
  }

  const clearPlayerCountFilter = () => {
    gameStore.updateFilters({ playerCount: null })
  }

  const clearStatusFilter = () => {
    gameStore.updateFilters({ status: 'all' })
  }

  const hasActiveFilters = computed(() => {
    const filters = currentFilters.value
    return Object.keys(filters).some(key => {
      const value = filters[key]
      return value !== null && value !== 'all' && value !== undefined
    })
  })

  return {
    // State
    currentFilters,
    filteredGames,
    filteredGameCount,
    hasActiveFilters,

    // Actions
    setDateRangeFilter,
    setGameTypeFilter,
    setPotRangeFilter,
    setPlayerCountFilter,
    setStatusFilter,
    clearDateRangeFilter,
    clearGameTypeFilter,
    clearPotRangeFilter,
    clearPlayerCountFilter,
    clearStatusFilter,
    updateFilters: (filters) => gameStore.updateFilters(filters),
    clearFilters: () => gameStore.clearFilters()
  }
}

/**
 * Composable for game pagination
 * Provides helper functions for managing game list pagination
 */
export function useGamePagination() {
  const gameStore = useGameStore()

  const pagination = computed(() => gameStore.pagination)
  const currentPage = computed(() => gameStore.pagination.page)
  const pageSize = computed(() => gameStore.pagination.pageSize)
  const total = computed(() => gameStore.pagination.total)
  const totalPages = computed(() => gameStore.pagination.totalPages)

  const hasNextPage = computed(() => currentPage.value < totalPages.value)
  const hasPrevPage = computed(() => currentPage.value > 1)

  const goToPage = async (page) => {
    if (page >= 1 && page <= totalPages.value && page !== currentPage.value) {
      gameStore.setPagination(page)
      await gameStore.fetchGameList(gameStore.currentFilters, page)
    }
  }

  const nextPage = async () => {
    if (hasNextPage.value) {
      await goToPage(currentPage.value + 1)
    }
  }

  const prevPage = async () => {
    if (hasPrevPage.value) {
      await goToPage(currentPage.value - 1)
    }
  }

  const firstPage = async () => {
    if (currentPage.value !== 1) {
      await goToPage(1)
    }
  }

  const lastPage = async () => {
    if (currentPage.value !== totalPages.value) {
      await goToPage(totalPages.value)
    }
  }

  return {
    // State
    pagination,
    currentPage,
    pageSize,
    total,
    totalPages,
    hasNextPage,
    hasPrevPage,

    // Actions
    goToPage,
    nextPage,
    prevPage,
    firstPage,
    lastPage
  }
}

/**
 * Composable for game statistics
 * Provides helper functions for accessing and formatting game statistics
 */
export function useGameStats() {
  const gameStore = useGameStore()

  const stats = computed(() => gameStore.stats)
  const loading = computed(() => gameStore.loading.stats)
  const error = computed(() => gameStore.errors.stats)

  // Formatted statistics
  const totalGames = computed(() => stats.value.totalGames || 0)
  const totalPot = computed(() => stats.value.totalPot || 0)
  const averagePot = computed(() => Math.round(stats.value.averagePot || 0))
  const winRate = computed(() => Math.round((stats.value.winRate || 0) * 100) / 100)
  const gamesByType = computed(() => stats.value.gamesByType || {})
  const gamesOverTime = computed(() => stats.value.gamesOverTime || [])

  // Helper functions for formatting
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatPercentage = (value) => {
    return `${value.toFixed(1)}%`
  }

  const formatNumber = (number) => {
    return new Intl.NumberFormat('en-US').format(number)
  }

  // Computed formatted values
  const formattedTotalPot = computed(() => formatCurrency(totalPot.value))
  const formattedAveragePot = computed(() => formatCurrency(averagePot.value))
  const formattedWinRate = computed(() => formatPercentage(winRate.value))
  const formattedTotalGames = computed(() => formatNumber(totalGames.value))

  const fetchStats = () => gameStore.fetchStats()
  const clearStatsError = () => gameStore.clearError('stats')

  return {
    // Raw state
    stats,
    loading,
    error,

    // Formatted values
    totalGames,
    totalPot,
    averagePot,
    winRate,
    gamesByType,
    gamesOverTime,
    formattedTotalPot,
    formattedAveragePot,
    formattedWinRate,
    formattedTotalGames,

    // Actions
    fetchStats,
    clearStatsError,

    // Utilities
    formatCurrency,
    formatPercentage,
    formatNumber
  }
}