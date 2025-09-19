<template>
  <div class="statistics-container">
    <!-- 頁面標題 -->
    <div class="page-header">
      <h1>統計分析</h1>
      <p>查看您的撲克遊戲統計數據和分析報告</p>
    </div>

    <!-- 統計概覽卡片 -->
    <el-row :gutter="20" class="stats-overview">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon games-icon">
              <el-icon size="30"><Trophy /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-number">{{ overview.totalGames }}</div>
              <div class="stat-label">總遊戲數</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon winrate-icon">
              <el-icon size="30"><TrendCharts /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-number">{{ overview.winRate }}%</div>
              <div class="stat-label">勝率</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon profit-icon">
              <el-icon size="30"><Money /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-number">+${{ overview.totalProfit }}</div>
              <div class="stat-label">總收益</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon time-icon">
              <el-icon size="30"><Clock /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-number">{{ overview.avgDuration }}h</div>
              <div class="stat-label">平均時長</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 圖表區域 -->
    <el-row :gutter="20" class="charts-section">
      <el-col :xs="24" :lg="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>收益趨勢</span>
              <el-select v-model="profitPeriod" size="small">
                <el-option label="最近7天" value="7d" />
                <el-option label="最近30天" value="30d" />
                <el-option label="最近90天" value="90d" />
              </el-select>
            </div>
          </template>
          <div class="chart-placeholder">
            <el-icon size="50" class="chart-icon"><TrendCharts /></el-icon>
            <p>收益趨勢圖表</p>
            <p class="chart-note">（圖表組件待實現）</p>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>遊戲類型分布</span>
            </div>
          </template>
          <div class="chart-placeholder">
            <el-icon size="50" class="chart-icon"><PieChart /></el-icon>
            <p>遊戲類型餅圖</p>
            <p class="chart-note">（圖表組件待實現）</p>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 詳細統計表格 -->
    <el-card class="detailed-stats-card">
      <template #header>
        <div class="card-header">
          <span>詳細統計</span>
          <div class="header-actions">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="開始日期"
              end-placeholder="結束日期"
              size="small"
              @change="handleDateRangeChange"
            />
            <el-button type="primary" size="small" @click="exportData">
              <el-icon><Download /></el-icon>
              導出
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="detailedStats" stripe>
        <el-table-column prop="metric" label="指標" width="150" />
        <el-table-column prop="value" label="數值" width="120" />
        <el-table-column prop="comparison" label="對比" width="120">
          <template #default="{ row }">
            <span :class="getComparisonClass(row.comparison)">
              {{ row.comparison }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="說明" />
      </el-table>
    </el-card>

    <!-- 成就系統 -->
    <el-card class="achievements-card">
      <template #header>
        <div class="card-header">
          <span>成就系統</span>
        </div>
      </template>
      <div class="achievements-grid">
        <div
          v-for="achievement in achievements"
          :key="achievement.id"
          :class="['achievement-item', { 'unlocked': achievement.unlocked }]"
        >
          <div class="achievement-icon">
            <el-icon size="24"><component :is="achievement.icon" /></el-icon>
          </div>
          <div class="achievement-info">
            <div class="achievement-title">{{ achievement.title }}</div>
            <div class="achievement-description">{{ achievement.description }}</div>
            <div class="achievement-progress" v-if="!achievement.unlocked">
              <el-progress
                :percentage="achievement.progress"
                :show-text="false"
                :stroke-width="4"
              />
              <span class="progress-text">{{ achievement.current }}/{{ achievement.target }}</span>
            </div>
          </div>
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
  TrendCharts,
  Money,
  Clock,
  PieChart,
  Download,
  Star,
  Crown,
  Medal
} from '@element-plus/icons-vue'

// 響應式數據
const profitPeriod = ref('30d')
const dateRange = ref([])

const overview = reactive({
  totalGames: 0,
  winRate: 0,
  totalProfit: 0,
  avgDuration: 0
})

const detailedStats = ref([])
const achievements = ref([])

