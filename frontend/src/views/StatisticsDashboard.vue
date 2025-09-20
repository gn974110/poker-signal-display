<template>
  <div class="statistics-dashboard">
    <!-- 頁面標題 -->
    <div class="statistics-dashboard__header">
      <div class="statistics-dashboard__title">
        <h1>
          <el-icon><DataAnalysis /></el-icon>
          統計儀表板
        </h1>
        <p>查看遊戲數據分析和統計趨勢</p>
      </div>
      <div class="statistics-dashboard__actions">
        <el-button type="primary" @click="refreshData">
          <el-icon><Refresh /></el-icon>
          刷新數據
        </el-button>
      </div>
    </div>

    <!-- 篩選面板 -->
    <div class="statistics-dashboard__filters">
      <TimeRangeSelector
        v-model="filters.timeRange"
        v-model:date-range="filters.dateRange"
        v-model:game-type="filters.gameType"
        v-model:table-type="filters.tableType"
        :loading="isLoading"
        @change="handleFiltersChange"
      />
    </div>

    <!-- 關鍵指標卡片 -->
    <div class="statistics-dashboard__kpi">
      <el-row :gutter="16">
        <el-col :xs="24" :sm="12" :md="6">
          <StatsCard
            title="總搜尋次數"
            :value="totalSearches"
            unit="次"
            icon="Search"
            icon-color="#409EFF"
            :trend="searchTrend"
            trend-label="較上期"
            :loading="loading.searchHistory"
            :error="errors.searchHistory"
          />
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <StatsCard
            title="熱門牌型數量"
            :value="popularHandsCount"
            unit="種"
            icon="Trophy"
            icon-color="#67C23A"
            :trend="handsTrend"
            trend-label="較上期"
            :loading="loading.popularHands"
            :error="errors.popularHands"
          />
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <StatsCard
            title="總遊戲場次"
            :value="totalGames"
            unit="場"
            icon="Connection"
            icon-color="#E6A23C"
            :trend="gamesTrend"
            trend-label="較上期"
            :loading="loading.handTypes"
            :error="errors.handTypes"
          />
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <StatsCard
            title="平均勝率"
            :value="averageWinRate"
            format-type="percentage"
            :decimal-places="1"
            icon="TrendCharts"
            icon-color="#F56C6C"
            :trend="winRateTrend"
            trend-label="較上期"
            :loading="loading.timeTrends"
            :error="errors.timeTrends"
          />
        </el-col>
      </el-row>
    </div>

    <!-- 圖表區域 -->
    <div class="statistics-dashboard__charts">
      <el-row :gutter="16">
        <!-- 牌型分布圖 -->
        <el-col :xs="24" :lg="12">
          <el-card class="statistics-dashboard__chart-card" shadow="hover">
            <template #header>
              <div class="statistics-dashboard__chart-header">
                <h3>牌型分布統計</h3>
                <el-dropdown @command="handleChartAction">
                  <el-button type="text" size="small">
                    <el-icon><More /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="refresh-handTypes">刷新數據</el-dropdown-item>
                      <el-dropdown-item command="export-handTypes">導出圖表</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </template>
            <PieChart
              :data="handTypesChartData.data"
              :labels="handTypesChartData.labels"
              :loading="loading.handTypes"
              :error="errors.handTypes"
              height="350px"
              @chart-click="handleChartClick"
            />
          </el-card>
        </el-col>

        <!-- 搜尋歷史趨勢 -->
        <el-col :xs="24" :lg="12">
          <el-card class="statistics-dashboard__chart-card" shadow="hover">
            <template #header>
              <div class="statistics-dashboard__chart-header">
                <h3>搜尋歷史趨勢</h3>
                <el-dropdown @command="handleChartAction">
                  <el-button type="text" size="small">
                    <el-icon><More /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="refresh-searchHistory">刷新數據</el-dropdown-item>
                      <el-dropdown-item command="export-searchHistory">導出圖表</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </template>
            <LineChart
              :data="searchHistoryChartData.data"
              :labels="searchHistoryChartData.labels"
              :loading="loading.searchHistory"
              :error="errors.searchHistory"
              height="350px"
              title=""
              x-axis-label="時間"
              y-axis-label="搜尋次數"
              :smooth="true"
              :show-points="true"
              @chart-click="handleChartClick"
            />
          </el-card>
        </el-col>

        <!-- 熱門牌型排行 -->
        <el-col :xs="24" :lg="12">
          <el-card class="statistics-dashboard__chart-card" shadow="hover">
            <template #header>
              <div class="statistics-dashboard__chart-header">
                <h3>熱門牌型排行榜</h3>
                <el-dropdown @command="handleChartAction">
                  <el-button type="text" size="small">
                    <el-icon><More /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="refresh-popularHands">刷新數據</el-dropdown-item>
                      <el-dropdown-item command="export-popularHands">導出圖表</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </template>
            <BarChart
              :data="popularHandsChartData.data"
              :labels="popularHandsChartData.labels"
              :loading="loading.popularHands"
              :error="errors.popularHands"
              height="350px"
              :horizontal="true"
              title=""
              x-axis-label="出現次數"
              y-axis-label="牌型"
              @chart-click="handleChartClick"
            />
          </el-card>
        </el-col>

        <!-- 時間趨勢分析 -->
        <el-col :xs="24" :lg="12">
          <el-card class="statistics-dashboard__chart-card" shadow="hover">
            <template #header>
              <div class="statistics-dashboard__chart-header">
                <h3>時間趨勢分析</h3>
                <el-dropdown @command="handleChartAction">
                  <el-button type="text" size="small">
                    <el-icon><More /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="refresh-timeTrends">刷新數據</el-dropdown-item>
                      <el-dropdown-item command="export-timeTrends">導出圖表</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </template>
            <DoughnutChart
              :data="timeTrendsChartData.data"
              :labels="timeTrendsChartData.labels"
              :loading="loading.timeTrends"
              :error="errors.timeTrends"
              height="350px"
              center-text="總計"
              :center-value="timeTrendsTotal"
              @chart-click="handleChartClick"
            />
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 導出面板 -->
    <div class="statistics-dashboard__export">
      <ExportPanel
        :time-range-summary="statisticsSummary"
        :statistics-data="data"
        :export-function="exportStatistics"
        @export="handleExport"
        @preview="handlePreview"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  DataAnalysis,
  Refresh,
  Search,
  Trophy,
  Connection,
  TrendCharts,
  More
} from '@element-plus/icons-vue'

