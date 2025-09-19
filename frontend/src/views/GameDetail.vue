<template>
  <Layout @refresh="handleRefresh">
    <div class="game-detail-container">
      <!-- 遊戲基本信息 -->
      <el-row :gutter="20">
        <el-col :span="24">
          <el-card class="game-info-card">
            <template #header>
              <div class="card-header">
                <span>遊戲詳情 - {{ getGameTypeText(gameDetail.gameType) || '載入中...' }}</span>
                <el-space>
                  <el-tag :type="getStatusType(gameDetail.status)" size="large" v-if="gameDetail.status">
                    {{ getStatusText(gameDetail.status) }}
                  </el-tag>
                  <el-button type="info" size="small" @click="handleRefresh" :loading="gameStore.loading.gameDetail">
                    <el-icon><Refresh /></el-icon>
                    刷新
                  </el-button>
                  <el-button type="primary" size="small" @click="exportGameData" :disabled="!gameDetail.id">
                    <el-icon><Download /></el-icon>
                    匯出數據
                  </el-button>
                </el-space>
              </div>
            </template>
            <div v-if="gameStore.errors.gameDetail" style="margin-bottom: 16px">
              <el-alert
                title="載入遊戲詳情錯誤"
                :description="gameStore.errors.gameDetail"
                type="error"
                show-icon
                closable
                @close="gameStore.clearError('gameDetail')"
              />
            </div>
            <div v-loading="gameStore.loading.gameDetail">
              <el-row :gutter="20">
                <el-col :span="8">
                  <el-descriptions :column="1" border>
                    <el-descriptions-item label="遊戲ID">{{ gameDetail.id || '－' }}</el-descriptions-item>
                    <el-descriptions-item label="遊戲類型">{{ getGameTypeText(gameDetail.gameType) || '－' }}</el-descriptions-item>
                    <el-descriptions-item label="創建時間">{{ formatDate(gameDetail.createdAt) || '－' }}</el-descriptions-item>
                    <el-descriptions-item label="更新時間">{{ formatDate(gameDetail.updatedAt) || '進行中' }}</el-descriptions-item>
                  </el-descriptions>
                </el-col>
                <el-col :span="8">
                  <el-descriptions :column="1" border>
                    <el-descriptions-item label="玩家數量">{{ gameDetail.playerCount || 0 }}</el-descriptions-item>
                    <el-descriptions-item label="底池">{{ formatChips(gameDetail.totalPot) }}元</el-descriptions-item>
                    <el-descriptions-item label="狀態">{{ getStatusText(gameDetail.status) || '－' }}</el-descriptions-item>
                    <el-descriptions-item label="持續時間">{{ gameDetail.createdAt && gameDetail.updatedAt ? calculateDuration(gameDetail.createdAt, gameDetail.updatedAt) : '－' }}</el-descriptions-item>
                  </el-descriptions>
                </el-col>
                <el-col :span="8">
                  <div class="game-stats">
                    <el-statistic
                      title="信號檢測數"
                      :value="signalTypeStats.reduce((sum, stat) => sum + stat.count, 0)"
                      suffix="個"
                    />
                    <el-statistic
                      title="平均準確度"
                      :value="signalTypeStats.length > 0 ? (signalTypeStats.reduce((sum, stat) => sum + stat.accuracy, 0) / signalTypeStats.length) : 0"
                      suffix="%"
                      :precision="1"
                    />
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 玩家信息 -->
      <el-row :gutter="20" style="margin-top: 20px;">
        <el-col :span="24">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>玩家信息</span>
                <el-button type="text" @click="refreshPlayers">
                  <el-icon><Refresh /></el-icon>
                  刷新
                </el-button>
              </div>
            </template>
            <el-table :data="gameDetail.players" v-loading="loading">
              <el-table-column prop="position" label="位置" width="80" />
              <el-table-column prop="name" label="玩家名稱" />
              <el-table-column prop="chips" label="籌碼" width="120">
                <template #default="{ row }">
                  {{ formatChips(row.chips) }}
                </template>
              </el-table-column>
              <el-table-column prop="status" label="狀態" width="100">
                <template #default="{ row }">
                  <el-tag :type="getPlayerStatusType(row.status)">
                    {{ row.status }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="lastAction" label="最後動作" width="120" />
              <el-table-column prop="signalCount" label="信號數" width="100" />
              <el-table-column label="信號分析" width="150">
                <template #default="{ row }">
                  <el-button size="small" @click="viewPlayerSignals(row)">
                    查看分析
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>

      <!-- 信號監控 -->
      <el-row :gutter="20" style="margin-top: 20px;">
        <el-col :span="12">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>實時信號監控</span>
                <el-switch
                  v-model="signalMonitoring"
                  active-text="開啟"
                  inactive-text="關閉"
                  @change="toggleSignalMonitoring"
                />
              </div>
            </template>
            <div class="signal-monitor">
              <el-timeline>
                <el-timeline-item
                  v-for="signal in recentSignals"
                  :key="signal.id"
                  :timestamp="signal.timestamp"
                  :color="getSignalColor(signal.type)"
                >
                  <h4>{{ signal.type }}</h4>
                  <p>玩家: {{ signal.player }} | 信心度: {{ signal.confidence }}%</p>
                  <p>{{ signal.description }}</p>
                </el-timeline-item>
              </el-timeline>
            </div>
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>信號統計</span>
              </div>
            </template>
            <div class="signal-stats">
              <el-row :gutter="10">
                <el-col :span="12" v-for="stat in signalTypeStats" :key="stat.type">
                  <div class="stat-item">
                    <el-statistic
                      :title="stat.type"
                      :value="stat.count"
                      suffix="次"
                    />
                    <el-progress
                      :percentage="stat.accuracy"
                      :color="getAccuracyColor(stat.accuracy)"
                      :stroke-width="6"
                    />
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 遊戲記錄 -->
      <el-row :gutter="20" style="margin-top: 20px;">
        <el-col :span="24">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>遊戲記錄</span>
                <el-pagination
                  v-model:current-page="actionPage"
                  :page-size="10"
                  :total="gameActions.length"
                  layout="prev, pager, next"
                  small
                  @current-change="handleActionPageChange"
                />
              </div>
            </template>
            <el-table
              :data="paginatedActions"
              v-loading="loading"
              max-height="400"
            >
              <el-table-column prop="round" label="輪次" width="80" />
              <el-table-column prop="timestamp" label="時間" width="120" />
              <el-table-column prop="player" label="玩家" width="120" />
              <el-table-column prop="action" label="動作" width="100" />
              <el-table-column prop="amount" label="金額" width="100">
                <template #default="{ row }">
                  {{ row.amount ? formatChips(row.amount) : '-' }}
                </template>
              </el-table-column>
              <el-table-column prop="signal" label="檢測信號" width="120">
                <template #default="{ row }">
                  <el-tag v-if="row.signal" size="small" :type="getSignalTagType(row.signal)">
                    {{ row.signal }}
                  </el-tag>
                  <span v-else>-</span>
                </template>
              </el-table-column>
              <el-table-column prop="description" label="描述" />
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </Layout>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Download, Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import Layout from '@/components/Layout.vue'
import { useGameStore } from '@/store/game'

const route = useRoute()
const router = useRouter()
const gameStore = useGameStore()

const signalMonitoring = ref(false)
const actionPage = ref(1)

// Use computed property from gameStore
const gameDetail = computed(() => gameStore.currentGame || {})

const recentSignals = ref([])
const signalTypeStats = ref([])
const gameActions = ref([])

const paginatedActions = computed(() => {
  const start = (actionPage.value - 1) * 10
  const end = start + 10
  return gameActions.value.slice(start, end)
})

let signalInterval = null

const handleRefresh = async () => {
  gameStore.clearAllErrors()
  await loadGameDetail()
}

const loadGameDetail = async () => {
  try {
    const gameId = route.params.id
    console.log('Loading game detail for ID:', gameId)

    // Fetch game detail from store
    await gameStore.fetchGameDetail(gameId)

    // Load additional mock data for signals and actions
    // TODO: Replace with actual API calls when available
    loadMockSignalData()

  } catch (error) {
    console.error('Failed to load game detail:', error)
    ElMessage.error('載入遊戲詳情失敗')
  }
}

const loadMockSignalData = () => {
  // Mock signal data - replace with actual API calls
  signalTypeStats.value = [
    { type: '下注信號', count: 12, accuracy: 85 },
    { type: '棄牌信號', count: 8, accuracy: 92 },
    { type: '詐唬信號', count: 6, accuracy: 78 },
    { type: '強牌信號', count: 8, accuracy: 88 }
  ]

  recentSignals.value = [
    {
      id: 1,
      type: '下注信號',
      player: '玩家002',
      confidence: 89,
      timestamp: formatTime(new Date()),
      description: '檢測到典型的強牌下注模式'
    },
    {
      id: 2,
      type: '詐唬信號',
      player: '玩家001',
      confidence: 76,
      timestamp: formatTime(new Date(Date.now() - 60000)),
      description: '疑似詐唬行為，注意觀察'
    }
  ]

  gameActions.value = [
    {
      round: 15,
      timestamp: formatTime(new Date()),
      player: '玩家002',
      action: 'Raise',
      amount: 500,
      signal: '下注信號',
      description: '加注到500'
    },
    {
      round: 15,
      timestamp: formatTime(new Date(Date.now() - 30000)),
      player: '玩家001',
      action: 'Call',
      amount: 200,
      signal: null,
      description: '跟注200'
    }
  ]
}

const refreshPlayers = async () => {
  try {
    await loadGameDetail()
    ElMessage.success('玩家資訊已更新')
  } catch (error) {
    ElMessage.error('更新玩家資訊失敗')
  }
}

const viewPlayerSignals = (player) => {
  // TODO: Show player signal analysis in a dialog or navigate to detailed view
  ElMessage.info(`查看 ${player.name} 的信號分析功能開發中...`)
  console.log('View signals for player:', player.name)
}

const toggleSignalMonitoring = (enabled) => {
  if (enabled) {
    signalInterval = setInterval(() => {
      // TODO: Poll for new signals from API
      console.log('Checking for new signals...')
      // Simulate adding new signals
      if (Math.random() > 0.7) {
        const newSignal = {
          id: Date.now(),
          type: ['下注信號', '棄牌信號', '詐唬信號', '強牌信號'][Math.floor(Math.random() * 4)],
          player: `玩家${Math.floor(Math.random() * 6) + 1}`,
          confidence: Math.floor(Math.random() * 30) + 70,
          timestamp: formatTime(new Date()),
          description: '實時檢測到的信號'
        }
        recentSignals.value.unshift(newSignal)
        if (recentSignals.value.length > 10) {
          recentSignals.value.pop()
        }
      }
    }, 5000)
    ElMessage.success('信號監控已開啟')
  } else {
    if (signalInterval) {
      clearInterval(signalInterval)
      signalInterval = null
    }
    ElMessage.info('信號監控已關閉')
  }
}

const exportGameData = () => {
  try {
    if (!gameDetail.value.id) {
      ElMessage.warning('沒有可匯出的遊戲數據')
      return
    }

    // Create comprehensive game report
    const reportData = {
      gameInfo: gameDetail.value,
      signals: recentSignals.value,
      signalStats: signalTypeStats.value,
      actions: gameActions.value
    }

    // Create CSV content
    const csvContent = createGameReportCSV(reportData)

    // Download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `game_${gameDetail.value.id}_report_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    ElMessage.success('遊戲數據已匯出')
  } catch (error) {
    console.error('Export failed:', error)
    ElMessage.error('匯出失敗')
  }
}

const createGameReportCSV = (data) => {
  const sections = []

  // Game info
  sections.push('遊戲基本資訊')
  sections.push('項目,內容')
  sections.push(`遊戲ID,${data.gameInfo.id}`)
  sections.push(`遊戲類型,${getGameTypeText(data.gameInfo.gameType)}`)
  sections.push(`狀態,${getStatusText(data.gameInfo.status)}`)
  sections.push(`創建時間,${formatDate(data.gameInfo.createdAt)}`)
  sections.push(`玩家數量,${data.gameInfo.playerCount}`)
  sections.push(`底池,${data.gameInfo.totalPot}`)
  sections.push('')

  // Signal statistics
  sections.push('信號統計')
  sections.push('信號類型,數量,準確度')
  data.signalStats.forEach(stat => {
    sections.push(`${stat.type},${stat.count},${stat.accuracy}%`)
  })
  sections.push('')

  // Recent signals
  sections.push('最近信號')
  sections.push('時間,類型,玩家,信心度,描述')
  data.signals.forEach(signal => {
    sections.push(`${signal.timestamp},${signal.type},${signal.player},${signal.confidence}%,${signal.description}`)
  })
  sections.push('')

  // Game actions
  sections.push('遊戲動作')
  sections.push('時間,玩家,動作,金額,信號,描述')
  data.actions.forEach(action => {
    sections.push(`${action.timestamp},${action.player},${action.action},${action.amount || ''},${action.signal || ''},${action.description}`)
  })

  return sections.join('\n')
}

const handleActionPageChange = (page) => {
  actionPage.value = page
}

// Helper functions
const getStatusType = (status) => {
  const types = {
    'active': 'success',
    'completed': 'info',
    'paused': 'warning'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    'active': '進行中',
    'completed': '已完成',
    'paused': '暫停'
  }
  return texts[status] || status
}

const getGameTypeText = (type) => {
  const types = {
    'texas': '德州撲克',
    'omaha': '奧馬哈',
    'seven-card': '七張牌'
  }
  return types[type] || type
}

const getPlayerStatusType = (status) => {
  const types = {
    '等待': 'info',
    '行動中': 'warning',
    '棄牌': 'danger',
    '全押': 'success'
  }
  return types[status] || 'info'
}

const getSignalColor = (type) => {
  const colors = {
    '下注信號': '#409eff',
    '棄牌信號': '#f56c6c',
    '詐唬信號': '#e6a23c',
    '強牌信號': '#67c23a'
  }
  return colors[type] || '#909399'
}

const getSignalTagType = (signal) => {
  const types = {
    '下注信號': 'primary',
    '棄牌信號': 'danger',
    '詐唬信號': 'warning',
    '強牌信號': 'success'
  }
  return types[signal] || 'info'
}

const getAccuracyColor = (accuracy) => {
  if (accuracy >= 90) return '#67c23a'
  if (accuracy >= 80) return '#e6a23c'
  return '#f56c6c'
}

const formatChips = (amount) => {
  if (!amount) return '0'
  return new Intl.NumberFormat('zh-TW').format(amount)
}

const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleString('zh-TW')
}

const formatTime = (date) => {
  return date.toLocaleTimeString('zh-TW', { hour12: false })
}

const calculateDuration = (startTime, endTime) => {
  if (!startTime || !endTime) return ''

  const start = new Date(startTime)
  const end = new Date(endTime)
  const diffMs = end - start
  const diffMins = Math.floor(diffMs / 60000)

  const hours = Math.floor(diffMins / 60)
  const minutes = diffMins % 60

  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
}

// Watch for route changes to load different game details
watch(() => route.params.id, (newId) => {
  if (newId) {
    loadGameDetail()
  }
}, { immediate: false })

onMounted(() => {
  loadGameDetail()
})

onUnmounted(() => {
  if (signalInterval) {
    clearInterval(signalInterval)
  }
})
</script>

<style scoped>
.game-detail-container {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.game-stats {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.signal-monitor {
  max-height: 400px;
  overflow-y: auto;
}

.signal-stats .stat-item {
  margin-bottom: 20px;
}

.el-timeline {
  padding-left: 20px;
}
</style>