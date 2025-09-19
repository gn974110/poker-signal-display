<template>
  <div class="home-container">
    <!-- 歡迎區塊 -->
    <el-card class="welcome-card">
      <template #header>
        <div class="card-header">
          <span>歡迎使用德州撲克信號查詢系統</span>
          <el-tag type="success">v1.0.0</el-tag>
        </div>
      </template>
      <div class="welcome-content">
        <p>這是一個專業的德州撲克信號管理和查詢平台，幫助您更好地分析和掌握撲克遊戲策略。</p>
        <div class="quick-actions">
          <el-button type="primary" @click="$router.push('/poker')">
            <el-icon><Trophy /></el-icon>
            開始遊戲
          </el-button>
          <el-button type="success" @click="$router.push('/signals')">
            <el-icon><Search /></el-icon>
            查詢信號
          </el-button>
          <el-button type="info" @click="$router.push('/statistics')">
            <el-icon><TrendCharts /></el-icon>
            查看統計
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 統計概覽 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-item">
            <div class="stat-icon games">
              <el-icon size="30"><Trophy /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-number">{{ stats.totalGames }}</div>
              <div class="stat-label">總遊戲數</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-item">
            <div class="stat-icon signals">
              <el-icon size="30"><Search /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-number">{{ stats.totalSignals }}</div>
              <div class="stat-label">信號記錄</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-item">
            <div class="stat-icon winrate">
              <el-icon size="30"><TrendCharts /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-number">{{ stats.winRate }}%</div>
              <div class="stat-label">勝率</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-item">
            <div class="stat-icon profit">
              <el-icon size="30"><Money /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-number">${{ stats.totalProfit }}</div>
              <div class="stat-label">總收益</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最近活動 -->
    <el-row :gutter="20" class="content-row">
      <el-col :xs="24" :md="12">
        <el-card class="activity-card">
          <template #header>
            <div class="card-header">
              <span>最近遊戲</span>
              <el-button type="text" @click="$router.push('/poker')">查看全部</el-button>
            </div>
          </template>
          <div class="activity-list">
            <div
              v-for="game in recentGames"
              :key="game.id"
              class="activity-item"
            >
              <div class="activity-info">
                <div class="activity-title">{{ game.title }}</div>
                <div class="activity-time">{{ formatTime(game.createdAt) }}</div>
              </div>
              <div class="activity-status">
                <el-tag :type="game.result === 'win' ? 'success' : 'danger'">
                  {{ game.result === 'win' ? '勝利' : '失敗' }}
                </el-tag>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card class="signal-card">
          <template #header>
            <div class="card-header">
              <span>最新信號</span>
              <el-button type="text" @click="$router.push('/signals')">查看全部</el-button>
            </div>
          </template>
          <div class="signal-list">
            <div
              v-for="signal in recentSignals"
              :key="signal.id"
              class="signal-item"
            >
              <div class="signal-info">
                <div class="signal-title">{{ signal.title }}</div>
                <div class="signal-description">{{ signal.description }}</div>
              </div>
              <div class="signal-confidence">
                <el-progress
                  :percentage="signal.confidence"
                  :color="getConfidenceColor(signal.confidence)"
                  :show-text="false"
                  :stroke-width="6"
                />
                <span class="confidence-text">{{ signal.confidence }}%</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 系統狀態 -->
    <el-card class="system-status-card">
      <template #header>
        <div class="card-header">
          <span>系統狀態</span>
          <el-button type="text" @click="refreshSystemStatus">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </template>
      <div class="system-status">
        <div class="status-item">
          <span class="status-label">API 服務：</span>
          <el-tag :type="systemStatus.api ? 'success' : 'danger'">
            {{ systemStatus.api ? '正常' : '異常' }}
          </el-tag>
        </div>
        <div class="status-item">
          <span class="status-label">數據庫：</span>
          <el-tag :type="systemStatus.database ? 'success' : 'danger'">
            {{ systemStatus.database ? '正常' : '異常' }}
          </el-tag>
        </div>
        <div class="status-item">
          <span class="status-label">上次更新：</span>
          <span class="status-time">{{ formatTime(systemStatus.lastUpdate) }}</span>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Trophy,
  Search,
  TrendCharts,
  Money,
  Refresh
} from '@element-plus/icons-vue'
import { systemApi, pokerApi } from '@/api'

