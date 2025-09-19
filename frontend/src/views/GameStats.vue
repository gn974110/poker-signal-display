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
                  <el-button type="primary" size="small" @click="generateReport">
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

      <!-- 統計總覽 -->
      <el-row :gutter="20" style="margin-top: 20px;">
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
              title="總玩家數"
              :value="statsData.totalPlayers"
              suffix="人"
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
              title="平均遊戲時長"
              :value="statsData.avgDuration"
              suffix="分鐘"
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
              title="活躍度"
              :value="statsData.activityRate"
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
                  <el-tab-pane label="玩家統計" name="players" />
                  <el-tab-pane label="遊戲統計" name="games" />
                  <el-tab-pane label="信號統計" name="signals" />
                </el-tabs>
              </div>
            </template>

            <!-- 玩家統計表格 -->
            <div v-if="activeTab === 'players'">
              <el-table :data="playerStats" v-loading="loading">
                <el-table-column prop="playerId" label="玩家ID" width="120" />
                <el-table-column prop="playerName" label="玩家名稱" />
                <el-table-column prop="gamesPlayed" label="參與遊戲" width="100" />
                <el-table-column prop="winRate" label="勝率" width="100">
                  <template #default="{ row }">
                    {{ row.winRate }}%
                  </template>
                </el-table-column>
                <el-table-column prop="avgDuration" label="平均時長" width="120">
                  <template #default="{ row }">
                    {{ row.avgDuration }}分鐘
                  </template>
                </el-table-column>
                <el-table-column prop="lastPlayed" label="最後遊戲" width="180" />
              </el-table>
            </div>

            <!-- 遊戲統計表格 -->
            <div v-if="activeTab === 'games'">
              <el-table :data="gameTypeStats" v-loading="loading">
                <el-table-column prop="gameType" label="遊戲類型" />
                <el-table-column prop="count" label="遊戲數量" width="120" />
                <el-table-column prop="avgPlayers" label="平均玩家數" width="120" />
                <el-table-column prop="avgDuration" label="平均時長" width="120" />
                <el-table-column prop="popularity" label="受歡迎度" width="120">
                  <template #default="{ row }">
                    <el-progress :percentage="row.popularity" :stroke-width="8" />
                  </template>
                </el-table-column>
              </el-table>
            </div>

            <!-- 信號統計表格 -->
            <div v-if="activeTab === 'signals'">
              <el-table :data="signalStats" v-loading="loading">
                <el-table-column prop="signalType" label="信號類型" />
                <el-table-column prop="count" label="觸發次數" width="120" />
                <el-table-column prop="successRate" label="成功率" width="100">
                  <template #default="{ row }">
                    {{ row.successRate }}%
                  </template>
                </el-table-column>
                <el-table-column prop="avgAccuracy" label="平均準確度" width="120">
                  <template #default="{ row }">
                    {{ row.avgAccuracy }}%
                  </template>
                </el-table-column>
                <el-table-column prop="trend" label="趨勢" width="100">
                  <template #default="{ row }">
                    <el-tag :type="getTrendType(row.trend)">
                      {{ row.trend }}
                    </el-tag>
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
import { ref, reactive, onMounted } from 'vue'
import {
  Trophy, User, Clock, TrendCharts, PieChart, Document
} from '@element-plus/icons-vue'
import Layout from '@/components/Layout.vue'

const loading = ref(false)
const activeTab = ref('players')

const statsFilter = reactive({
  period: 'month',
  customRange: [],
  gameType: ''
})

const statsData = ref({
  totalGames: 0,
  totalPlayers: 0,
  avgDuration: 0,
  activityRate: 0
})

const playerStats = ref([])
const gameTypeStats = ref([])
const signalStats = ref([])

const handleRefresh = () => {
  loadStats()
}

const loadStats = async () => {
  loading.value = true
  try {
    // TODO: Implement actual API calls
    console.log('Loading stats with filter:', statsFilter)

    // Mock data
    statsData.value = {
      totalGames: 156,
      totalPlayers: 48,
      avgDuration: 127,
      activityRate: 78.5
    }

    playerStats.value = [
      {
        playerId: 'P001',
        playerName: '玩家001',
        gamesPlayed: 23,
        winRate: 64.2,
        avgDuration: 145,
        lastPlayed: '2025-09-19 16:30:00'
      },
      {
        playerId: 'P002',
        playerName: '玩家002',
        gamesPlayed: 18,
        winRate: 52.8,
        avgDuration: 112,
        lastPlayed: '2025-09-19 15:45:00'
      }
    ]

    gameTypeStats.value = [
      {
        gameType: '德州撲克',
        count: 89,
        avgPlayers: 5.2,
        avgDuration: 134,
        popularity: 85
      },
      {
        gameType: '奧馬哈',
        count: 45,
        avgPlayers: 4.8,
        avgDuration: 98,
        popularity: 60
      }
    ]

    signalStats.value = [
      {
        signalType: '下注信號',
        count: 234,
        successRate: 87.5,
        avgAccuracy: 92.3,
        trend: '上升'
      },
      {
        signalType: '棄牌信號',
        count: 156,
        successRate: 78.2,
        avgAccuracy: 85.7,
        trend: '穩定'
      }
    ]
  } catch (error) {
    console.error('Failed to load stats:', error)
  } finally {
    loading.value = false
  }
}

const handleTabChange = (tabName) => {
  console.log('Tab changed to:', tabName)
  // Load specific data for the tab if needed
}

const generateReport = () => {
  // TODO: Implement report generation
  console.log('Generate report')
}

const getTrendType = (trend) => {
  const types = {
    '上升': 'success',
    '下降': 'danger',
    '穩定': 'info'
  }
  return types[trend] || 'info'
}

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