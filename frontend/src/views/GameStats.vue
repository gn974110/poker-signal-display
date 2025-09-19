<template>
  <Layout @refresh="handleRefresh">
    <div class="game-stats-container">
      <el-row :gutter="20">
        <el-col :span="24">
          <el-card class="filter-card">
            <template #header>
              <div class="card-header">
                <span>統計分析</span>
                <el-space>
                  <el-button type="info" size="small" @click="handleRefresh" :loading="gameStore.loading.stats">
                    <el-icon><Refresh /></el-icon>
                    刷新
                  </el-button>
                  <el-button type="primary" size="small" @click="generateReport" :disabled="gameStore.stats.totalGames === 0">
                    <el-icon><Document /></el-icon>
                    生成報告
                  </el-button>
                </el-space>
              </div>
            </template>
            <div class="filter-content">
              <el-form :model="statsFilter" :inline="true">
                <el-form-item label="統計期間">
                  <el-select v-model="statsFilter.period" @change="loadStats">
                    <el-option label="今日" value="today" />
                    <el-option label="本週" value="week" />
                    <el-option label="本月" value="month" />
                    <el-option label="本季" value="quarter" />
                    <el-option label="自訂" value="custom" />
                  </el-select>
                </el-form-item>
                <el-form-item v-if="statsFilter.period === 'custom'" label="自訂範圍">
                  <el-date-picker
                    v-model="statsFilter.customRange"
                    type="daterange"
                    range-separator="至"
                    start-placeholder="開始日期"
                    end-placeholder="結束日期"
                    value-format="YYYY-MM-DD"
                    @change="loadStats"
                  />
                </el-form-item>
                <el-form-item label="遊戲類型">
                  <el-select v-model="statsFilter.gameType" @change="loadStats">
                    <el-option label="全部" value="" />
                    <el-option label="德州撲克" value="texas" />
                    <el-option label="奧馬哈" value="omaha" />
                  </el-select>
                </el-form-item>
              </el-form>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- Error display -->
      <el-row :gutter="20" style="margin-top: 20px;" v-if="gameStore.hasErrors">
        <el-col :span="24">
          <el-alert
            v-for="(error, key) in gameStore.errors"
            :key="key"
            v-if="error"
            :title="`載入${key}錯誤`"
            :description="error"
            type="error"
            show-icon
            closable
            @close="gameStore.clearError(key)"
          />
        </el-col>
      </el-row>

      <!-- 統計總覽 -->
      <el-row :gutter="20" style="margin-top: 20px;" v-loading="gameStore.loading.stats">
        <el-col :span="6">
          <el-card class="stat-card">
            <el-statistic
              title="總遊戲數"
              :value="statsData.totalGames"
              suffix="場"
            >
              <template #prefix>
                <el-icon style="color: #409eff">
                  <Trophy />
                </el-icon>
              </template>
            </el-statistic>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <el-statistic
              title="總底池"
              :value="statsData.totalPot"
              suffix="元"
              :precision="0"
            >
              <template #prefix>
                <el-icon style="color: #67c23a">
                  <User />
                </el-icon>
              </template>
            </el-statistic>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <el-statistic
              title="平均底池"
              :value="statsData.averagePot"
              suffix="元"
              :precision="2"
            >
              <template #prefix>
                <el-icon style="color: #e6a23c">
                  <Clock />
                </el-icon>
              </template>
            </el-statistic>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <el-statistic
              title="勝率"
              :value="statsData.winRate"
              suffix="%"
              :precision="1"
            >
              <template #prefix>
                <el-icon style="color: #f56c6c">
                  <TrendCharts />
                </el-icon>
              </template>
            </el-statistic>
          </el-card>
        </el-col>
      </el-row>

      <!-- 圖表區域 -->
      <el-row :gutter="20" style="margin-top: 20px;">
        <el-col :span="12">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>遊戲趨勢圖</span>
              </div>
            </template>
            <div ref="trendChart" style="height: 300px;">
              <!-- Chart will be rendered here -->
              <div class="chart-placeholder">
                <el-icon size="48" style="color: #ddd;">
                  <TrendCharts />
                </el-icon>
                <p style="color: #999; margin-top: 10px;">圖表加載中...</p>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>遊戲類型分佈</span>
              </div>
            </template>
            <div ref="pieChart" style="height: 300px;">
              <!-- Chart will be rendered here -->
              <div class="chart-placeholder">
                <el-icon size="48" style="color: #ddd;">
                  <PieChart />
                </el-icon>
                <p style="color: #999; margin-top: 10px;">圖表加載中...</p>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 詳細統計表格 -->
      <el-row :gutter="20" style="margin-top: 20px;">
        <el-col :span="24">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>詳細統計</span>
                <el-tabs v-model="activeTab" @tab-change="handleTabChange">
                  <el-tab-pane label="遊戲類型分析" name="games" />
                  <el-tab-pane label="遊戲詳情" name="details" />
                  <el-tab-pane label="時間趨勢" name="trends" />
                </el-tabs>
              </div>
            </template>

            <!-- 遊戲類型統計表格 -->
            <div v-if="activeTab === 'games'">
              <el-table :data="gameTypeStats" v-loading="gameStore.loading.stats" empty-text="沒有統計數據">
                <el-table-column prop="gameType" label="遊戲類型" />
                <el-table-column prop="count" label="遊戲數量" width="120" />
                <el-table-column prop="avgPlayers" label="平均玩家數" width="120" />
                <el-table-column prop="avgPot" label="平均底池" width="120">
                  <template #default="{ row }">
                    {{ row.avgPot }}元
                  </template>
                </el-table-column>
                <el-table-column prop="popularity" label="受歡迎度" width="120">
                  <template #default="{ row }">
                    <el-progress :percentage="row.popularity" :stroke-width="8" />
                  </template>
                </el-table-column>
              </el-table>
            </div>

            <!-- 遊戲詳情表格 -->
            <div v-if="activeTab === 'details'">
              <el-table :data="detailedGameStats" v-loading="gameStore.loading.games" empty-text="沒有遊戲數據">
                <el-table-column prop="id" label="遊戲ID" width="120" />
                <el-table-column prop="gameType" label="類型" width="120" />
                <el-table-column prop="createdAt" label="創建時間" width="180" />
                <el-table-column prop="status" label="狀態" width="100" />
                <el-table-column prop="playerCount" label="玩家數" width="100" />
                <el-table-column prop="totalPot" label="底池" width="100">
                  <template #default="{ row }">
                    {{ row.totalPot }}元
                  </template>
                </el-table-column>
                <el-table-column prop="duration" label="持續時間" width="120" />
              </el-table>
            </div>

            <!-- 時間趨勢表格 -->
            <div v-if="activeTab === 'trends'">
              <el-table :data="gamesOverTimeStats" v-loading="gameStore.loading.stats" empty-text="沒有趨勢數據">
                <el-table-column prop="date" label="日期" width="120" />
                <el-table-column prop="count" label="遊戲數量" width="120" />
                <el-table-column label="趨勢圖" min-width="200">
                  <template #default="{ row }">
                    <el-progress
                      :percentage="Math.min(100, (row.count / Math.max(...gamesOverTimeStats.map(g => g.count))) * 100)"
                      :stroke-width="12"
                      :show-text="false"
                    />
                    <el-text size="small" style="margin-left: 10px;">{{ row.count }} 場</el-text>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </Layout>