// 響應式數據
const stats = reactive({
  totalGames: 0,
  totalSignals: 0,
  winRate: 0,
  totalProfit: 0
})

const recentGames = ref([])
const recentSignals = ref([])
const systemStatus = reactive({
  api: true,
  database: true,
  lastUpdate: new Date()
})

// 方法
const formatTime = (time) => {
  if (!time) return '-'
  const date = new Date(time)
  return date.toLocaleString('zh-TW')
}

const getConfidenceColor = (confidence) => {
  if (confidence >= 80) return '#67c23a'
  if (confidence >= 60) return '#e6a23c'
  return '#f56c6c'
}

const loadDashboardData = async () => {
  try {
    // 載入統計數據（模擬數據）
    stats.totalGames = 156
    stats.totalSignals = 89
    stats.winRate = 67.3
    stats.totalProfit = 2450

    // 載入最近遊戲（模擬數據）
    recentGames.value = [
      {
        id: 1,
        title: '德州撲克 - 桌次 #001',
        result: 'win',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
      },
      {
        id: 2,
        title: '德州撲克 - 桌次 #002',
        result: 'lose',
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000)
      },
      {
        id: 3,
        title: '德州撲克 - 桌次 #003',
        result: 'win',
        createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000)
      }
    ]

    // 載入最新信號（模擬數據）
    recentSignals.value = [
      {
        id: 1,
        title: '強牌信號',
        description: 'AA/KK 起手牌，建議全下',
        confidence: 95
      },
      {
        id: 2,
        title: '詐唬信號',
        description: '對手頻繁加注，可能在詐唬',
        confidence: 72
      },
      {
        id: 3,
        title: '棄牌信號',
        description: '翻牌不利，建議棄牌',
        confidence: 88
      }
    ]
  } catch (error) {
    console.error('載入儀表板數據失敗:', error)
    ElMessage.error('載入數據失敗')
  }
}

const refreshSystemStatus = async () => {
  try {
    // 檢查系統狀態
    await systemApi.health()
    systemStatus.api = true
    systemStatus.database = true
    systemStatus.lastUpdate = new Date()
    ElMessage.success('系統狀態正常')
  } catch (error) {
    console.error('系統狀態檢查失敗:', error)
    systemStatus.api = false
    systemStatus.database = false
    ElMessage.warning('系統狀態異常')
  }
}

// 組件掛載時載入數據
onMounted(() => {
  loadDashboardData()
  refreshSystemStatus()
})
</script>

<style scoped>
.home-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.welcome-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.welcome-content p {
  margin-bottom: 20px;
  color: #606266;
  line-height: 1.6;
}

.quick-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  margin-bottom: 20px;
}

.stat-item {
  display: flex;
  align-items: center;
  padding: 20px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
}

.stat-icon.games {
  background-color: #e1f3d8;
  color: #67c23a;
}

.stat-icon.signals {
  background-color: #fdf6ec;
  color: #e6a23c;
}

.stat-icon.winrate {
  background-color: #e6f7ff;
  color: #409eff;
}

.stat-icon.profit {
  background-color: #f0f9ff;
  color: #67c23a;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.content-row {
  margin-bottom: 20px;
}

.activity-card,
.signal-card {
  height: 400px;
}

.activity-list,
.signal-list {
  max-height: 300px;
  overflow-y: auto;
}

.activity-item,
.signal-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f2f5;
}

.activity-item:last-child,
.signal-item:last-child {
  border-bottom: none;
}

.activity-info,
.signal-info {
  flex: 1;
}

.activity-title,
.signal-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.activity-time {
  font-size: 12px;
  color: #909399;
}

.signal-description {
  font-size: 12px;
  color: #606266;
}

.signal-confidence {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 80px;
}

.confidence-text {
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
}

.system-status-card {
  margin-bottom: 20px;
}

.system-status {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-label {
  font-weight: 500;
  color: #303133;
}

.status-time {
  color: #606266;
  font-size: 14px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .home-container {
    padding: 10px;
  }

  .quick-actions {
    justify-content: center;
  }

  .system-status {
    flex-direction: column;
  }

  .stat-item {
    padding: 15px;
  }

  .stat-number {
    font-size: 20px;
  }
}
</style>