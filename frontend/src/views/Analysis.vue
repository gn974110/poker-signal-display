<template>
  <Layout @refresh="handleRefresh">
    <div class="analysis-container">
      <el-row :gutter="20">
        <!-- Statistics Cards -->
        <el-col :span="6">
          <el-card class="stat-card">
            <el-statistic
              title="總信號數"
              :value="statistics?.totalSignals || 0"
              suffix="個"
            >
              <template #prefix>
                <el-icon style="vertical-align: -0.125em">
                  <TrendCharts />
                </el-icon>
              </template>
            </el-statistic>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <el-statistic
              title="活躍信號"
              :value="statistics?.activeSignals || 0"
              suffix="個"
            >
              <template #prefix>
                <el-icon style="vertical-align: -0.125em">
                  <DataAnalysis />
                </el-icon>
              </template>
            </el-statistic>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <el-statistic
              title="成功率"
              :value="statistics?.successRate || 0"
              suffix="%"
              :precision="1"
            >
              <template #prefix>
                <el-icon style="vertical-align: -0.125em">
                  <Trophy />
                </el-icon>
              </template>
            </el-statistic>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <el-statistic
              title="平均強度"
              :value="statistics?.averageStrength || 0"
              :precision="2"
            >
              <template #prefix>
                <el-icon style="vertical-align: -0.125em">
                  <Operation />
                </el-icon>
              </template>
            </el-statistic>
          </el-card>
        </el-col>
      </el-row>

      <!-- Charts Section -->
      <el-row :gutter="20" style="margin-top: 20px;">
        <el-col :span="12">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>信號類型分布</span>
              </div>
            </template>
            <div class="chart-container" id="signalTypeChart" ref="signalTypeChart">
              <el-empty v-if="!chartData.signalTypes.length" description="暫無數據" />
            </div>
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>信號強度分布</span>
              </div>
            </template>
            <div class="chart-container" id="signalStrengthChart" ref="signalStrengthChart">
              <el-empty v-if="!chartData.signalStrengths.length" description="暫無數據" />
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- Time Series Chart -->
      <el-row style="margin-top: 20px;">
        <el-col :span="24">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>信號趨勢分析</span>
                <el-date-picker
                  v-model="dateRange"
                  type="daterange"
                  range-separator="至"
                  start-placeholder="開始日期"
                  end-placeholder="結束日期"
                  @change="handleDateRangeChange"
                />
              </div>
            </template>
            <div class="chart-container" id="trendChart" ref="trendChart">
              <el-empty v-if="!chartData.trends.length" description="暫無數據" />
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- Recent Activity -->
      <el-row style="margin-top: 20px;">
        <el-col :span="24">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>最近活動</span>
              </div>
            </template>
            <el-timeline>
              <el-timeline-item
                v-for="activity in recentActivities"
                :key="activity.id"
                :timestamp="formatDate(activity.timestamp)"
                :type="getActivityType(activity.type)"
              >
                {{ activity.description }}
              </el-timeline-item>
              <el-timeline-item v-if="!recentActivities.length">
                <el-empty description="暫無最近活動" />
              </el-timeline-item>
            </el-timeline>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </Layout>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick } from 'vue'
import { TrendCharts, DataAnalysis, Trophy, Operation } from '@element-plus/icons-vue'
import Layout from '@/components/Layout.vue'
import { useSignalStore } from '@/store/signal'
import { useAppStore } from '@/store/app'

const signalStore = useSignalStore()
const appStore = useAppStore()

const statistics = ref(null)
const dateRange = ref([])
const recentActivities = ref([])

const chartData = reactive({
  signalTypes: [],
  signalStrengths: [],
  trends: []
})

const signalTypeChart = ref()
const signalStrengthChart = ref()
const trendChart = ref()

const loadAnalysisData = async () => {
  try {
    appStore.setLoading(true)

    // Load statistics
    statistics.value = await signalStore.fetchStatistics()

    // Load signals for chart data
    await signalStore.fetchSignals()

    // Process chart data
    processChartData()

    // Load recent activities (mock data for now)
    loadRecentActivities()

    // Render charts
    await nextTick()
    renderCharts()

  } catch (error) {
    appStore.setError('載入分析數據失敗')
    console.error('Failed to load analysis data:', error)
  } finally {
    appStore.setLoading(false)
  }
}

const processChartData = () => {
  const signals = signalStore.signals

  // Process signal types
  const typeCount = {}
  const strengthCount = {}

  signals.forEach(signal => {
    typeCount[signal.type] = (typeCount[signal.type] || 0) + 1
    strengthCount[signal.strength] = (strengthCount[signal.strength] || 0) + 1
  })

  chartData.signalTypes = Object.entries(typeCount).map(([name, value]) => ({ name, value }))
  chartData.signalStrengths = Object.entries(strengthCount).map(([name, value]) => ({ name, value }))

  // Process trends (mock data for now)
  chartData.trends = generateTrendData()
}

const generateTrendData = () => {
  const days = 30
  const trends = []
  const today = new Date()

  for (let i = days; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    trends.push({
      date: date.toISOString().split('T')[0],
      signals: Math.floor(Math.random() * 10) + 1
    })
  }

  return trends
}

const loadRecentActivities = () => {
  // Mock recent activities data
  recentActivities.value = [
    {
      id: 1,
      type: 'create',
      description: '新增了一個強信號',
      timestamp: new Date(Date.now() - 1000 * 60 * 30) // 30 minutes ago
    },
    {
      id: 2,
      type: 'update',
      description: '更新了信號狀態',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2) // 2 hours ago
    },
    {
      id: 3,
      type: 'delete',
      description: '刪除了過期信號',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6) // 6 hours ago
    }
  ]
}

const renderCharts = () => {
  // Note: In a real implementation, you would use a charting library like Chart.js or ECharts
  // For now, we'll just show placeholders
  console.log('Rendering charts with data:', chartData)
}

const getActivityType = (type) => {
  const types = {
    create: 'success',
    update: 'primary',
    delete: 'warning'
  }
  return types[type] || 'info'
}

const formatDate = (timestamp) => {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleString('zh-TW')
}

const handleDateRangeChange = (range) => {
  console.log('Date range changed:', range)
  // In a real implementation, you would reload data based on the date range
}

const handleRefresh = async () => {
  await loadAnalysisData()
}

onMounted(() => {
  loadAnalysisData()
})
</script>

<style scoped>
.analysis-container {
  max-width: 1200px;
  margin: 0 auto;
}

.stat-card {
  text-align: center;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.chart-container {
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>