</template>

<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  Trophy, User, Clock, TrendCharts, PieChart, Document, Refresh
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import Layout from '@/components/Layout.vue'
import { useGameStore } from '@/store/game'

const route = useRoute()
const gameStore = useGameStore()

const activeTab = ref('games')

const statsFilter = reactive({
  period: 'month',
  customRange: [],
  gameType: ''
})

// Computed properties from gameStore
const statsData = computed(() => gameStore.stats)

const gameTypeStats = computed(() => {
  return Object.entries(gameStore.gamesByType).map(([type, count]) => {
    const games = gameStore.gameList.filter(game => game.gameType === type)
    const avgPlayers = games.length > 0
      ? games.reduce((sum, game) => sum + (game.playerCount || 0), 0) / games.length
      : 0
    const avgPot = games.length > 0
      ? games.reduce((sum, game) => sum + (game.totalPot || 0), 0) / games.length
      : 0
    const popularity = gameStore.stats.totalGames > 0
      ? Math.round((count / gameStore.stats.totalGames) * 100)
      : 0

    return {
      gameType: getGameTypeText(type),
      count,
      avgPlayers: Number(avgPlayers.toFixed(1)),
      avgPot: Number(avgPot.toFixed(2)),
      popularity
    }
  })
})

const gamesOverTimeStats = computed(() => gameStore.stats.gamesOverTime || [])

const detailedGameStats = computed(() => {
  return gameStore.gameList.map(game => ({
    id: game.id,
    gameType: getGameTypeText(game.gameType),
    createdAt: formatDate(game.createdAt),
    status: getStatusText(game.status),
    playerCount: game.playerCount || 0,
    totalPot: game.totalPot || 0,
    duration: calculateDuration(game.createdAt, game.updatedAt)
  }))
})

const handleRefresh = async () => {
  gameStore.clearAllErrors()
  await loadStats()
}

