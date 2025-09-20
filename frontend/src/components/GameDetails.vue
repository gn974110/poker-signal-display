<template>
  <div class="game-details">
    <!-- 頁面標題 -->
    <div class="page-header">
      <el-page-header @back="handleBack">
        <template #content>
          <div class="header-content">
            <h2>遊戲詳情</h2>
            <div v-if="currentRoundId" class="round-info">
              <el-tag type="info" size="large">{{ currentRoundId }}</el-tag>
            </div>
          </div>
        </template>
        <template #extra>
          <div class="header-actions">
            <el-button
              :icon="autoRefresh ? 'VideoPause' : 'VideoPlay'"
              :type="autoRefresh ? 'warning' : 'primary'"
              @click="toggleAutoRefresh"
            >
              {{ autoRefresh ? '停止刷新' : '自動刷新' }}
            </el-button>
            <el-button icon="RefreshRight" @click="refreshAll">
              手動刷新
            </el-button>
          </div>
        </template>
      </el-page-header>
    </div>

    <!-- 主要內容區域 -->
    <div class="main-content">
      <!-- 沒有選中遊戲時顯示搜尋界面 -->
      <div v-if="!currentRoundId" class="search-section">
        <GameSearch
          @game-selected="handleGameSelected"
          @search-results="handleSearchResults"
        />
      </div>

      <!-- 有選中遊戲時顯示詳情 -->
      <div v-else class="details-section">
        <!-- 頂部佈局選擇 -->
        <div class="layout-controls">
          <el-radio-group v-model="layoutMode" size="small">
            <el-radio-button label="split">分頁顯示</el-radio-button>
            <el-radio-button label="combined">整合顯示</el-radio-button>
          </el-radio-group>
        </div>

        <!-- 分頁模式 -->
        <div v-if="layoutMode === 'split'" class="split-layout">
          <el-tabs v-model="activeTab" type="border-card" @tab-change="handleTabChange">
            <el-tab-pane label="遊戲結果" name="result">
              <GameResult
                :round-id="currentRoundId"
                :auto-load="true"
                @result-loaded="handleResultLoaded"
                @view-timeline="switchToTimeline"
              />
            </el-tab-pane>

            <el-tab-pane label="時間軸" name="timeline">
              <SignalTimeline
                :round-id="currentRoundId"
                :show-stats="true"
                @state-selected="handleStateSelected"
                @timeline-updated="handleTimelineUpdated"
              />
            </el-tab-pane>

            <el-tab-pane label="搜尋其他" name="search">
              <GameSearch
                :standalone="false"
                @game-selected="handleGameSelected"
                @search-results="handleSearchResults"
              />
            </el-tab-pane>
          </el-tabs>
        </div>

        <!-- 整合模式 -->
        <div v-else class="combined-layout">
          <el-row :gutter="20">
            <!-- 左側：遊戲結果 -->
            <el-col :span="showSidebar ? 16 : 24">
              <GameResult
                :round-id="currentRoundId"
                :auto-load="true"
                @result-loaded="handleResultLoaded"
                @view-timeline="focusTimeline"
              />
            </el-col>

            <!-- 右側：時間軸（可摺疊） -->
            <el-col v-if="showSidebar" :span="8">
              <div class="sidebar-content">
                <div class="sidebar-header">
                  <h4>時間軸</h4>
                  <el-button
                    size="small"
                    text
                    @click="toggleSidebar"
                  >
                    <el-icon><Close /></el-icon>
                  </el-button>
                </div>
                <SignalTimeline
                  :round-id="currentRoundId"
                  :show-stats="false"
                  :initial-view-mode="'vertical'"
                  @state-selected="handleStateSelected"
                  @timeline-updated="handleTimelineUpdated"
                />
              </div>
            </el-col>
          </el-row>

          <!-- 時間軸展開按鈕 -->
          <div v-if="!showSidebar" class="sidebar-toggle">
            <el-button
              type="primary"
              circle
              size="large"
              @click="toggleSidebar"
            >
              <el-icon><Menu /></el-icon>
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部狀態欄 -->
    <div class="status-bar">
      <el-row justify="space-between" align="middle">
        <el-col :span="12">
          <div class="status-info">
            <span v-if="lastUpdateTime" class="last-update">
              最後更新：{{ formatTime(lastUpdateTime) }}
            </span>
            <span v-if="gameStatus" class="game-status">
              狀態：{{ gameStatus }}
            </span>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="connection-status">
            <el-tag
              :type="isConnected ? 'success' : 'danger'"
              effect="plain"
              size="small"
            >
              <el-icon>
                <component :is="isConnected ? 'Connection' : 'Failed'" />
              </el-icon>
              {{ isConnected ? '已連接' : '連接中斷' }}
            </el-tag>
          </div>
        </el-col>
      </el-row>
    </div>

    <!-- 快速導航 -->
    <div v-if="recentGames.length > 0" class="quick-navigation">
      <el-card class="nav-card" shadow="hover">
        <template #header>
          <div class="nav-header">
            <h5>最近查看</h5>
            <el-button size="small" text @click="clearRecentGames">
              清除
            </el-button>
          </div>
        </template>
        <div class="recent-games">
          <el-button
            v-for="game in recentGames"
            :key="game.roundId"
            :type="game.roundId === currentRoundId ? 'primary' : 'default'"
            size="small"
            @click="handleGameSelected(game.roundId)"
          >
            {{ game.roundId }}
          </el-button>
        </div>
      </el-card>
    </div>

    <!-- 載入遮罩 -->
    <el-loading
      v-loading="globalLoading"
      element-loading-text="載入中..."
      element-loading-spinner="el-icon-loading"
      element-loading-background="rgba(0, 0, 0, 0.8)"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  VideoPlay,
  VideoPause,
  RefreshRight,
  Close,
  Menu,
  Connection,
  Failed
} from '@element-plus/icons-vue'
import { ElMessage, ElNotification } from 'element-plus'
import GameSearch from './GameSearch.vue'
import GameResult from './GameResult.vue'
import SignalTimeline from './SignalTimeline.vue'

