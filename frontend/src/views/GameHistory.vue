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
                  <el-button type="primary" size="small" @click="exportHistory">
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
                <el-form-item>
                  <el-button type="primary" @click="loadHistory" :loading="loading">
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
                <el-pagination
                  v-model:current-page="pagination.currentPage"
                  v-model:page-size="pagination.pageSize"
                  :page-sizes="[10, 20, 50, 100]"
                  :total="pagination.total"
                  layout="total, sizes, prev, pager, next, jumper"
                  @size-change="handleSizeChange"
                  @current-change="handleCurrentChange"
                  small
                />
              </div>
            </template>
            <el-table
              :data="historyData"
              v-loading="loading"
              @row-click="handleRowClick"
              style="cursor: pointer;"
            >
              <el-table-column prop="id" label="遊戲ID" width="120" />
              <el-table-column prop="title" label="遊戲名稱" />
              <el-table-column prop="gameType" label="類型" width="100">
                <template #default="{ row }">
                  {{ getGameTypeText(row.gameType) }}
                </template>
              </el-table-column>
              <el-table-column prop="startTime" label="開始時間" width="180" />
              <el-table-column prop="endTime" label="結束時間" width="180" />
              <el-table-column prop="duration" label="持續時間" width="120">
                <template #default="{ row }">
                  {{ formatDuration(row.duration) }}
                </template>
              </el-table-column>
              <el-table-column prop="playerCount" label="玩家數" width="100" />
              <el-table-column prop="winner" label="獲勝者" width="120" />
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
          </el-card>
        </el-col>
      </el-row>
    </div>
  </Layout>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Download } from '@element-plus/icons-vue'
import Layout from '@/components/Layout.vue'

const router = useRouter()
const loading = ref(false)

const filterForm = reactive({
  dateRange: [],
  gameType: ''
})

const pagination = reactive({
  currentPage: 1,
  pageSize: 20,
  total: 0
})

const historyData = ref([])

const handleRefresh = () => {
  loadHistory()
}

const loadHistory = async () => {
  loading.value = true
  try {
    // TODO: Implement actual API call
    console.log('Loading history with filters:', filterForm, 'pagination:', pagination)

    // Mock data for now
    historyData.value = [
      {
        id: 'G001',
        title: '德州撲克 - 桌1',
        gameType: 'texas',
        startTime: '2025-09-19 14:30:00',
        endTime: '2025-09-19 16:45:00',
        duration: 135, // minutes
        playerCount: 6,
        winner: 'Player001'
      },
      {
        id: 'G002',
        title: '德州撲克 - 桌2',
        gameType: 'texas',
        startTime: '2025-09-19 13:15:00',
        endTime: '2025-09-19 14:20:00',
        duration: 65,
        playerCount: 4,
        winner: 'Player003'
      }
    ]
    pagination.total = 50
  } catch (error) {
    console.error('Failed to load history:', error)
  } finally {
    loading.value = false
  }
}

const resetFilter = () => {
  Object.assign(filterForm, {
    dateRange: [],
    gameType: ''
  })
  pagination.currentPage = 1
  loadHistory()
}

const handleSizeChange = (size) => {
  pagination.pageSize = size
  loadHistory()
}

const handleCurrentChange = (page) => {
  pagination.currentPage = page
  loadHistory()
}

const handleRowClick = (row) => {
  viewDetail(row)
}

const viewDetail = (game) => {
  router.push(`/game/${game.id}`)
}

const viewReplay = (game) => {
  // TODO: Implement replay functionality
  console.log('View replay for game:', game.id)
}

const viewStats = (game) => {
  router.push(`/stats?gameId=${game.id}`)
}

const exportHistory = () => {
  // TODO: Implement export functionality
  console.log('Export history')
}

const getGameTypeText = (type) => {
  const types = {
    'texas': '德州撲克',
    'omaha': '奧馬哈',
    'seven-card': '七張牌'
  }
  return types[type] || type
}

const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
}

onMounted(() => {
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
</style>