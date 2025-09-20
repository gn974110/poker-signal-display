import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'

/**
 * 進階篩選功能的組合式函數
 * 提供篩選狀態管理、API調用、數據處理等功能
 */
export function useAdvancedFilter() {
  // 篩選狀態
  const isLoading = ref(false)
  const filterPanelCollapsed = ref(false)

  // 篩選表單數據
  const filters = reactive({
    dateRange: {
      type: 'all', // all, today, week, month, year, custom
      startDate: null,
      endDate: null
    },
    gameResults: [],
    tableTypes: [],
    playerRange: [2, 10],
    durationRange: [1, 120],
    potRange: [0, 10000],
    handCountRange: [1, 50],
    // 擴展篩選選項
    orderBy: 'createTime_desc',
    excludeIncomplete: false,
    minPotSize: null,
    maxPotSize: null
  })

  // 預設篩選值
  const defaultFilters = {
    dateRange: {
      type: 'all',
      startDate: null,
      endDate: null
    },
    gameResults: [],
    tableTypes: [],
    playerRange: [2, 10],
    durationRange: [1, 120],
    potRange: [0, 10000],
    handCountRange: [1, 50],
    orderBy: 'createTime_desc',
    excludeIncomplete: false,
    minPotSize: null,
    maxPotSize: null
  }

  // 篩選結果
  const searchResults = ref([])
  const pagination = reactive({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  })

  // 防抖搜索
  let searchTimer = null
  const searchDebounceDelay = 800

  // 計算屬性
  const hasActiveFilters = computed(() => {
    return (
      filters.dateRange.type !== 'all' ||
      filters.gameResults.length > 0 ||
      filters.tableTypes.length > 0 ||
      filters.playerRange[0] !== 2 ||
      filters.playerRange[1] !== 10 ||
      filters.durationRange[0] !== 1 ||
      filters.durationRange[1] !== 120 ||
      filters.potRange[0] !== 0 ||
      filters.potRange[1] !== 10000 ||
      filters.handCountRange[0] !== 1 ||
      filters.handCountRange[1] !== 50 ||
      filters.excludeIncomplete ||
      filters.minPotSize !== null ||
      filters.maxPotSize !== null
    )
  })

  const activeFilterCount = computed(() => {
    let count = 0

    if (filters.dateRange.type !== 'all') count++
    if (filters.gameResults.length > 0) count++
    if (filters.tableTypes.length > 0) count++
    if (filters.playerRange[0] !== 2 || filters.playerRange[1] !== 10) count++
    if (filters.durationRange[0] !== 1 || filters.durationRange[1] !== 120) count++
    if (filters.potRange[0] !== 0 || filters.potRange[1] !== 10000) count++
    if (filters.handCountRange[0] !== 1 || filters.handCountRange[1] !== 50) count++
    if (filters.excludeIncomplete) count++
    if (filters.minPotSize !== null || filters.maxPotSize !== null) count++

    return count
  })

  const activeFilters = computed(() => {
    const active = []

    if (filters.dateRange.type !== 'all') {
      active.push({
        key: 'dateRange',
        label: getDateRangeLabel(filters.dateRange),
        type: 'date'
      })
    }

    if (filters.gameResults.length > 0) {
      active.push({
        key: 'gameResults',
        label: `遊戲結果: ${filters.gameResults.length}項`,
        type: 'multiple',
        count: filters.gameResults.length
      })
    }

    if (filters.tableTypes.length > 0) {
      active.push({
        key: 'tableTypes',
        label: `桌台類型: ${filters.tableTypes.length}項`,
        type: 'multiple',
        count: filters.tableTypes.length
      })
    }

    if (filters.playerRange[0] !== 2 || filters.playerRange[1] !== 10) {
      active.push({
        key: 'playerRange',
        label: `玩家: ${filters.playerRange[0]}-${filters.playerRange[1]}人`,
        type: 'range'
      })
    }

    if (filters.durationRange[0] !== 1 || filters.durationRange[1] !== 120) {
      active.push({
        key: 'durationRange',
        label: `時長: ${filters.durationRange[0]}-${filters.durationRange[1]}分鐘`,
        type: 'range'
      })
    }

    if (filters.potRange[0] !== 0 || filters.potRange[1] !== 10000) {
      active.push({
        key: 'potRange',
        label: `底池: ${formatCurrency(filters.potRange[0])}-${formatCurrency(filters.potRange[1])}`,
        type: 'range'
      })
    }

    if (filters.handCountRange[0] !== 1 || filters.handCountRange[1] !== 50) {
      active.push({
        key: 'handCountRange',
        label: `手牌: ${filters.handCountRange[0]}-${filters.handCountRange[1]}手`,
        type: 'range'
      })
    }

    if (filters.excludeIncomplete) {
      active.push({
        key: 'excludeIncomplete',
        label: '排除未完成遊戲',
        type: 'single'
      })
    }

    return active
  })

  // API 查詢參數構建
  const buildApiParams = () => {
    const params = {
      page: pagination.page,
      limit: pagination.limit,
      orderBy: filters.orderBy
    }

    // 日期範圍
    if (filters.dateRange.startDate && filters.dateRange.endDate) {
      params.startTime = filters.dateRange.startDate
      params.endTime = filters.dateRange.endDate
    }

    // 遊戲結果
    if (filters.gameResults.length > 0) {
      params.gameResults = filters.gameResults.join(',')
    }

    // 桌台類型
    if (filters.tableTypes.length > 0) {
      params.tableTypes = filters.tableTypes.join(',')
    }

    // 玩家數量範圍
    if (filters.playerRange[0] !== 2 || filters.playerRange[1] !== 10) {
      params.minPlayers = filters.playerRange[0]
      params.maxPlayers = filters.playerRange[1]
    }

    // 遊戲時長範圍
    if (filters.durationRange[0] !== 1 || filters.durationRange[1] !== 120) {
      params.minDuration = filters.durationRange[0]
      params.maxDuration = filters.durationRange[1]
    }

    // 底池範圍
    if (filters.potRange[0] !== 0 || filters.potRange[1] !== 10000) {
      params.minPot = filters.potRange[0]
      params.maxPot = filters.potRange[1]
    }

    // 手牌數量範圍
    if (filters.handCountRange[0] !== 1 || filters.handCountRange[1] !== 50) {
      params.minHandCount = filters.handCountRange[0]
      params.maxHandCount = filters.handCountRange[1]
    }

    // 其他選項
    if (filters.excludeIncomplete) {
      params.excludeIncomplete = true
    }

    if (filters.minPotSize !== null) {
      params.minPotSize = filters.minPotSize
    }

    if (filters.maxPotSize !== null) {
      params.maxPotSize = filters.maxPotSize
    }

    return params
  }

  // 篩選方法
  const applyFilters = async (autoSearch = true) => {
    try {
      if (!validateFilters()) {
        return false
      }

      if (autoSearch) {
        await performSearch()
      }

      // 儲存篩選狀態到 localStorage
      saveFiltersToStorage()

      return true
    } catch (error) {
      console.error('套用篩選失敗:', error)
      ElMessage.error('套用篩選失敗，請稍後再試')
      return false
    }
  }

  const resetFilters = () => {
    Object.assign(filters, { ...defaultFilters })
    searchResults.value = []
    pagination.page = 1
    pagination.total = 0

    // 清除 localStorage 中的篩選狀態
    clearFiltersFromStorage()

    ElMessage.success('篩選條件已重置')
  }

  const removeFilter = (filterKey) => {
    switch (filterKey) {
      case 'dateRange':
        filters.dateRange = { type: 'all', startDate: null, endDate: null }
        break
      case 'gameResults':
        filters.gameResults = []
        break
      case 'tableTypes':
        filters.tableTypes = []
        break
      case 'playerRange':
        filters.playerRange = [2, 10]
        break
      case 'durationRange':
        filters.durationRange = [1, 120]
        break
      case 'potRange':
        filters.potRange = [0, 10000]
        break
      case 'handCountRange':
        filters.handCountRange = [1, 50]
        break
      case 'excludeIncomplete':
        filters.excludeIncomplete = false
        break
      default:
        console.warn('未知的篩選鍵:', filterKey)
        return
    }

    // 自動重新搜索
    debouncedSearch()
  }

  // 搜索方法
  const performSearch = async () => {
    isLoading.value = true

    try {
      const params = buildApiParams()

      // 這裡應該調用實際的 API，目前使用模擬數據
      const response = await mockApiSearch(params)

      if (response.success) {
        searchResults.value = response.data
        pagination.total = response.pagination.total
        pagination.totalPages = response.pagination.totalPages

        return response
      } else {
        throw new Error(response.error?.message || '搜索失敗')
      }
    } catch (error) {
      console.error('搜索錯誤:', error)
      ElMessage.error(`搜索失敗：${error.message}`)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 防抖搜索
  const debouncedSearch = () => {
    if (searchTimer) {
      clearTimeout(searchTimer)
    }

    searchTimer = setTimeout(() => {
      performSearch()
    }, searchDebounceDelay)
  }

  // 分頁方法
  const handlePageChange = async (page) => {
    pagination.page = page
    await performSearch()
  }

  const handleSizeChange = async (size) => {
    pagination.limit = size
    pagination.page = 1
    await performSearch()
  }

  // 驗證方法
  const validateFilters = () => {
    // 日期範圍驗證
    if (filters.dateRange.type === 'custom') {
      if (!filters.dateRange.startDate || !filters.dateRange.endDate) {
        ElMessage.warning('請設定完整的自訂日期範圍')
        return false
      }

      const start = new Date(filters.dateRange.startDate)
      const end = new Date(filters.dateRange.endDate)

      if (start > end) {
        ElMessage.warning('開始日期不能晚於結束日期')
        return false
      }

      // 檢查日期範圍是否過大
      const diffDays = Math.abs(end - start) / (1000 * 60 * 60 * 24)
      if (diffDays > 365) {
        ElMessage.warning('日期範圍不能超過365天')
        return false
      }
    }

    // 數值範圍驗證
    if (filters.playerRange[0] > filters.playerRange[1]) {
      ElMessage.warning('玩家數量範圍設定錯誤')
      return false
    }

    if (filters.durationRange[0] > filters.durationRange[1]) {
      ElMessage.warning('遊戲時長範圍設定錯誤')
      return false
    }

    if (filters.potRange[0] > filters.potRange[1]) {
      ElMessage.warning('底池範圍設定錯誤')
      return false
    }

    if (filters.handCountRange[0] > filters.handCountRange[1]) {
      ElMessage.warning('手牌數量範圍設定錯誤')
      return false
    }

    return true
  }

  // 載入預設篩選
  const loadPreset = (preset) => {
    Object.assign(filters, preset.filters)
    ElMessage.success(`已載入預設篩選：${preset.name}`)
    debouncedSearch()
  }

  // 儲存/載入篩選狀態
  const saveFiltersToStorage = () => {
    try {
      localStorage.setItem('advanced_filters', JSON.stringify(filters))
    } catch (error) {
      console.error('儲存篩選狀態失敗:', error)
    }
  }

  const loadFiltersFromStorage = () => {
    try {
      const saved = localStorage.getItem('advanced_filters')
      if (saved) {
        const savedFilters = JSON.parse(saved)
        Object.assign(filters, savedFilters)
        return true
      }
    } catch (error) {
      console.error('載入篩選狀態失敗:', error)
    }
    return false
  }

  const clearFiltersFromStorage = () => {
    try {
      localStorage.removeItem('advanced_filters')
    } catch (error) {
      console.error('清除篩選狀態失敗:', error)
    }
  }

  // 工具方法
  const getDateRangeLabel = (dateRange) => {
    const labels = {
      all: '全部',
      today: '今天',
      week: '本週',
      month: '本月',
      year: '今年',
      custom: '自訂範圍'
    }
    return labels[dateRange.type] || '日期範圍'
  }

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('zh-TW', {
      style: 'currency',
      currency: 'TWD',
      minimumFractionDigits: 0
    }).format(value)
  }

  // 模擬 API 調用（在實際項目中應該替換為真實的 API 調用）
  const mockApiSearch = async (params) => {
    await new Promise(resolve => setTimeout(resolve, 800))

    // 模擬篩選邏輯
    const allData = [
      {
        roundId: 'B240920001',
        createTime: '2024-09-20 14:30:15',
        result: 'BANKER',
        bankerScore: 8,
        playerScore: 6,
        tableType: 'STANDARD',
        playerCount: 4,
        duration: 25,
        potSize: 1500
      },
      {
        roundId: 'B240920002',
        createTime: '2024-09-20 14:35:22',
        result: 'PLAYER',
        bankerScore: 5,
        playerScore: 7,
        tableType: 'VIP',
        playerCount: 6,
        duration: 35,
        potSize: 8000
      },
      {
        roundId: 'B240920003',
        createTime: '2024-09-20 14:40:18',
        result: 'TIE',
        bankerScore: 9,
        playerScore: 9,
        tableType: 'PRIVATE',
        playerCount: 3,
        duration: 18,
        potSize: 3200
      }
    ]

    return {
      success: true,
      data: allData,
      pagination: {
        page: params.page || 1,
        limit: params.limit || 20,
        total: allData.length,
        totalPages: Math.ceil(allData.length / (params.limit || 20))
      }
    }
  }

  // 監聽篩選變化
  watch(filters, () => {
    debouncedSearch()
  }, { deep: true })

  return {
    // 狀態
    isLoading,
    filterPanelCollapsed,
    filters,
    searchResults,
    pagination,

    // 計算屬性
    hasActiveFilters,
    activeFilterCount,
    activeFilters,

    // 方法
    applyFilters,
    resetFilters,
    removeFilter,
    performSearch,
    debouncedSearch,
    handlePageChange,
    handleSizeChange,
    validateFilters,
    loadPreset,
    saveFiltersToStorage,
    loadFiltersFromStorage,
    clearFiltersFromStorage,

    // 工具方法
    getDateRangeLabel,
    formatCurrency,
    buildApiParams
  }
}