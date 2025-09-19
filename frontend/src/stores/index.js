import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// 用戶狀態管理
export const useUserStore = defineStore('user', () => {
  // 狀態
  const user = ref(null)
  const token = ref(localStorage.getItem('token') || '')
  const isAuthenticated = ref(false)

  // 計算屬性
  const userName = computed(() => {
    return user.value?.name || '未登入用戶'
  })

  const userRole = computed(() => {
    return user.value?.role || 'guest'
  })

  // 動作
  function setUser(userData) {
    user.value = userData
    isAuthenticated.value = true
  }

  function setToken(tokenValue) {
    token.value = tokenValue
    localStorage.setItem('token', tokenValue)
  }

  function logout() {
    user.value = null
    token.value = ''
    isAuthenticated.value = false
    localStorage.removeItem('token')
  }

  function clearUserData() {
    logout()
  }

  return {
    // 狀態
    user,
    token,
    isAuthenticated,
    // 計算屬性
    userName,
    userRole,
    // 動作
    setUser,
    setToken,
    logout,
    clearUserData
  }
})

// 應用狀態管理
export const useAppStore = defineStore('app', () => {
  // 狀態
  const loading = ref(false)
  const darkMode = ref(false)
  const sidebarCollapsed = ref(false)
  const breadcrumbs = ref([])

  // 語言設置
  const language = ref('zh-TW')

  // 動作
  function setLoading(status) {
    loading.value = status
  }

  function toggleDarkMode() {
    darkMode.value = !darkMode.value
    // 這裡可以添加主題切換邏輯
    document.documentElement.classList.toggle('dark', darkMode.value)
  }

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function setBreadcrumbs(items) {
    breadcrumbs.value = items
  }

  function setLanguage(lang) {
    language.value = lang
  }

  return {
    // 狀態
    loading,
    darkMode,
    sidebarCollapsed,
    breadcrumbs,
    language,
    // 動作
    setLoading,
    toggleDarkMode,
    toggleSidebar,
    setBreadcrumbs,
    setLanguage
  }
})

// 撲克遊戲狀態管理
export const usePokerStore = defineStore('poker', () => {
  // 狀態
  const currentGame = ref(null)
  const gameHistory = ref([])
  const signals = ref([])
  const gameStats = ref({
    totalGames: 0,
    winRate: 0,
    totalWinnings: 0
  })

  // 動作
  function setCurrentGame(game) {
    currentGame.value = game
  }

  function addGameToHistory(game) {
    gameHistory.value.unshift(game)
    // 限制歷史記錄最多100條
    if (gameHistory.value.length > 100) {
      gameHistory.value = gameHistory.value.slice(0, 100)
    }
  }

  function setSignals(signalList) {
    signals.value = signalList
  }

  function addSignal(signal) {
    signals.value.push(signal)
  }

  function updateGameStats(stats) {
    gameStats.value = { ...gameStats.value, ...stats }
  }

  function clearGameData() {
    currentGame.value = null
    gameHistory.value = []
    signals.value = []
    gameStats.value = {
      totalGames: 0,
      winRate: 0,
      totalWinnings: 0
    }
  }

  return {
    // 狀態
    currentGame,
    gameHistory,
    signals,
    gameStats,
    // 動作
    setCurrentGame,
    addGameToHistory,
    setSignals,
    addSignal,
    updateGameStats,
    clearGameData
  }
})