// 組件引入
import TimeRangeSelector from '@/components/statistics/TimeRangeSelector.vue'
import StatsCard from '@/components/statistics/StatsCard.vue'
import ExportPanel from '@/components/statistics/ExportPanel.vue'
import PieChart from '@/components/charts/PieChart.vue'
import LineChart from '@/components/charts/LineChart.vue'
import BarChart from '@/components/charts/BarChart.vue'
import DoughnutChart from '@/components/charts/DoughnutChart.vue'

// 組合式函數
import { useStatistics } from '@/composables/useStatistics'

// 使用統計功能
const {
  loading,
  errors,
  data,
  filters,
  isLoading,
  totalSearches,
  popularHandsCount,
  getStatisticsSummary,
  fetchAllStatistics,
  fetchHandTypesDistribution,
  fetchSearchHistory,
  fetchPopularHands,
  fetchTimeTrends,
  updateFilters,
  exportStatistics,
  getTimeRangeLabel,
  getGameTypeLabel
} = useStatistics()

// 趨勢數據（模擬）
const searchTrend = ref(15.2)
const handsTrend = ref(-3.8)
const gamesTrend = ref(8.7)
const winRateTrend = ref(2.1)

// 計算屬性
const totalGames = computed(() => {
  if (!data.handTypes?.data) return 0
  return data.handTypes.data.reduce((sum, item) => sum + item.count, 0)
})

const averageWinRate = computed(() => {
  if (!data.timeTrends?.data) return 0
  // 這裡應該根據實際的勝率數據計算
  return 0.523 // 52.3%
})

const statisticsSummary = computed(() => {
  return {
    timeRange: getTimeRangeLabel(filters.timeRange),
    gameType: getGameTypeLabel(filters.gameType),
    totalRecords: totalGames.value,
    lastUpdated: new Date().toLocaleString('zh-TW')
  }
})

// 圖表數據
const handTypesChartData = computed(() => {
  if (!data.handTypes?.data) {
    return { data: [], labels: [] }
  }

  return {
    data: data.handTypes.data.map(item => item.count),
    labels: data.handTypes.data.map(item => item.name)
  }
})

const searchHistoryChartData = computed(() => {
  if (!data.searchHistory?.data) {
    return { data: [], labels: [] }
  }

  return {
    data: data.searchHistory.data.map(item => item.count),
    labels: data.searchHistory.data.map(item => item.date)
  }
})

