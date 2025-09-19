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
                      <el-input v-model="searchForm.gameId" placeholder="輸入遊戲ID" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="日期範圍">
                      <el-date-picker
                        v-model="searchForm.dateRange"
                        type="daterange"
                        range-separator="至"
                        start-placeholder="開始日期"
                        end-placeholder="結束日期"
                        value-format="YYYY-MM-DD"
                      />
                    </el-form-item>
                  </el-col>
                  <el-col :span="8">
                    <el-form-item label="遊戲狀態">
                      <el-select v-model="searchForm.status" placeholder="選擇狀態">
                        <el-option label="全部" value="" />
                        <el-option label="進行中" value="active" />
                        <el-option label="已結束" value="finished" />
                        <el-option label="暫停" value="paused" />
                      </el-select>
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-row>
                  <el-col :span="24">
                    <el-form-item>
                      <el-space>
                        <el-button type="primary" @click="handleSearch" :loading="loading">
                          <el-icon><Search /></el-icon>
                          搜尋
                        </el-button>
                        <el-button @click="resetSearch">
                          <el-icon><Refresh /></el-icon>
                          重置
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
                <el-badge :value="searchResults.length" class="item" type="primary" />
              </div>
            </template>
            <el-table
              :data="searchResults"
              v-loading="loading"
              @row-click="handleRowClick"
              style="cursor: pointer;"
            >
              <el-table-column prop="id" label="遊戲ID" width="120" />
              <el-table-column prop="title" label="遊戲名稱" />
              <el-table-column prop="status" label="狀態" width="100">
                <template #default="{ row }">
                  <el-tag :type="getStatusType(row.status)">
                    {{ getStatusText(row.status) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="startTime" label="開始時間" width="180" />
              <el-table-column prop="playerCount" label="玩家數" width="100" />
              <el-table-column label="操作" width="150">
                <template #default="{ row }">
                  <el-space>
                    <el-button size="small" type="primary" @click.stop="viewGame(row)">
                      查看
                    </el-button>
                    <el-button size="small" type="info" @click.stop="viewStats(row)">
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
import { Search, Refresh } from '@element-plus/icons-vue'
import Layout from '@/components/Layout.vue'

const router = useRouter()
const loading = ref(false)

const searchForm = reactive({
  gameId: '',
  dateRange: [],
  status: ''
})

const searchResults = ref([])

const handleRefresh = () => {
  handleSearch()
}

const handleSearch = async () => {
  loading.value = true
  try {
    // TODO: Implement actual search API call
    console.log('Searching with filters:', searchForm)

    // Mock data for now
    searchResults.value = [
      {
        id: 'G001',
        title: '德州撲克 - 桌1',
        status: 'active',
        startTime: '2025-09-19 14:30:00',
        playerCount: 6
      },
      {
        id: 'G002',
        title: '德州撲克 - 桌2',
        status: 'finished',
        startTime: '2025-09-19 13:15:00',
        playerCount: 4
      }
    ]
  } catch (error) {
    console.error('Search failed:', error)
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  Object.assign(searchForm, {
    gameId: '',
    dateRange: [],
    status: ''
  })
  searchResults.value = []
}

const handleRowClick = (row) => {
  viewGame(row)
}

const viewGame = (game) => {
  router.push(`/game/${game.id}`)
}

const viewStats = (game) => {
  router.push(`/stats?gameId=${game.id}`)
}

const getStatusType = (status) => {
  const types = {
    'active': 'success',
    'finished': 'info',
    'paused': 'warning'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    'active': '進行中',
    'finished': '已結束',
    'paused': '暫停'
  }
  return texts[status] || status
}

onMounted(() => {
  // Load initial data if needed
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
</style>