// Props
const props = defineProps({
  // 初始遊戲局號
  initialRoundId: {
    type: String,
    default: ''
  },

  // 是否顯示返回按鈕
  showBackButton: {
    type: Boolean,
    default: true
  }
})

// Emits
const emit = defineEmits(['game-changed', 'back'])

// 路由
const router = useRouter()

// 響應式數據
const currentRoundId = ref(props.initialRoundId)
const layoutMode = ref('combined') // 'split' | 'combined'
const activeTab = ref('result')
const showSidebar = ref(true)
const autoRefresh = ref(false)
const globalLoading = ref(false)
const lastUpdateTime = ref(null)
const gameStatus = ref('')
const isConnected = ref(true)

// 遊戲數據
const gameData = ref({})
const timelineData = ref([])
const searchResults = ref([])

// 最近查看的遊戲
const recentGames = ref([])

// 自動刷新計時器
const refreshTimer = ref(null)
const connectionChecker = ref(null)

// 計算屬性
const hasCurrentGame = computed(() => !!currentRoundId.value)

// 方法
const handleBack = () => {
  if (props.showBackButton) {
    emit('back')
    if (router) {
      router.back()
    }
  }
}

const handleGameSelected = (roundId) => {
  if (roundId && roundId !== currentRoundId.value) {
    // 添加到最近查看
    addToRecentGames(roundId)

    // 更新當前遊戲
    currentRoundId.value = roundId
    emit('game-changed', roundId)

    // 重置狀態
    gameData.value = {}
    timelineData.value = []
    lastUpdateTime.value = new Date()

    // 通知用戶
    ElMessage.success(`已切換到局號：${roundId}`)

    // 如果是分頁模式，切換到結果頁
    if (layoutMode.value === 'split') {
      activeTab.value = 'result'
    }
  }
}

