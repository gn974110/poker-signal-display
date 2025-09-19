<template>
  <Layout @refresh="handleRefresh">
    <div class="game-history-container">
      <el-row :gutter="20">
        <el-col :span="24">
          <el-card class="filter-card">
            <template #header>
              <div class="card-header">
                <span>遊戲歷史</span>
                <el-space>
                  <el-button type="info" size="small" @click="handleRefresh" :loading="gameStore.loading.games">
                    <el-icon><Refresh /></el-icon>
                    刷新
                  </el-button>
                  <el-button type="primary" size="small" @click="exportHistory" :disabled="historyData.length === 0">
                    <el-icon><Download /></el-icon>
                    匯出
                  </el-button>
                </el-space>
              </div>
            </template>
            <div class="filter-content">
              <el-form :model="filterForm" :inline="true">
                <el-form-item label="時間範圍">
                  <el-date-picker
                    v-model="filterForm.dateRange"
                    type="datetimerange"
                    range-separator="至"
                    start-placeholder="開始時間"
                    end-placeholder="結束時間"
                    value-format="YYYY-MM-DD HH:mm:ss"
                  />
                </el-form-item>
                <el-form-item label="遊戲類型">
                  <el-select v-model="filterForm.gameType" placeholder="選擇類型">
                    <el-option label="全部" value="" />
                    <el-option label="德州撲克" value="texas" />
                    <el-option label="奧馬哈" value="omaha" />
                    <el-option label="七張牌" value="seven-card" />
                  </el-select>
                </el-form-item>
                <el-form-item label="狀態">
                  <el-select v-model="filterForm.status" placeholder="選擇狀態">
                    <el-option label="全部" value="" />
                    <el-option label="已完成" value="completed" />
                    <el-option label="進行中" value="active" />
                    <el-option label="暫停" value="paused" />
                  </el-select>
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="loadHistory" :loading="gameStore.loading.games">
                    查詢
                  </el-button>
                  <el-button @click="resetFilter">
                    重置
                  </el-button>
                </el-form-item>
              </el-form>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" style="margin-top: 20px;">
        <el-col :span="24">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>歷史記錄</span>
                <el-space>
                  <el-text size="small" type="info">
                    共 {{ gameStore.pagination.total }} 個遊戲，顯示 {{ historyData.length }} 個
                  </el-text>
                </el-space>
              </div>
            </template>
            <div v-if="gameStore.hasErrors" style="margin-bottom: 16px">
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
            </div>
            <el-table
              :data="historyData"
              v-loading="gameStore.loading.games"
              @row-click="handleRowClick"
              style="cursor: pointer;"
              empty-text="沒有找到遊戲歷史記錄"
            >
              <el-table-column prop="id" label="遊戲ID" width="120" />
              <el-table-column prop="gameType" label="類型" width="100">
                <template #default="{ row }">
                  {{ getGameTypeText(row.gameType) }}
                </template>
              </el-table-column>
              <el-table-column prop="createdAt" label="開始時間" width="180">
                <template #default="{ row }">
                  {{ formatDate(row.createdAt) }}
                </template>
              </el-table-column>
              <el-table-column prop="updatedAt" label="更新時間" width="180">
                <template #default="{ row }">
                  {{ formatDate(row.updatedAt) }}
                </template>
              </el-table-column>
              <el-table-column label="持續時間" width="120">
                <template #default="{ row }">
                  {{ calculateDuration(row.createdAt, row.updatedAt) }}
                </template>
              </el-table-column>
              <el-table-column prop="playerCount" label="玩家數" width="100" />
              <el-table-column prop="totalPot" label="底池" width="100">
                <template #default="{ row }">
                  {{ row.totalPot || 0 }}元
                </template>
              </el-table-column>
              <el-table-column prop="status" label="狀態" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.status === 'completed' ? 'success' : 'info'">
                    {{ getStatusText(row.status) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="180">
                <template #default="{ row }">
                  <el-space>
                    <el-button size="small" type="primary" @click.stop="viewDetail(row)">
                      詳情
                    </el-button>
                    <el-button size="small" type="info" @click.stop="viewReplay(row)">
                      回放
                    </el-button>
                    <el-button size="small" type="success" @click.stop="viewStats(row)">
                      統計
                    </el-button>
                  </el-space>
                </template>
              </el-table-column>
            </el-table>

            <!-- Pagination -->
            <div class="pagination-container" v-if="gameStore.pagination.total > 0">
              <el-pagination
                v-model:current-page="gameStore.pagination.page"
                v-model:page-size="gameStore.pagination.pageSize"
                :page-sizes="[10, 20, 50, 100]"
                :total="gameStore.pagination.total"
                layout="total, sizes, prev, pager, next, jumper"
                @size-change="handleSizeChange"
                @current-change="handleCurrentChange"
              />
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </Layout>
</template>

<script setup>
import { reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Download, Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import Layout from '@/components/Layout.vue'
import { useGameStore } from '@/store/game'

const router = useRouter()
const gameStore = useGameStore()

const filterForm = reactive({
  dateRange: [],
  gameType: '',
  status: 'completed' // Only show completed games in history
})

// Use computed properties from gameStore
const historyData = computed(() => {
  // Filter to show only completed games by default
  return gameStore.filteredGames.filter(game =>
    filterForm.status === '' || game.status === filterForm.status
  )
})

const handleRefresh = async () => {
  gameStore.clearAllErrors()
  await loadHistory()
}

const loadHistory = async () => {
  try {
    // Convert filter form to store filters
    const filters = {
      status: filterForm.status || 'completed'
    }

    if (filterForm.gameType) filters.gameType = filterForm.gameType
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      filters.dateRange = filterForm.dateRange.map(date => new Date(date))
    }

    // Update store filters
    gameStore.updateFilters(filters)

    // Fetch games with filters
    await gameStore.fetchGameList(filters, gameStore.pagination.page)
  } catch (error) {
    console.error('Failed to load history:', error)
    ElMessage.error('載入遊戲歷史失敗')
  }
}

const resetFilter = () => {
  Object.assign(filterForm, {
    dateRange: [],
    gameType: '',
    status: 'completed'
  })
  gameStore.clearFilters()
  gameStore.updateFilters({ status: 'completed' })
  gameStore.setPagination(1)
}

const handleSizeChange = (size) => {
  gameStore.pagination.pageSize = size
  gameStore.setPagination(1)
  loadHistory()
}

const handleCurrentChange = (page) => {
  gameStore.setPagination(page)
  loadHistory()
}

const handleRowClick = (row) => {
  viewDetail(row)
}

const viewDetail = (game) => {
  gameStore.setCurrentGame(game)
  router.push(`/game/${game.id}`)
}

const viewReplay = (game) => {
  // TODO: Implement replay functionality
  ElMessage.info('回放功能開發中...')
  console.log('View replay for game:', game.id)
}

const viewStats = (game) => {
  router.push(`/stats?gameId=${game.id}`)
}

const exportHistory = () => {
  try {
    // Create CSV content
    const csvContent = createCSVContent(historyData.value)

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `game_history_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    ElMessage.success('遊戲歷史已匯出')
  } catch (error) {
    console.error('Export failed:', error)
    ElMessage.error('匯出失敗')
  }
}

const createCSVContent = (data) => {
  const headers = ['遊戲ID', '遊戲類型', '開始時間', '結束時間', '持續時間', '玩家數', '底池', '狀態']
  const csvRows = [headers.join(',')]

  data.forEach(game => {
    const row = [
      game.id || '',
      getGameTypeText(game.gameType) || '',
      formatDate(game.createdAt) || '',
      formatDate(game.updatedAt) || '',
      calculateDuration(game.createdAt, game.updatedAt) || '',
      game.playerCount || '',
      game.totalPot || 0,
      getStatusText(game.status) || ''
    ]
    csvRows.push(row.join(','))
  })

  return csvRows.join('\n')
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

const formatDuration = (minutes) => {
  if (!minutes) return ''
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
}

onMounted(() => {
  // Set default filter to completed games
  gameStore.updateFilters({ status: 'completed' })
  loadHistory()
})
</script>

<style scoped>
.game-history-container {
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

.el-table {
  margin-top: 20px;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  padding: 20px 0;
}

/* Responsive design */
@media (max-width: 768px) {
  .filter-content :deep(.el-form-item) {
    margin-bottom: 10px;
  }

  .filter-content :deep(.el-form-item__label) {
    font-size: 12px;
  }

  .pagination-container {
    padding: 10px 0;
  }

  .pagination-container :deep(.el-pagination) {
    font-size: 12px;
  }

  .card-header {
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }
}
</style>