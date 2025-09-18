<template>
  <Layout @refresh="handleRefresh">
    <div class="home-container">
      <el-row :gutter="20">
        <el-col :span="24">
          <el-card class="welcome-card">
            <template #header>
              <div class="card-header">
                <span>歡迎使用撲克信號顯示系統</span>
              </div>
            </template>
            <div class="welcome-content">
              <el-row :gutter="20" align="middle">
                <el-col :span="16">
                  <p>此系統用於監控和分析撲克遊戲中的信號數據，提供實時的信號顯示和統計分析功能。</p>
                  <el-space>
                    <el-button type="primary" @click="navigateToSignals">
                      查看信號
                    </el-button>
                    <el-button type="success" @click="navigateToAnalysis">
                      數據分析
                    </el-button>
                  </el-space>
                </el-col>
                <el-col :span="8">
                  <div class="stats-preview">
                    <el-statistic
                      title="活躍信號"
                      :value="statistics?.activeSignals || 0"
                      suffix="個"
                    />
                    <el-statistic
                      title="總遊戲數"
                      :value="statistics?.totalGames || 0"
                      suffix="場"
                    />
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" style="margin-top: 20px;">
        <el-col :span="12">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>系統狀態</span>
              </div>
            </template>
            <div class="status-info">
              <el-row :gutter="20">
                <el-col :span="12">
                  <div class="status-item">
                    <el-text type="success" size="large">
                      <el-icon><CircleCheck /></el-icon>
                      後端服務
                    </el-text>
                    <el-text size="small" type="info">正常運行</el-text>
                  </div>
                </el-col>
                <el-col :span="12">
                  <div class="status-item">
                    <el-text type="success" size="large">
                      <el-icon><CircleCheck /></el-icon>
                      數據庫連接
                    </el-text>
                    <el-text size="small" type="info">連接正常</el-text>
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </el-col>

        <el-col :span="12">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>最近更新</span>
              </div>
            </template>
            <div class="recent-updates">
              <el-text v-if="lastUpdateTime" type="info">
                最後更新時間: {{ formatDate(lastUpdateTime) }}
              </el-text>
              <el-text v-else type="info">
                暫無更新記錄
              </el-text>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </Layout>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { CircleCheck } from '@element-plus/icons-vue'
import Layout from '@/components/Layout.vue'
import { useSignalStore } from '@/store/signal'
import { useAppStore } from '@/store/app'

const router = useRouter()
const signalStore = useSignalStore()
const appStore = useAppStore()

const statistics = ref(null)

const lastUpdateTime = computed(() => signalStore.lastUpdateTime)

const navigateToSignals = () => {
  router.push('/signals')
}

const navigateToAnalysis = () => {
  router.push('/analysis')
}

const loadStatistics = async () => {
  try {
    appStore.setLoading(true)
    statistics.value = await signalStore.fetchStatistics()
  } catch (error) {
    appStore.setError('載入統計數據失敗')
    console.error('Failed to load statistics:', error)
  } finally {
    appStore.setLoading(false)
  }
}

const handleRefresh = async () => {
  await loadStatistics()
}

const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleString('zh-TW')
}

onMounted(() => {
  loadStatistics()
})
</script>

<style scoped>
.home-container {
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
  font-weight: 600;
}

.welcome-content {
  padding: 20px 0;
}

.stats-preview {
  display: flex;
  flex-direction: column;
  gap: 20px;
  text-align: center;
}

.status-info {
  padding: 20px 0;
}

.status-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: center;
}

.recent-updates {
  padding: 20px 0;
  text-align: center;
}
</style>