const handleSearchResults = (results) => {
  searchResults.value = results.results || []
  ElMessage.info(`找到 ${results.pagination?.total || 0} 筆結果`)
}

const handleResultLoaded = (result) => {
  gameData.value = { ...gameData.value, ...result }
  gameStatus.value = result.status || ''
  lastUpdateTime.value = new Date()
}

const handleTimelineUpdated = (timeline) => {
  timelineData.value = timeline
  lastUpdateTime.value = new Date()
}

const handleStateSelected = (stateInfo) => {
  ElNotification({
    title: '時間軸狀態',
    message: `已選擇：${stateInfo.item.state}`,
    type: 'info',
    duration: 3000
  })
}

const handleTabChange = (tabName) => {
  activeTab.value = tabName
}

const switchToTimeline = () => {
  if (layoutMode.value === 'split') {
    activeTab.value = 'timeline'
  } else {
    showSidebar.value = true
  }
}

const focusTimeline = () => {
  showSidebar.value = true
  // 可以添加滾動或高亮效果
}

const toggleSidebar = () => {
  showSidebar.value = !showSidebar.value
}

const toggleAutoRefresh = () => {
  autoRefresh.value = !autoRefresh.value

  if (autoRefresh.value) {
    startAutoRefresh()
    ElMessage.success('已開啟自動刷新')
  } else {
    stopAutoRefresh()
    ElMessage.info('已停止自動刷新')
  }
}

const startAutoRefresh = () => {
  if (refreshTimer.value) return

  refreshTimer.value = setInterval(() => {
    if (currentRoundId.value) {
      refreshAll(false) // 靜默刷新
    }
  }, 10000) // 10秒間隔
}

const stopAutoRefresh = () => {
  if (refreshTimer.value) {
    clearInterval(refreshTimer.value)
    refreshTimer.value = null
  }
}

const refreshAll = async (showMessage = true) => {
  if (!currentRoundId.value) return

  try {
    if (showMessage) {
      globalLoading.value = true
    }

    // 觸發所有組件刷新
    gameData.value = {}
    timelineData.value = []
    lastUpdateTime.value = new Date()

    if (showMessage) {
      ElMessage.success('資料已刷新')
    }
  } catch (error) {
    console.error('Refresh error:', error)
    if (showMessage) {
      ElMessage.error('刷新失敗')
    }
  } finally {
    if (showMessage) {
      globalLoading.value = false
    }
  }
}

const addToRecentGames = (roundId) => {
  // 移除重複項目
  const filtered = recentGames.value.filter(game => game.roundId !== roundId)

  // 添加到開頭
  recentGames.value = [
    { roundId, timestamp: new Date() },
    ...filtered
  ].slice(0, 5) // 只保留最近5個

  // 保存到本地存儲
  localStorage.setItem('poker-recent-games', JSON.stringify(recentGames.value))
}

const loadRecentGames = () => {
  try {
    const saved = localStorage.getItem('poker-recent-games')
    if (saved) {
      recentGames.value = JSON.parse(saved)
    }
  } catch (error) {
    console.error('Load recent games error:', error)
  }
}

const clearRecentGames = () => {
  recentGames.value = []
  localStorage.removeItem('poker-recent-games')
  ElMessage.success('已清除最近查看記錄')
}

const formatTime = (timestamp) => {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleTimeString('zh-TW')
}

const checkConnection = () => {
  // 模擬連接檢查
  // 實際應用中會檢查與後端的連接狀態
  isConnected.value = navigator.onLine
}

const startConnectionChecker = () => {
  connectionChecker.value = setInterval(checkConnection, 30000) // 30秒檢查一次
}

const stopConnectionChecker = () => {
  if (connectionChecker.value) {
    clearInterval(connectionChecker.value)
    connectionChecker.value = null
  }
}

// 監聽器
watch(() => props.initialRoundId, (newRoundId) => {
  if (newRoundId && newRoundId !== currentRoundId.value) {
    handleGameSelected(newRoundId)
  }
}, { immediate: true })

