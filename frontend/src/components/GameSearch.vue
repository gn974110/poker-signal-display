<template>
  <div class="game-search">
    <!-- 進階篩選面板 -->
    <advanced-filter-panel
      v-if="showAdvancedFilter"
      :loading="isLoading"
      @filter-change="handleFilterChange"
      @apply-filters="handleAdvancedFilter"
      @reset-filters="handleResetFilters"
    />

    <!-- 基本搜尋卡片 -->
    <el-card class="search-card" shadow="never">
      <template #header>
        <div class="card-header">
          <h3>遊戲搜尋</h3>
          <div class="header-actions">
            <el-button
              type="text"
              size="small"
              @click="toggleAdvancedFilter"
            >
              <el-icon>
                <Filter v-if="!showAdvancedFilter" />
                <Close v-else />
              </el-icon>
              {{ showAdvancedFilter ? '關閉進階篩選' : '進階篩選' }}
            </el-button>
          </div>
        </div>
      </template>

      <!-- 搜尋表單 -->
      <el-form
        ref="searchFormRef"
        :model="searchForm"
        :rules="searchRules"
        label-width="100px"
        @submit.prevent="handleSearch"
      >
        <el-row :gutter="20">
          <!-- 局號搜尋 -->
          <el-col :span="12">
            <el-form-item label="局號" prop="roundId">
              <el-input
                v-model="searchForm.roundId"
                placeholder="請輸入局號，例如：B240920001"
                clearable
                @keyup.enter="handleSearch"
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>

          <!-- 快速日期範圍（簡化版） -->
          <el-col :span="12">
            <el-form-item label="日期範圍" prop="dateRange">
              <el-date-picker
                v-model="searchForm.dateRange"
                type="datetimerange"
                range-separator="至"
                start-placeholder="開始日期"
                end-placeholder="結束日期"
                format="YYYY-MM-DD HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <!-- 遊戲結果篩選 -->
          <el-col :span="12">
            <el-form-item label="遊戲結果" prop="result">
              <el-select
                v-model="searchForm.result"
                placeholder="請選擇遊戲結果"
                clearable
                style="width: 100%"
              >
                <el-option
                  v-for="result in resultTypes"
                  :key="result.value"
                  :label="result.label"
                  :value="result.value"
                />
              </el-select>
            </el-form-item>
          </el-col>

          <!-- 排序方式 -->
          <el-col :span="12">
            <el-form-item label="排序方式" prop="orderBy">
              <el-select
                v-model="searchForm.orderBy"
                placeholder="請選擇排序方式"
                style="width: 100%"
              >
                <el-option label="時間升序" value="createTime_asc" />
                <el-option label="時間降序" value="createTime_desc" />
                <el-option label="局號升序" value="roundId_asc" />
                <el-option label="局號降序" value="roundId_desc" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 搜尋按鈕 -->
        <el-row>
          <el-col :span="24">
            <el-form-item>
              <el-button
                type="primary"
                :loading="isLoading"
                @click="handleSearch"
              >
                <el-icon><Search /></el-icon>
                搜尋
              </el-button>
              <el-button @click="handleReset">
                <el-icon><Refresh /></el-icon>
                重置
              </el-button>
              <el-button
                v-if="hasActiveFilters"
                type="warning"
                @click="clearAllFilters"
              >
                清除所有篩選
              </el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- 搜尋結果 -->
    <el-card v-if="searchResults.length > 0" class="results-card" shadow="never">
      <template #header>
        <div class="card-header">
          <h4>
            搜尋結果 ({{ pagination.total }} 筆)
            <el-tag v-if="showAdvancedFilter && hasActiveFilters" type="success" size="small" class="filter-indicator">
              已套用 {{ activeFilterCount }} 個篩選條件
            </el-tag>
          </h4>
        </div>
      </template>

      <!-- 結果列表 -->
      <el-table
        :data="searchResults"
        stripe
        :loading="loading"
        @row-click="handleRowClick"
        style="cursor: pointer"
      >
        <el-table-column prop="roundId" label="局號" min-width="120" />
        <el-table-column prop="createTime" label="建立時間" min-width="160" />
        <el-table-column prop="result" label="遊戲結果" min-width="100">
          <template #default="{ row }">
            <el-tag
              :type="getResultTagType(row.result)"
              effect="plain"
            >
              {{ getResultLabel(row.result) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="bankerScore" label="莊家點數" min-width="100" />
        <el-table-column prop="playerScore" label="閒家點數" min-width="100" />
        <el-table-column label="操作" min-width="120">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              @click.stop="viewGameDetail(row.roundId)"
            >
              查看詳情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分頁 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 空狀態 -->
    <el-empty
      v-else-if="showEmpty"
      description="暫無搜尋結果"
      :image-size="100"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { Search, Refresh, Filter, Close } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import AdvancedFilterPanel from './filters/AdvancedFilterPanel.vue'
import { useAdvancedFilter } from '../composables/useAdvancedFilter.js'

// Props
const props = defineProps({
  // 是否顯示在獨立頁面
  standalone: {
    type: Boolean,
    default: true
  }
})

// Emits
const emit = defineEmits(['game-selected', 'search-results'])

// 使用進階篩選組合式函數
const {
  isLoading,
  filters: advancedFilters,
  searchResults: advancedSearchResults,
  pagination: advancedPagination,
  hasActiveFilters,
  activeFilterCount,
  activeFilters,
  applyFilters,
  resetFilters,
  removeFilter,
  performSearch,
  handlePageChange: advancedHandlePageChange,
  handleSizeChange: advancedHandleSizeChange,
  loadFiltersFromStorage
} = useAdvancedFilter()

// 響應式數據
const searchFormRef = ref()
const showEmpty = ref(false)
const showAdvancedFilter = ref(false)

// 搜尋表單
const searchForm = reactive({
  roundId: '',
  dateRange: [],
  result: '',
  orderBy: 'createTime_desc'
})

// 表單驗證規則
const searchRules = {
  roundId: [
    {
      pattern: /^[A-Z]\d{9}$/,
      message: '局號格式不正確，應為1個字母 + 9個數字',
      trigger: 'blur'
    }
  ]
}

// 統一的搜尋結果（優先使用進階篩選結果）
const searchResults = computed(() => {
  return showAdvancedFilter.value ? advancedSearchResults.value : basicSearchResults.value
})

// 基本搜尋結果
const basicSearchResults = ref([])

// 統一的分頁信息
const pagination = computed(() => {
  return showAdvancedFilter.value ? advancedPagination : basicPagination
})

// 基本搜尋分頁信息
const basicPagination = reactive({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

// 遊戲結果類型 (模擬數據，實際會從API獲取)
const resultTypes = ref([
  { value: 'BANKER', label: '莊贏' },
  { value: 'PLAYER', label: '閒贏' },
  { value: 'TIE', label: '和局' },
  { value: 'BANKER_PAIR', label: '莊對' },
  { value: 'PLAYER_PAIR', label: '閒對' }
])

// 計算屬性
const hasSearched = computed(() => {
  return searchResults.value.length > 0 || showEmpty.value
})

// 進階篩選相關方法
const toggleAdvancedFilter = () => {
  showAdvancedFilter.value = !showAdvancedFilter.value

  // 如果開啟進階篩選，載入已儲存的篩選條件
  if (showAdvancedFilter.value) {
    loadFiltersFromStorage()
  }
}

const handleFilterChange = (filters) => {
  // 篩選條件改變時的處理邏輯
  console.log('篩選條件已改變:', filters)
}

const handleAdvancedFilter = async (filters) => {
  try {
    showEmpty.value = false
    await applyFilters(true)

    // 發送搜尋結果事件
    emit('search-results', {
      results: advancedSearchResults.value,
      pagination: advancedPagination
    })

    if (advancedSearchResults.value.length === 0) {
      showEmpty.value = true
      ElMessage.info('未找到符合條件的遊戲記錄')
    }
  } catch (error) {
    console.error('進階篩選錯誤:', error)
    ElMessage.error('套用篩選失敗，請稍後再試')
    showEmpty.value = true
  }
}

const handleResetFilters = () => {
  resetFilters()
  showEmpty.value = false
  ElMessage.success('篩選條件已重置')
}

const clearAllFilters = () => {
  if (showAdvancedFilter.value) {
    resetFilters()
  } else {
    handleReset()
  }
}

// 基本搜尋方法
const handleSearch = async () => {
  try {
    // 如果使用進階篩選，則調用進階篩選的搜尋
    if (showAdvancedFilter.value) {
      await handleAdvancedFilter(advancedFilters)
      return
    }

    // 表單驗證
    if (!await validateForm()) return

    isLoading.value = true
    showEmpty.value = false

    // 構建查詢參數
    const params = buildSearchParams()

    // 模擬API調用 (實際會調用後端API)
    const response = await mockApiSearch(params)

    if (response.success) {
      basicSearchResults.value = response.data
      basicPagination.total = response.pagination.total
      basicPagination.totalPages = response.pagination.totalPages

      // 發送搜尋結果事件
      emit('search-results', {
        results: response.data,
        pagination: response.pagination
      })

      if (response.data.length === 0) {
        showEmpty.value = true
        ElMessage.info('未找到符合條件的遊戲記錄')
      }
    } else {
      throw new Error(response.error.message)
    }
  } catch (error) {
    console.error('Search error:', error)
    ElMessage.error(`搜尋失敗：${error.message}`)
    showEmpty.value = true
  } finally {
    isLoading.value = false
  }
}

const handleReset = () => {
  searchFormRef.value?.resetFields()
  basicSearchResults.value = []
  showEmpty.value = false
  basicPagination.page = 1
  basicPagination.total = 0
}

const validateForm = async () => {
  try {
    await searchFormRef.value?.validate()
    return true
  } catch (error) {
    return false
  }
}

const buildSearchParams = () => {
  const params = {
    page: basicPagination.page,
    limit: basicPagination.limit,
    orderBy: searchForm.orderBy
  }

  if (searchForm.roundId) {
    params.roundId = searchForm.roundId.trim()
  }

  if (searchForm.dateRange && searchForm.dateRange.length === 2) {
    params.startTime = searchForm.dateRange[0]
    params.endTime = searchForm.dateRange[1]
  }

  if (searchForm.result) {
    params.result = searchForm.result
  }

  return params
}

// 模擬API搜尋 (實際會替換為真實API調用)
const mockApiSearch = async (params) => {
  await new Promise(resolve => setTimeout(resolve, 800)) // 模擬網路延遲

  const mockData = [
    {
      roundId: 'B240920001',
      createTime: '2024-09-20 14:30:15',
      result: 'BANKER',
      bankerScore: 8,
      playerScore: 6
    },
    {
      roundId: 'B240920002',
      createTime: '2024-09-20 14:35:22',
      result: 'PLAYER',
      bankerScore: 5,
      playerScore: 7
    },
    {
      roundId: 'B240920003',
      createTime: '2024-09-20 14:40:18',
      result: 'TIE',
      bankerScore: 9,
      playerScore: 9
    }
  ]

  return {
    success: true,
    data: mockData,
    pagination: {
      page: 1,
      limit: 20,
      total: 3,
      totalPages: 1
    }
  }
}

const handleRowClick = (row) => {
  emit('game-selected', row.roundId)
}

const viewGameDetail = (roundId) => {
  emit('game-selected', roundId)
}

const handlePageChange = (page) => {
  if (showAdvancedFilter.value) {
    advancedHandlePageChange(page)
  } else {
    basicPagination.page = page
    handleSearch()
  }
}

const handleSizeChange = (size) => {
  if (showAdvancedFilter.value) {
    advancedHandleSizeChange(size)
  } else {
    basicPagination.limit = size
    basicPagination.page = 1
    handleSearch()
  }
}

const getResultTagType = (result) => {
  const types = {
    'BANKER': 'danger',
    'PLAYER': 'primary',
    'TIE': 'warning',
    'BANKER_PAIR': 'danger',
    'PLAYER_PAIR': 'primary'
  }
  return types[result] || 'info'
}

const getResultLabel = (result) => {
  const labels = {
    'BANKER': '莊贏',
    'PLAYER': '閒贏',
    'TIE': '和局',
    'BANKER_PAIR': '莊對',
    'PLAYER_PAIR': '閒對'
  }
  return labels[result] || result
}

// 生命週期
onMounted(async () => {
  // 載入遊戲結果類型 (實際會從API獲取)
  // await loadResultTypes()
})
</script>

<style scoped>
.game-search {
  max-width: 1200px;
  margin: 0 auto;
}

.search-card,
.results-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.card-header h3,
.card-header h4 {
  margin: 0;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 10px;
}

.filter-indicator {
  margin-left: 8px;
}

.pagination-container {
  margin-top: 20px;
  text-align: center;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .game-search {
    padding: 0 10px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .card-header h3,
  .card-header h4 {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .header-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .filter-indicator {
    margin-left: 0;
    margin-top: 4px;
  }

  :deep(.el-col) {
    margin-bottom: 10px;
  }

  :deep(.el-table) {
    font-size: 12px;
  }

  :deep(.el-pagination) {
    font-size: 12px;
  }

  .pagination-container {
    overflow-x: auto;
  }

  /* 進階篩選面板在手機上的調整 */
  :deep(.advanced-filter-panel) {
    margin: 0 -10px 20px -10px;
  }

  :deep(.advanced-filter-panel .el-card) {
    border-radius: 0;
    border-left: none;
    border-right: none;
  }

  /* 按鈕在手機上的調整 */
  .header-actions .el-button {
    font-size: 12px;
    padding: 6px 12px;
  }

  /* 篩選按鈕區域 */
  :deep(.el-form-item:last-child .el-form-item__content) {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  :deep(.el-form-item:last-child .el-button) {
    width: 100%;
    margin: 0;
  }
}

/* Element Plus 樣式覆蓋 */
:deep(.el-form-item__label) {
  color: #606266;
  font-weight: 500;
}

:deep(.el-card__header) {
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
}

:deep(.el-table__row) {
  cursor: pointer;
}

:deep(.el-table__row:hover) {
  background-color: #f5f7fa;
}
</style>