// 方法
const loadStatistics = () => {
  // 模擬統計數據
  overview.totalGames = 156
  overview.winRate = 67.3
  overview.totalProfit = 2450
  overview.avgDuration = 2.5

  detailedStats.value = [
    {
      metric: '最大單場收益',
      value: '$580',
      comparison: '+15.2%',
      description: '相比上月有所提升'
    },
    {
      metric: '最大單場虧損',
      value: '-$320',
      comparison: '-8.5%',
      description: '風險控制良好'
    },
    {
      metric: '平均每場收益',
      value: '$15.7',
      comparison: '+22.1%',
      description: '盈利能力穩步提升'
    },
    {
      metric: '最長連勝',
      value: '7場',
      comparison: '持平',
      description: '保持穩定水平'
    },
    {
      metric: '翻牌前棄牌率',
      value: '75.2%',
      comparison: '+3.1%',
      description: '選牌更加謹慎'
    },
    {
      metric: '攤牌勝率',
      value: '58.6%',
      comparison: '+5.7%',
      description: '攤牌技巧有所改進'
    }
  ]

  achievements.value = [
    {
      id: 1,
      title: '新手上路',
      description: '完成第一場遊戲',
      icon: 'Trophy',
      unlocked: true,
      progress: 100,
      current: 1,
      target: 1
    },
    {
      id: 2,
      title: '百戰老兵',
      description: '完成100場遊戲',
      icon: 'Medal',
      unlocked: true,
      progress: 100,
      current: 156,
      target: 100
    },
    {
      id: 3,
      title: '盈利高手',
      description: '累計收益達到$5000',
      icon: 'Crown',
      unlocked: false,
      progress: 49,
      current: 2450,
      target: 5000
    },
    {
      id: 4,
      title: '連勝王者',
      description: '連續獲勝10場',
      icon: 'Star',
      unlocked: false,
      progress: 70,
      current: 7,
      target: 10
    }
  ]
}

const handleDateRangeChange = (dates) => {
  if (dates && dates.length === 2) {
    ElMessage.info(`統計期間: ${dates[0].toLocaleDateString()} - ${dates[1].toLocaleDateString()}`)
    // 這裡可以重新載入統計數據
  }
}

const exportData = () => {
  ElMessage.success('統計數據導出功能開發中...')
}

const getComparisonClass = (comparison) => {
  if (comparison.includes('+')) return 'comparison-positive'
  if (comparison.includes('-')) return 'comparison-negative'
  return 'comparison-neutral'
}

// 組件掛載
onMounted(() => {
  loadStatistics()
})
</script>

<style scoped>
.statistics-container {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 0 0 8px 0;
  color: #303133;
}

.page-header p {
  margin: 0;
  color: #606266;
  font-size: 14px;
}

.stats-overview {
  margin-bottom: 20px;
}

.stat-card {
  margin-bottom: 20px;
}

.stat-content {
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

.games-icon {
  background-color: #e1f3d8;
  color: #67c23a;
}

.winrate-icon {
  background-color: #e6f7ff;
  color: #409eff;
}

.profit-icon {
  background-color: #f0f9ff;
  color: #67c23a;
}

.time-icon {
  background-color: #fdf6ec;
  color: #e6a23c;
}

.stat-info {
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

.charts-section {
  margin-bottom: 20px;
}

.chart-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.chart-placeholder {
  height: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
}

.chart-icon {
  margin-bottom: 12px;
}

.chart-note {
  font-size: 12px;
  color: #c0c4cc;
  margin-top: 8px;
}

.detailed-stats-card {
  margin-bottom: 20px;
}

.comparison-positive {
  color: #67c23a;
  font-weight: 500;
}

.comparison-negative {
  color: #f56c6c;
  font-weight: 500;
}

.comparison-neutral {
  color: #909399;
}

.achievements-card {
  margin-bottom: 20px;
}

.achievements-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.achievement-item {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background-color: #f9f9f9;
  transition: all 0.3s;
}

.achievement-item.unlocked {
  background-color: #f0f9ff;
  border-color: #409eff;
}

.achievement-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
  background-color: #e4e7ed;
  color: #909399;
}

.achievement-item.unlocked .achievement-icon {
  background-color: #409eff;
  color: white;
}

.achievement-info {
  flex: 1;
}

.achievement-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.achievement-description {
  font-size: 12px;
  color: #606266;
  margin-bottom: 8px;
}

.achievement-progress {
  display: flex;
  align-items: center;
  gap: 8px;
}

.progress-text {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .statistics-container {
    padding: 10px;
  }

  .header-actions {
    flex-direction: column;
    gap: 8px;
  }

  .achievements-grid {
    grid-template-columns: 1fr;
  }

  .chart-placeholder {
    height: 200px;
  }
}
</style>