const loadStats = async () => {
  try {
    // Update filters based on period selection
    const filters = {}

    if (statsFilter.gameType) {
      filters.gameType = statsFilter.gameType
    }

    // Handle period filtering
    if (statsFilter.period !== 'custom') {
      const now = new Date()
      let startDate = new Date()

      switch (statsFilter.period) {
        case 'today':
          startDate.setHours(0, 0, 0, 0)
          break
        case 'week':
          startDate.setDate(now.getDate() - 7)
          break
        case 'month':
          startDate.setMonth(now.getMonth() - 1)
          break
        case 'quarter':
          startDate.setMonth(now.getMonth() - 3)
          break
      }

      filters.dateRange = [startDate, now]
    } else if (statsFilter.customRange && statsFilter.customRange.length === 2) {
      filters.dateRange = statsFilter.customRange.map(date => new Date(date))
    }

    // Update store filters if any
    if (Object.keys(filters).length > 0) {
      gameStore.updateFilters(filters)
    }

    // Fetch games if needed
    if (gameStore.gameList.length === 0 || gameStore.needsRefresh) {
      await gameStore.fetchGameList(filters)
    }

    // Fetch stats
    await gameStore.fetchStats()

  } catch (error) {
    console.error('Failed to load stats:', error)
    ElMessage.error('載入統計數據失敗')
  }
}

const handleTabChange = (tabName) => {
  console.log('Tab changed to:', tabName)
  // Additional logic for tab changes if needed
}

const generateReport = () => {
  try {
    // Generate comprehensive report
    const reportData = {
      period: statsFilter.period,
      totalGames: gameStore.stats.totalGames,
      totalPot: gameStore.stats.totalPot,
      averagePot: gameStore.stats.averagePot,
      winRate: gameStore.stats.winRate,
      gamesByType: gameStore.gamesByType,
      gamesOverTime: gameStore.stats.gamesOverTime,
      detailedGames: detailedGameStats.value
    }

    // Create CSV content
    const csvContent = createReportCSV(reportData)

    // Download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `game_statistics_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    ElMessage.success('統計報告已生成並下載')
  } catch (error) {
    console.error('Report generation failed:', error)
    ElMessage.error('報告生成失敗')
  }
}

const createReportCSV = (data) => {
  const sections = []

  // Summary section
  sections.push('統計摘要')
  sections.push('項目,數值')
  sections.push(`總遊戲數,${data.totalGames}`)
  sections.push(`總底池,${data.totalPot}`)
  sections.push(`平均底池,${data.averagePot.toFixed(2)}`)
  sections.push(`勝率,${data.winRate.toFixed(1)}%`)
  sections.push('')

  // Game type distribution
  sections.push('遊戲類型分佈')
  sections.push('類型,數量,比例')
  Object.entries(data.gamesByType).forEach(([type, count]) => {
    const percentage = data.totalGames > 0 ? ((count / data.totalGames) * 100).toFixed(1) : '0'
    sections.push(`${getGameTypeText(type)},${count},${percentage}%`)
  })
  sections.push('')

  // Detailed games
  sections.push('詳細遊戲記錄')
  sections.push('遊戲ID,類型,創建時間,狀態,玩家數,底池,持續時間')
  data.detailedGames.forEach(game => {
    sections.push(`${game.id},${game.gameType},${game.createdAt},${game.status},${game.playerCount},${game.totalPot},${game.duration}`)
  })

  return sections.join('\n')
}

const getTrendType = (trend) => {
  const types = {
    '上升': 'success',
    '下降': 'danger',
    '穩定': 'info'
  }
  return types[trend] || 'info'
}

const getGameTypeText = (type) => {
  const types = {
    'texas': '德州撲克',
    'omaha': '奧馬哈',
    'seven-card': '七張牌'
  }
  return types[type] || type
}

const getStatusText = (status) => {
  const texts = {
    'active': '進行中',
    'completed': '已完成',
    'paused': '暫停'
  }
  return texts[status] || status
}

const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleString('zh-TW')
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

// Watch for query parameters to filter specific game
watch(() => route.query.gameId, (gameId) => {
  if (gameId) {
    statsFilter.gameId = gameId
    // Apply specific game filter if needed
  }
}, { immediate: true })

onMounted(() => {
  loadStats()
})
</script>

<style scoped>
.game-stats-container {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-content {
  padding: 10px 0;
}

.stat-card {
  text-align: center;
}

.chart-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.el-tabs {
  margin: 0;
}

:deep(.el-tabs__header) {
  margin: 0;
}

:deep(.el-tabs__content) {
  padding: 0;
}
</style>