// 生命週期
onMounted(() => {
  loadRecentGames()
  startConnectionChecker()

  // 監聽網路狀態
  window.addEventListener('online', () => {
    isConnected.value = true
    ElMessage.success('網路連接已恢復')
  })

  window.addEventListener('offline', () => {
    isConnected.value = false
    ElMessage.warning('網路連接中斷')
  })
})

onUnmounted(() => {
  stopAutoRefresh()
  stopConnectionChecker()
})
</script>

<style scoped>
.game-details {
  min-height: 100vh;
  background: #f5f7fa;
  position: relative;
}

/* 頁面標題 */
.page-header {
  background: white;
  border-bottom: 1px solid #e4e7ed;
  padding: 16px 24px;
  margin-bottom: 20px;
}

.header-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.header-content h2 {
  margin: 0;
  color: #303133;
}

.round-info {
  display: flex;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 10px;
}

/* 主要內容 */
.main-content {
  padding: 0 24px;
  margin-bottom: 80px; /* 為狀態欄留空間 */
}

.search-section {
  max-width: 1200px;
  margin: 0 auto;
}

.details-section {
  max-width: 1400px;
  margin: 0 auto;
}

/* 佈局控制 */
.layout-controls {
  text-align: center;
  margin-bottom: 20px;
}

/* 分頁佈局 */
.split-layout {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 整合佈局 */
.combined-layout {
  position: relative;
}

.sidebar-content {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  height: fit-content;
  position: sticky;
  top: 20px;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e4e7ed;
}

.sidebar-header h4 {
  margin: 0;
  color: #303133;
}

.sidebar-toggle {
  position: fixed;
  right: 24px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 100;
}

/* 狀態欄 */
.status-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: white;
  border-top: 1px solid #e4e7ed;
  padding: 12px 24px;
  z-index: 99;
}

.status-info {
  display: flex;
  gap: 16px;
  align-items: center;
}

.last-update,
.game-status {
  font-size: 0.9em;
  color: #606266;
}

.connection-status {
  text-align: right;
}

/* 快速導航 */
.quick-navigation {
  position: fixed;
  top: 50%;
  left: 24px;
  transform: translateY(-50%);
  z-index: 98;
  max-width: 200px;
}

.nav-card {
  border-radius: 8px;
}

.nav-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.nav-header h5 {
  margin: 0;
  color: #303133;
}

.recent-games {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.recent-games .el-button {
  justify-content: flex-start;
  width: 100%;
}

/* 響應式設計 */
@media (max-width: 1200px) {
  .quick-navigation {
    display: none;
  }
}

@media (max-width: 768px) {
  .page-header {
    padding: 12px 16px;
  }

  .main-content {
    padding: 0 16px;
    margin-bottom: 120px;
  }

  .header-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .header-actions {
    width: 100%;
    justify-content: space-between;
  }

  .combined-layout .el-col {
    margin-bottom: 20px;
  }

  .sidebar-content {
    position: static;
  }

  .sidebar-toggle {
    position: fixed;
    right: 16px;
    bottom: 100px;
  }

  .status-bar {
    padding: 8px 16px;
  }

  .status-info {
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
  }

  .connection-status {
    text-align: left;
  }

  .layout-controls {
    margin-bottom: 15px;
  }
}

/* Element Plus 樣式覆蓋 */
:deep(.el-tabs__content) {
  padding: 20px;
}

:deep(.el-page-header__content) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

:deep(.el-loading-mask) {
  border-radius: 8px;
}

/* 動畫效果 */
.sidebar-content {
  transition: all 0.3s ease;
}

.sidebar-toggle .el-button {
  transition: all 0.3s ease;
}

.sidebar-toggle .el-button:hover {
  transform: scale(1.1);
}

/* 主題色彩 */
.combined-layout .el-col:first-child {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 0;
  overflow: hidden;
}

/* 滾動條樣式 */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>