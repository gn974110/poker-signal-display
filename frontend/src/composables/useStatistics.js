import { ref, reactive, computed } from 'vue'
import axios from 'axios'

// 共享狀態
const state = reactive({
  // 載入狀態
  loading: {
    handTypes: false,
    searchHistory: false,
    popularHands: false,
    timeTrends: false
  },

  // 錯誤狀態
  errors: {
    handTypes: null,
    searchHistory: null,
    popularHands: null,
    timeTrends: null
  },

  // 統計數據
  data: {
    handTypes: null,
    searchHistory: null,
    popularHands: null,
    timeTrends: null
  },

  // 篩選條件
  filters: {
    timeRange: '7d', // 7d, 30d, 90d, 1y
    dateFrom: null,
    dateTo: null,
    gameType: 'all', // all, baccarat, blackjack, poker
    tableType: 'all'  // all, vip, regular
  }
})

/**
 * 使用統計功能的組合式函數
 */
export function useStatistics() {

  // API 基礎路徑
  const API_BASE = '/api/statistics'

  // 計算屬性
  const isLoading = computed(() => {
    return Object.values(state.loading).some(loading => loading)
  })

  const hasErrors = computed(() => {
    return Object.values(state.errors).some(error => error !== null)
  })

  const totalSearches = computed(() => {
    if (!state.data.searchHistory?.data) return 0
    return state.data.searchHistory.data.reduce((sum, item) => sum + item.count, 0)
  })

  const popularHandsCount = computed(() => {
    return state.data.popularHands?.data?.length || 0
  })

  /**
   * 獲取牌型分布統計
   */
  const fetchHandTypesDistribution = async () => {
    state.loading.handTypes = true
    state.errors.handTypes = null

    try {
      const params = {
        timeRange: state.filters.timeRange,
        gameType: state.filters.gameType,
        tableType: state.filters.tableType
      }

      if (state.filters.dateFrom && state.filters.dateTo) {
        params.dateFrom = state.filters.dateFrom
        params.dateTo = state.filters.dateTo
      }

      const response = await axios.get(`${API_BASE}/hand-types`, { params })
      state.data.handTypes = response.data

      return response.data
    } catch (error) {
      const errorMessage = error.response?.data?.message || '獲取牌型分布統計失敗'
      state.errors.handTypes = errorMessage
      console.error('Error fetching hand types distribution:', error)
      throw new Error(errorMessage)
    } finally {
      state.loading.handTypes = false
    }
  }

  /**
   * 獲取搜尋歷史統計
   */
  const fetchSearchHistory = async () => {
    state.loading.searchHistory = true
    state.errors.searchHistory = null

    try {
      const params = {
        timeRange: state.filters.timeRange
      }

      if (state.filters.dateFrom && state.filters.dateTo) {
        params.dateFrom = state.filters.dateFrom
        params.dateTo = state.filters.dateTo
      }

      const response = await axios.get(`${API_BASE}/search-history`, { params })
      state.data.searchHistory = response.data

      return response.data
    } catch (error) {
      const errorMessage = error.response?.data?.message || '獲取搜尋歷史統計失敗'
      state.errors.searchHistory = errorMessage
      console.error('Error fetching search history:', error)
      throw new Error(errorMessage)
    } finally {
      state.loading.searchHistory = false
    }
  }

  /**
   * 獲取熱門牌型排行榜
   */
  const fetchPopularHands = async () => {
    state.loading.popularHands = true
    state.errors.popularHands = null

    try {
      const params = {
        timeRange: state.filters.timeRange,
        gameType: state.filters.gameType,
        limit: 20
      }

      if (state.filters.dateFrom && state.filters.dateTo) {
        params.dateFrom = state.filters.dateFrom
        params.dateTo = state.filters.dateTo
      }

      const response = await axios.get(`${API_BASE}/popular-hands`, { params })
      state.data.popularHands = response.data

      return response.data
    } catch (error) {
      const errorMessage = error.response?.data?.message || '獲取熱門牌型排行榜失敗'
      state.errors.popularHands = errorMessage
      console.error('Error fetching popular hands:', error)
      throw new Error(errorMessage)
    } finally {
      state.loading.popularHands = false
    }
  }

  /**
   * 獲取時間趨勢分析
   */
  const fetchTimeTrends = async () => {
    state.loading.timeTrends = true
    state.errors.timeTrends = null

    try {
      const params = {
        timeRange: state.filters.timeRange,
        gameType: state.filters.gameType,
        groupBy: getGroupByFromTimeRange(state.filters.timeRange)
      }

      if (state.filters.dateFrom && state.filters.dateTo) {
        params.dateFrom = state.filters.dateFrom
        params.dateTo = state.filters.dateTo
      }

      const response = await axios.get(`${API_BASE}/time-trends`, { params })
      state.data.timeTrends = response.data

      return response.data
    } catch (error) {
      const errorMessage = error.response?.data?.message || '獲取時間趨勢分析失敗'
      state.errors.timeTrends = errorMessage
      console.error('Error fetching time trends:', error)
      throw new Error(errorMessage)
    } finally {
      state.loading.timeTrends = false
    }
  }

  /**
   * 獲取所有統計數據
   */
  const fetchAllStatistics = async () => {
    try {
      await Promise.allSettled([
        fetchHandTypesDistribution(),
        fetchSearchHistory(),
        fetchPopularHands(),
        fetchTimeTrends()
      ])
    } catch (error) {
      console.error('Error fetching all statistics:', error)
    }
  }

  /**
   * 更新篩選條件
   */
  const updateFilters = (newFilters) => {
    Object.assign(state.filters, newFilters)
  }

  /**
   * 重置篩選條件
   */
  const resetFilters = () => {
    state.filters.timeRange = '7d'
    state.filters.dateFrom = null
    state.filters.dateTo = null
    state.filters.gameType = 'all'
    state.filters.tableType = 'all'
  }

  /**
   * 清除錯誤狀態
   */
  const clearErrors = () => {
    Object.keys(state.errors).forEach(key => {
      state.errors[key] = null
    })
  }

  /**
   * 清除所有數據
   */
  const clearData = () => {
    Object.keys(state.data).forEach(key => {
      state.data[key] = null
    })
  }

  /**
   * 導出統計數據
   */
  const exportStatistics = async (format = 'csv') => {
    try {
      const params = {
        format,
        timeRange: state.filters.timeRange,
        gameType: state.filters.gameType,
        tableType: state.filters.tableType
      }

      if (state.filters.dateFrom && state.filters.dateTo) {
        params.dateFrom = state.filters.dateFrom
        params.dateTo = state.filters.dateTo
      }

      const response = await axios.get(`${API_BASE}/export`, {
        params,
        responseType: 'blob'
      })

      // 創建下載連結
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url

      // 設置文件名
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-')
      const extension = format === 'csv' ? 'csv' : 'xlsx'
      link.download = `poker-statistics-${timestamp}.${extension}`

      // 觸發下載
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)

      return true
    } catch (error) {
      console.error('Error exporting statistics:', error)
      throw new Error('導出統計數據失敗')
    }
  }

  /**
   * 根據時間範圍獲取分組方式
   */
  const getGroupByFromTimeRange = (timeRange) => {
    switch (timeRange) {
      case '7d':
        return 'day'
      case '30d':
        return 'day'
      case '90d':
        return 'week'
      case '1y':
        return 'month'
      default:
        return 'day'
    }
  }

  /**
   * 格式化時間範圍標籤
   */
  const getTimeRangeLabel = (timeRange) => {
    const labels = {
      '7d': '最近 7 天',
      '30d': '最近 30 天',
      '90d': '最近 90 天',
      '1y': '最近 1 年'
    }
    return labels[timeRange] || timeRange
  }

  /**
   * 格式化遊戲類型標籤
   */
  const getGameTypeLabel = (gameType) => {
    const labels = {
      'all': '所有遊戲',
      'baccarat': '百家樂',
      'blackjack': '21點',
      'poker': '撲克'
    }
    return labels[gameType] || gameType
  }

  /**
   * 獲取統計摘要
   */
  const getStatisticsSummary = computed(() => {
    const summary = {
      totalSearches: totalSearches.value,
      popularHandsCount: popularHandsCount.value,
      timeRange: getTimeRangeLabel(state.filters.timeRange),
      gameType: getGameTypeLabel(state.filters.gameType),
      lastUpdated: new Date().toLocaleString('zh-TW')
    }

    // 如果有牌型分布數據，計算總遊戲場次
    if (state.data.handTypes?.data) {
      summary.totalGames = state.data.handTypes.data.reduce((sum, item) => sum + item.count, 0)
    }

    return summary
  })

  return {
    // 狀態
    loading: state.loading,
    errors: state.errors,
    data: state.data,
    filters: state.filters,

    // 計算屬性
    isLoading,
    hasErrors,
    totalSearches,
    popularHandsCount,
    getStatisticsSummary,

    // 方法
    fetchHandTypesDistribution,
    fetchSearchHistory,
    fetchPopularHands,
    fetchTimeTrends,
    fetchAllStatistics,
    updateFilters,
    resetFilters,
    clearErrors,
    clearData,
    exportStatistics,
    getTimeRangeLabel,
    getGameTypeLabel
  }
}

export default useStatistics