const popularHandsChartData = computed(() => {
  if (!data.popularHands?.data) {
    return { data: [], labels: [] }
  }

  // 取前10個熱門牌型
  const topHands = data.popularHands.data.slice(0, 10)

  return {
    data: topHands.map(item => item.count),
    labels: topHands.map(item => item.name)
  }
})

const timeTrendsChartData = computed(() => {
  if (!data.timeTrends?.data) {
    return { data: [], labels: [] }
  }

  return {
    data: data.timeTrends.data.map(item => item.value),
    labels: data.timeTrends.data.map(item => item.category)
  }
})

const timeTrendsTotal = computed(() => {
  if (!data.timeTrends?.data) return 0
  return data.timeTrends.data.reduce((sum, item) => sum + item.value, 0)
})

// 方法
const refreshData = async () => {
  try {
    ElMessage.info('正在刷新數據...')
    await fetchAllStatistics()
    ElMessage.success('數據刷新成功')
  } catch (error) {
    ElMessage.error('數據刷新失敗')
  }
}

const handleFiltersChange = (newFilters) => {
  updateFilters(newFilters)
  fetchAllStatistics()
}

const handleChartAction = async (command) => {
  const [action, type] = command.split('-')

  if (action === 'refresh') {
    try {
      ElMessage.info('正在刷新圖表數據...')

      switch (type) {
        case 'handTypes':
          await fetchHandTypesDistribution()
          break
        case 'searchHistory':
          await fetchSearchHistory()
          break
        case 'popularHands':
          await fetchPopularHands()
          break
        case 'timeTrends':
          await fetchTimeTrends()
          break
      }

      ElMessage.success('圖表數據刷新成功')
    } catch (error) {
      ElMessage.error('圖表數據刷新失敗')
    }
  } else if (action === 'export') {
    try {
      // 導出單個圖表數據
      const exportData = { [type]: data[type] }
      await exportStatistics({
        format: 'csv',
        contents: [type],
        includeCharts: true
      })
    } catch (error) {
      ElMessage.error('圖表導出失敗')
    }
  }
}

const handleChartClick = (chartData) => {
  // 處理圖表點擊事件，可以顯示詳細信息或跳轉到詳細頁面
  console.log('Chart clicked:', chartData)
}

const handleExport = (exportOptions) => {
  ElMessage.success('統計數據導出成功')
  console.log('Export options:', exportOptions)
}

const handlePreview = (previewOptions) => {
  console.log('Preview options:', previewOptions)
}

// 頁面生命週期
onMounted(() => {
  fetchAllStatistics()
})

// 監聽篩選條件變化
watch(filters, () => {
  // 可以在這裡添加防抖邏輯
}, { deep: true })
</script>

<style scoped>
.statistics-dashboard {
  padding: 24px;
  min-height: 100vh;
  background: #f8f9fa;
}

.statistics-dashboard__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #e9ecef;
}

.statistics-dashboard__title h1 {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 12px;
}

.statistics-dashboard__title p {
  margin: 8px 0 0 0;
  font-size: 14px;
  color: #909399;
}

.statistics-dashboard__actions {
  flex-shrink: 0;
}

.statistics-dashboard__filters {
  margin-bottom: 24px;
}

.statistics-dashboard__kpi {
  margin-bottom: 24px;
}

.statistics-dashboard__kpi .el-col {
  margin-bottom: 16px;
}

.statistics-dashboard__charts {
  margin-bottom: 24px;
}

.statistics-dashboard__charts .el-col {
  margin-bottom: 16px;
}

.statistics-dashboard__chart-card {
  height: 100%;
}

.statistics-dashboard__chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.statistics-dashboard__chart-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.statistics-dashboard__export {
  max-width: 400px;
}

/* 響應式設計 */
@media (max-width: 1200px) {
  .statistics-dashboard {
    padding: 16px;
  }

  .statistics-dashboard__header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .statistics-dashboard__export {
    max-width: none;
  }
}

@media (max-width: 768px) {
  .statistics-dashboard {
    padding: 12px;
  }

  .statistics-dashboard__title h1 {
    font-size: 24px;
  }

  .statistics-dashboard__kpi .el-col,
  .statistics-dashboard__charts .el-col {
    margin-bottom: 12px;
  }
}

@media (max-width: 480px) {
  .statistics-dashboard__title h1 {
    font-size: 20px;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}

/* 深色模式適配 */
.dark .statistics-dashboard {
  background: #0a0a0a;
}

.dark .statistics-dashboard__header {
  border-color: #414243;
}

.dark .statistics-dashboard__title h1 {
  color: #E5EAF3;
}
</style>