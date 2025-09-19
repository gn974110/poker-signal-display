<template>
  <div class="poker-container">
    <!-- 頁面標題 -->
    <div class="page-header">
      <h1>撲克遊戲</h1>
      <p>管理和查看您的德州撲克遊戲記錄</p>
    </div>

    <!-- 操作工具欄 -->
    <el-card class="toolbar-card">
      <div class="toolbar">
        <div class="toolbar-left">
          <el-button type="primary" @click="handleCreateGame">
            <el-icon><Plus /></el-icon>
            新建遊戲
          </el-button>
          <el-button @click="handleRefresh">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
        <div class="toolbar-right">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索遊戲..."
            clearable
            style="width: 200px"
            @input="handleSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>
      </div>
    </el-card>

    <!-- 遊戲列表 -->
    <el-card class="games-card">
      <el-table
        v-loading="loading"
        :data="filteredGames"
        stripe
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="遊戲ID" width="80" />
        <el-table-column prop="title" label="遊戲名稱" min-width="150" />
        <el-table-column prop="gameType" label="遊戲類型" width="120">
          <template #default="{ row }">
            <el-tag type="primary">{{ row.gameType }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="playerCount" label="玩家數" width="100" />
        <el-table-column prop="blinds" label="盲注" width="120" />
        <el-table-column prop="result" label="結果" width="100">
          <template #default="{ row }">
            <el-tag :type="getResultType(row.result)">
              {{ getResultText(row.result) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="profit" label="收益" width="120">
          <template #default="{ row }">
            <span :class="getProfitClass(row.profit)">
              {{ formatProfit(row.profit) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="duration" label="時長" width="100">
          <template #default="{ row }">
            {{ formatDuration(row.duration) }}
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="開始時間" width="160">
          <template #default="{ row }">
            {{ formatTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="text" @click="handleViewGame(row)">
              <el-icon><View /></el-icon>
              查看
            </el-button>
            <el-button type="text" @click="handleEditGame(row)">
              <el-icon><Edit /></el-icon>
              編輯
            </el-button>
            <el-button
              type="text"
              class="danger-text"
              @click="handleDeleteGame(row)"
            >
              <el-icon><Delete /></el-icon>
              刪除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分頁 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="totalGames"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 遊戲詳情對話框 -->
    <el-dialog
      v-model="gameDialogVisible"
      :title="dialogTitle"
      width="600px"
      :close-on-click-modal="false"
    >
      <GameForm
        v-if="gameDialogVisible"
        :game="currentGame"
        :mode="dialogMode"
        @submit="handleGameSubmit"
        @cancel="gameDialogVisible = false"
      />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus,
  Refresh,
  Search,
  View,
  Edit,
  Delete
} from '@element-plus/icons-vue'
import { pokerApi } from '@/api'
import GameForm from '@/components/GameForm.vue'

// 響應式數據
const loading = ref(false)
const searchKeyword = ref('')
const games = ref([])
const selectedGames = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const totalGames = ref(0)

// 對話框相關
const gameDialogVisible = ref(false)
const dialogMode = ref('create') // 'create', 'edit', 'view'
const currentGame = ref(null)

// 計算屬性
const filteredGames = computed(() => {
  if (!searchKeyword.value) return games.value

  return games.value.filter(game =>
    game.title.toLowerCase().includes(searchKeyword.value.toLowerCase()) ||
    game.gameType.toLowerCase().includes(searchKeyword.value.toLowerCase())
  )
})

const dialogTitle = computed(() => {
  switch (dialogMode.value) {
    case 'create':
      return '新建遊戲'
    case 'edit':
      return '編輯遊戲'
    case 'view':
      return '查看遊戲'
    default:
      return '遊戲信息'
  }
})

// 方法
const loadGames = async () => {
  loading.value = true
  try {
    // 模擬數據 - 實際應用中會調用 API
    const mockData = {
      data: [
        {
          id: 1,
          title: '德州撲克 - 桌次 #001',
          gameType: '德州撲克',
          playerCount: 6,
          blinds: '10/20',
          result: 'win',
          profit: 250,
          duration: 7200, // 秒
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
        },
        {
          id: 2,
          title: '德州撲克 - 桌次 #002',
          gameType: '德州撲克',
          playerCount: 8,
          blinds: '25/50',
          result: 'lose',
          profit: -150,
          duration: 5400,
          createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000)
        },
        {
          id: 3,
          title: '德州撲克 - 桌次 #003',
          gameType: '德州撲克',
          playerCount: 9,
          blinds: '50/100',
          result: 'win',
          profit: 480,
          duration: 9600,
          createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000)
        }
      ],
      total: 3
    }

    games.value = mockData.data
    totalGames.value = mockData.total
  } catch (error) {
    console.error('載入遊戲列表失敗:', error)
    ElMessage.error('載入遊戲列表失敗')
  } finally {
    loading.value = false
  }
}

const handleCreateGame = () => {
  currentGame.value = null
  dialogMode.value = 'create'
  gameDialogVisible.value = true
}

const handleViewGame = (game) => {
  currentGame.value = game
  dialogMode.value = 'view'
  gameDialogVisible.value = true
}

const handleEditGame = (game) => {
  currentGame.value = { ...game }
  dialogMode.value = 'edit'
  gameDialogVisible.value = true
}

const handleDeleteGame = async (game) => {
  try {
    await ElMessageBox.confirm(
      `確定要刪除遊戲 "${game.title}" 嗎？`,
      '確認刪除',
      {
        confirmButtonText: '確定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    // 這裡應該調用 API 刪除遊戲
    games.value = games.value.filter(g => g.id !== game.id)
    totalGames.value--

    ElMessage.success('遊戲已刪除')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('刪除遊戲失敗:', error)
      ElMessage.error('刪除遊戲失敗')
    }
  }
}

const handleRefresh = () => {
  loadGames()
}

const handleSearch = () => {
  // 搜索已在 computed 中處理
}

const handleSelectionChange = (selection) => {
  selectedGames.value = selection
}

const handleSizeChange = (size) => {
  pageSize.value = size
  loadGames()
}

const handleCurrentChange = (page) => {
  currentPage.value = page
  loadGames()
}

const handleGameSubmit = async (gameData) => {
  try {
    if (dialogMode.value === 'create') {
      // 創建新遊戲
      const newGame = {
        id: Date.now(),
        ...gameData,
        createdAt: new Date()
      }
      games.value.unshift(newGame)
      totalGames.value++
      ElMessage.success('遊戲創建成功')
    } else if (dialogMode.value === 'edit') {
      // 更新遊戲
      const index = games.value.findIndex(g => g.id === currentGame.value.id)
      if (index !== -1) {
        games.value[index] = { ...games.value[index], ...gameData }
      }
      ElMessage.success('遊戲更新成功')
    }
    gameDialogVisible.value = false
  } catch (error) {
    console.error('保存遊戲失敗:', error)
    ElMessage.error('保存遊戲失敗')
  }
}

// 工具方法
const getResultType = (result) => {
  switch (result) {
    case 'win':
      return 'success'
    case 'lose':
      return 'danger'
    default:
      return 'info'
  }
}

const getResultText = (result) => {
  switch (result) {
    case 'win':
      return '勝利'
    case 'lose':
      return '失敗'
    default:
      return '平局'
  }
}

const getProfitClass = (profit) => {
  if (profit > 0) return 'profit-positive'
  if (profit < 0) return 'profit-negative'
  return 'profit-neutral'
}

const formatProfit = (profit) => {
  const sign = profit > 0 ? '+' : ''
  return `${sign}$${profit}`
}

const formatDuration = (duration) => {
  const hours = Math.floor(duration / 3600)
  const minutes = Math.floor((duration % 3600) / 60)
  return `${hours}h ${minutes}m`
}

const formatTime = (time) => {
  if (!time) return '-'
  const date = new Date(time)
  return date.toLocaleString('zh-TW')
}

// 組件掛載時載入數據
onMounted(() => {
  loadGames()
})
</script>

<style scoped>
.poker-container {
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

.toolbar-card {
  margin-bottom: 20px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.toolbar-left {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.games-card {
  margin-bottom: 20px;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.danger-text {
  color: #f56c6c;
}

.danger-text:hover {
  color: #f56c6c !important;
}

.profit-positive {
  color: #67c23a;
  font-weight: 500;
}

.profit-negative {
  color: #f56c6c;
  font-weight: 500;
}

.profit-neutral {
  color: #909399;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .poker-container {
    padding: 10px;
  }

  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .toolbar-left {
    justify-content: center;
  }

  .toolbar-right {
    text-align: center;
  }

  .toolbar-right .el-input {
    width: 100% !important;
  }
}
</style>