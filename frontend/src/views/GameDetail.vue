<template>
  <Layout @refresh="handleRefresh">
    <div class="game-detail-container">
      <!-- 遊戲基本信息 -->
      <el-row :gutter="20">
        <el-col :span="24">
          <el-card class="game-info-card">
            <template #header>
              <div class="card-header">
                <span>遊戲詳情 - {{ gameDetail.title }}</span>
                <el-space>
                  <el-tag :type="getStatusType(gameDetail.status)" size="large">
                    {{ getStatusText(gameDetail.status) }}
                  </el-tag>
                  <el-button type="primary" size="small" @click="exportGameData">
                    <el-icon><Download /></el-icon>
                    匯出數據
                  </el-button>
                </el-space>
              </div>
            </template>
            <el-row :gutter="20">
              <el-col :span="8">
                <el-descriptions :column="1" border>
                  <el-descriptions-item label="遊戲ID">{{ gameDetail.id }}</el-descriptions-item>
                  <el-descriptions-item label="遊戲類型">{{ gameDetail.gameType }}</el-descriptions-item>
                  <el-descriptions-item label="開始時間">{{ gameDetail.startTime }}</el-descriptions-item>
                  <el-descriptions-item label="結束時間">{{ gameDetail.endTime || '進行中' }}</el-descriptions-item>
                </el-descriptions>
              </el-col>
              <el-col :span="8">
                <el-descriptions :column="1" border>
                  <el-descriptions-item label="玩家數量">{{ gameDetail.playerCount }}</el-descriptions-item>
                  <el-descriptions-item label="當前輪次">{{ gameDetail.currentRound }}</el-descriptions-item>
                  <el-descriptions-item label="底池">{{ gameDetail.pot }}</el-descriptions-item>
                  <el-descriptions-item label="大盲注">{{ gameDetail.bigBlind }}</el-descriptions-item>
                </el-descriptions>
              </el-col>
              <el-col :span="8">
                <div class="game-stats">
                  <el-statistic
                    title="信號檢測數"
                    :value="gameDetail.signalCount"
                    suffix="個"
                  />
                  <el-statistic
                    title="準確度"
                    :value="gameDetail.accuracy"
                    suffix="%"
                    :precision="1"
                  />
                </div>
              </el-col>
            </el-row>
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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Download, Refresh } from '@element-plus/icons-vue'
import Layout from '@/components/Layout.vue'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const signalMonitoring = ref(false)
const actionPage = ref(1)

const gameDetail = ref({
  id: '',
  title: '',
  gameType: '',
  status: '',
  startTime: '',
  endTime: '',
  currentRound: 0,
  pot: 0,
  bigBlind: 0,
  playerCount: 0,
  signalCount: 0,
  accuracy: 0,
  players: []
})

const recentSignals = ref([])
const signalTypeStats = ref([])
const gameActions = ref([])

const paginatedActions = computed(() => {
  const start = (actionPage.value - 1) * 10
  const end = start + 10
  return gameActions.value.slice(start, end)
})

let signalInterval = null

const handleRefresh = () => {
  loadGameDetail()
}

const loadGameDetail = async () => {
  loading.value = true
  try {
    const gameId = route.params.id
    console.log('Loading game detail for ID:', gameId)

    // TODO: Implement actual API call
    // Mock data for now
    gameDetail.value = {
      id: gameId,
      title: `德州撲克 - 桌${gameId.slice(-1)}`,
      gameType: '德州撲克',
      status: 'active',
      startTime: '2025-09-19 14:30:00',
      endTime: '',
      currentRound: 15,
      pot: 2500,
      bigBlind: 100,
      playerCount: 6,
      signalCount: 34,
      accuracy: 87.5,
      players: [
        {
          position: 1,
          name: '玩家001',
          chips: 15000,
          status: '等待',
          lastAction: 'Call',
          signalCount: 8
        },
        {
          position: 2,
          name: '玩家002',
          chips: 12500,
          status: '行動中',
          lastAction: 'Raise',
          signalCount: 6
        }
      ]
    }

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
        timestamp: '16:45:23',
        description: '檢測到典型的強牌下注模式'
      },
      {
        id: 2,
        type: '詐唬信號',
        player: '玩家001',
        confidence: 76,
        timestamp: '16:44:15',
        description: '疑似詐唬行為，注意觀察'
      }
    ]

    gameActions.value = [
      {
        round: 15,
        timestamp: '16:45:23',
        player: '玩家002',
        action: 'Raise',
        amount: 500,
        signal: '下注信號',
        description: '加注到500'
      },
      {
        round: 15,
        timestamp: '16:44:58',
        player: '玩家001',
        action: 'Call',
        amount: 200,
        signal: null,
        description: '跟注200'
      }
    ]
  } catch (error) {
    console.error('Failed to load game detail:', error)
  } finally {
    loading.value = false
  }
}

const refreshPlayers = () => {
  // TODO: Refresh player data
  console.log('Refreshing player data')
}

const viewPlayerSignals = (player) => {
  // TODO: Show player signal analysis
  console.log('View signals for player:', player.name)
}

const toggleSignalMonitoring = (enabled) => {
  if (enabled) {
    signalInterval = setInterval(() => {
      // TODO: Poll for new signals
      console.log('Checking for new signals...')
    }, 5000)
  } else {
    if (signalInterval) {
      clearInterval(signalInterval)
      signalInterval = null
    }
  }
}

const exportGameData = () => {
  // TODO: Implement export functionality
  console.log('Export game data')
}

const handleActionPageChange = (page) => {
  actionPage.value = page
}

// Helper functions
const getStatusType = (status) => {
  const types = {
    'active': 'success',
    'finished': 'info',
    'paused': 'warning'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    'active': '進行中',
    'finished': '已結束',
    'paused': '暫停'
  }
  return texts[status] || status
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
  return new Intl.NumberFormat('zh-TW').format(amount)
}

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