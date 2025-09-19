<template>
  <Layout @refresh="handleRefresh">
    <div class="home-container">
      <el-row :gutter="20">
        <el-col :span="24">
          <el-card class="welcome-card" v-loading="gameStore.loading.stats">
            <template #header>
              <div class="card-header">
                <span>歡迎使用撲克信號顯示系統</span>
                <el-button size="small" @click="handleRefresh" :loading="gameStore.isLoading">
                  <el-icon><Refresh /></el-icon>
                  刷新
                </el-button>
              </div>
            </template>
            <div class="welcome-content">
              <el-row :gutter="20" align="middle">
                <el-col :span="16">
                  <p>此系統用於監控和分析撲克遊戲中的信號數據，提供實時的信號顯示和統計分析功能。</p>
                  <el-space>
                    <el-button type="primary" @click="navigateToSearch">
                      <el-icon><Search /></el-icon>
                      遊戲搜尋
                    </el-button>
                    <el-button type="success" @click="navigateToStats">
                      <el-icon><DataAnalysis /></el-icon>
                      數據分析
                    </el-button>
                    <el-button type="info" @click="navigateToHistory">
                      <el-icon><Clock /></el-icon>
                      遊戲歷史
                    </el-button>
                  </el-space>
                </el-col>
                <el-col :span="8">
                  <div class="stats-preview">
                    <el-statistic
                      title="總遊戲數"
                      :value="gameStore.stats.totalGames"
                      suffix="場"
                    />
                    <el-statistic
                      title="平均底池"
                      :value="gameStore.stats.averagePot"
                      :precision="2"
                      suffix="元"
                    />
                    <el-statistic
                      title="勝率"
                      :value="gameStore.stats.winRate"
                      :precision="1"
                      suffix="%"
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
                <span>活躍遊戲</span>
                <el-badge :value="gameStore.activeGames.length" type="primary" />
              </div>
            </template>
            <div class="active-games" v-loading="gameStore.loading.games">
              <el-empty v-if="gameStore.activeGames.length === 0" description="目前沒有活躍遊戲">
                <el-button type="primary" @click="navigateToSearch">開始搜尋遊戲</el-button>
              </el-empty>
              <div v-else class="game-list">
                <div
                  v-for="game in gameStore.activeGames.slice(0, 5)"
                  :key="game.id"
                  class="game-item"
                  @click="viewGameDetail(game)"
                >
                  <div class="game-info">
                    <el-text class="game-title">{{ game.gameType || '撲克遊戲' }}</el-text>
                    <el-text size="small" type="info">{{ formatDate(game.createdAt) }}</el-text>
                  </div>
                  <div class="game-stats">
                    <el-tag size="small" type="success">進行中</el-tag>
                    <el-text size="small">底池: {{ game.totalPot || 0 }}元</el-text>
                  </div>
                </div>
                <el-button v-if="gameStore.activeGames.length > 5" text type="primary" @click="navigateToSearch">
                  查看全部 {{ gameStore.activeGames.length }} 個活躍遊戲
                </el-button>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :span="12">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>最近遊戲</span>
                <el-button size="small" text @click="navigateToHistory">查看更多</el-button>
              </div>
            </template>
            <div class="recent-games" v-loading="gameStore.loading.games">
              <el-empty v-if="gameStore.latestGames.length === 0" description="暫無遊戲記錄">
                <el-button type="primary" @click="navigateToSearch">開始搜尋遊戲</el-button>
              </el-empty>
              <div v-else class="game-list">
                <div
                  v-for="game in gameStore.latestGames.slice(0, 5)"
                  :key="game.id"
                  class="game-item"
                  @click="viewGameDetail(game)"
                >
                  <div class="game-info">
                    <el-text class="game-title">{{ game.gameType || '撲克遊戲' }}</el-text>
                    <el-text size="small" type="info">{{ formatDate(game.createdAt) }}</el-text>
                  </div>
                  <div class="game-stats">
                    <el-tag
                      size="small"
                      :type="getStatusType(game.status)"
                    >
                      {{ getStatusText(game.status) }}
                    </el-tag>
                    <el-text size="small">底池: {{ game.totalPot || 0 }}元</el-text>
                  </div>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" style="margin-top: 20px;" v-if="gameStore.hasErrors">
        <el-col :span="24">
          <el-alert
            v-for="(error, key) in gameStore.errors"
            :key="key"
            v-if="error"
            :title="`${key}錯誤`"
            :description="error"
            type="error"
            show-icon
            closable
            @close="gameStore.clearError(key)"
          />
        </el-col>
      </el-row>
    </div>
  </Layout>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Refresh, Search, DataAnalysis, Clock } from '@element-plus/icons-vue'
import Layout from '@/components/Layout.vue'
import { useGameStore } from '@/store/game'

const router = useRouter()
const gameStore = useGameStore()

const navigateToSearch = () => {
  router.push('/search')
}

const navigateToStats = () => {
  router.push('/stats')
}

const navigateToHistory = () => {
  router.push('/history')
}

const viewGameDetail = (game) => {
  router.push(`/game/${game.id}`)
}

const loadData = async () => {
  try {
    // Fetch game list if not already loaded or needs refresh
    if (gameStore.gameList.length === 0 || gameStore.needsRefresh) {
      await gameStore.fetchGameList()
    }

    // Fetch statistics
    await gameStore.fetchStats()
  } catch (error) {
    console.error('Failed to load dashboard data:', error)
  }
}

const handleRefresh = async () => {
  gameStore.clearAllErrors()
  await loadData()
}

const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleString('zh-TW')
}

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

onMounted(() => {
  loadData()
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

.active-games,
.recent-games {
  min-height: 200px;
}

.game-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.game-item {
  padding: 16px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  background: var(--el-bg-color);
}

.game-item:hover {
  border-color: var(--el-color-primary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.game-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.game-title {
  font-weight: 600;
}

.game-stats {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* Responsive design */
@media (max-width: 768px) {
  .home-container {
    padding: 0 10px;
  }

  .welcome-content {
    padding: 10px 0;
  }

  .stats-preview {
    flex-direction: row;
    justify-content: space-around;
    gap: 10px;
  }

  .game-item {
    padding: 12px;
  }

  .game-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .game-stats {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
}
</style>