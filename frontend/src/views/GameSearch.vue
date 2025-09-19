<template>
  <Layout @refresh="handleRefresh">
    <div class="game-search-container">
      <el-row :gutter="20">
        <el-col :span="24">
          <el-card class="search-card">
            <template #header>
              <div class="card-header">
                <span>遊戲搜尋</span>
              </div>
            </template>
            <div class="search-content">
              <el-form :model="searchForm" label-width="120px" @submit.prevent="handleSearch">
                <el-row :gutter="20">
                  <el-col :span="8">
                    <el-form-item label="遊戲ID">
                      <el-input v-model="searchForm.gameId" placeholder="輸入遊戲ID" clearable />
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="遊戲類型">
                      <el-select v-model="searchForm.gameType" placeholder="選擇類型" clearable>
                        <el-option label="全部" value="" />
                        <el-option label="德州撲克" value="texas" />
                        <el-option label="奧馬哈" value="omaha" />
                        <el-option label="七張牌" value="seven-card" />
                      </el-select>
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="遊戲狀態">
                      <el-select v-model="searchForm.status" placeholder="選擇狀態" clearable>
                        <el-option label="全部" value="" />
                        <el-option label="進行中" value="active" />
                        <el-option label="已完成" value="completed" />
                        <el-option label="暫停" value="paused" />
                      </el-select>
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-row :gutter="20">
                  <el-col :span="8">
                    <el-form-item label="日期範圍">
                      <el-date-picker
                        v-model="searchForm.dateRange"
                        type="daterange"
                        range-separator="至"
                        start-placeholder="開始日期"
                        end-placeholder="結束日期"
                        value-format="YYYY-MM-DD"
                        style="width: 100%"
                      />
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="底池範圍">
                      <el-row :gutter="10">
                        <el-col :span="12">
                          <el-input-number v-model="searchForm.minPot" placeholder="最小" :min="0" controls-position="right" style="width: 100%" />
                        </el-col>
                        <el-col :span="12">
                          <el-input-number v-model="searchForm.maxPot" placeholder="最大" :min="0" controls-position="right" style="width: 100%" />
                        </el-col>
                      </el-row>
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="玩家數量">
                      <el-input-number v-model="searchForm.playerCount" placeholder="玩家數量" :min="2" :max="10" controls-position="right" style="width: 100%" />
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-row>
                  <el-col :span="24">
                    <el-form-item>
                      <el-space>
                        <el-button type="primary" @click="handleSearch" :loading="gameStore.loading.games">
                          <el-icon><Search /></el-icon>
                          搜尋
                        </el-button>
                        <el-button @click="resetSearch">
                          <el-icon><Refresh /></el-icon>
                          重置
                        </el-button>
                        <el-button type="info" @click="handleRefresh" :loading="gameStore.loading.games">
                          <el-icon><Filter /></el-icon>
                          刷新數據
                        </el-button>
                      </el-space>
                    </el-form-item>
                  </el-col>
                </el-row>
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
                <span>搜尋結果</span>
                <el-space>
                  <el-badge :value="gameStore.filteredGameCount" class="item" type="primary" />
                  <el-text size="small" type="info">
                    共 {{ gameStore.pagination.total }} 個遊戲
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
              :data="filteredGames"
              v-loading="gameStore.loading.games"
              @row-click="handleRowClick"
              style="cursor: pointer;"
              empty-text="沒有找到匹配的遊戲"
            >
              <el-table-column prop="id" label="遊戲ID" width="120" />
              <el-table-column prop="gameType" label="遊戲類型" width="120">
                <template #default="{ row }">
                  {{ getGameTypeText(row.gameType) }}
                </template>
              </el-table-column>
              <el-table-column prop="status" label="狀態" width="100">
                <template #default="{ row }">
                  <el-tag :type="getStatusType(row.status)">
                    {{ getStatusText(row.status) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="createdAt" label="創建時間" width="180">
                <template #default="{ row }">
                  {{ formatDate(row.createdAt) }}
                </template>
              </el-table-column>
              <el-table-column prop="totalPot" label="底池" width="100">
                <template #default="{ row }">
                  {{ row.totalPot || 0 }}元
                </template>
              </el-table-column>
              <el-table-column prop="playerCount" label="玩家數" width="100" />
              <el-table-column label="操作" width="180">
                <template #default="{ row }">
                  <el-space>
                    <el-button size="small" type="primary" @click.stop="viewGame(row)">
                      查看詳情
                    </el-button>
                    <el-button size="small" type="info" @click.stop="viewStats(row)">
                      統計分析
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
                @size-change="handlePageChange"
                @current-change="handlePageChange"
              />
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </Layout>
</template>

<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Search, Refresh, Filter } from '@element-plus/icons-vue'
import Layout from '@/components/Layout.vue'
import { useGameStore } from '@/store/game'

const router = useRouter()
const gameStore = useGameStore()

const searchForm = reactive({
  gameId: '',
  gameType: '',
  dateRange: [],
  status: '',
  minPot: null,
  maxPot: null,
  playerCount: null
})

const filteredGames = computed(() => gameStore.filteredGames)

const handleRefresh = async () => {
  gameStore.clearAllErrors()
  await loadGames()
}

const handleSearch = async () => {
  try {
    // Convert search form to filters
    const filters = {}

    if (searchForm.gameType) filters.gameType = searchForm.gameType
    if (searchForm.status) filters.status = searchForm.status
    if (searchForm.minPot) filters.minPot = searchForm.minPot
    if (searchForm.maxPot) filters.maxPot = searchForm.maxPot
    if (searchForm.playerCount) filters.playerCount = searchForm.playerCount
    if (searchForm.dateRange && searchForm.dateRange.length === 2) {
      filters.dateRange = searchForm.dateRange
    }

    // Update store filters
    gameStore.updateFilters(filters)

    // Fetch games with filters
    await gameStore.fetchGameList(filters)
  } catch (error) {
    console.error('Search failed:', error)
  }
}

const resetSearch = () => {
  Object.assign(searchForm, {
    gameId: '',
    gameType: '',
    dateRange: [],
    status: '',
    minPot: null,
    maxPot: null,
    playerCount: null
  })
  gameStore.clearFilters()
}

const loadGames = async () => {
  try {
    await gameStore.fetchGameList()
  } catch (error) {
    console.error('Failed to load games:', error)
  }
}

const handleRowClick = (row) => {
  viewGame(row)
}

const viewGame = (game) => {
  gameStore.setCurrentGame(game)
  router.push(`/game/${game.id}`)
}

const viewStats = (game) => {
  router.push(`/stats?gameId=${game.id}`)
}

const handlePageChange = (page) => {
  gameStore.setPagination(page)
  gameStore.fetchGameList(gameStore.currentFilters, page)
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

const getGameTypeText = (type) => {
  const types = {
    'texas': '德州撲克',
    'omaha': '奧馬哈',
    'seven-card': '七張牌'
  }
  return types[type] || type
}

const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleString('zh-TW')
}

// Watch for changes in the gameId search field
watch(() => searchForm.gameId, (newGameId) => {
  if (newGameId) {
    // Search for specific game by ID
    const game = gameStore.gameList.find(g => g.id === newGameId)
    if (game) {
      viewGame(game)
    }
  }
})

onMounted(() => {
  loadGames()
})
</script>

<style scoped>
.game-search-container {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-content {
  padding: 20px 0;
}

.el-table {
  margin-top: 20px;
}

.item {
  margin-left: 10px;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  padding: 20px 0;
}

/* Responsive design */
@media (max-width: 768px) {
  .search-content :deep(.el-form-item__label) {
    font-size: 12px;
  }

  .pagination-container {
    padding: 10px 0;
  }

  .pagination-container :deep(.el-pagination) {
    font-size: 12px;
  }
}
</style>