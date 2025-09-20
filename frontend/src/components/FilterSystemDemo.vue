<template>
  <div class="filter-demo">
    <el-page-header @back="$emit('back')" content="進階篩選系統示範" />

    <div class="demo-content">
      <!-- 使用說明 -->
      <el-alert
        title="進階篩選系統功能演示"
        type="info"
        :closable="false"
        show-icon
      >
        <template #default>
          <p>此頁面展示了新實現的進階篩選系統功能：</p>
          <ul>
            <li>多維度篩選：日期範圍、遊戲結果、桌台類型等</li>
            <li>範圍滑桿：玩家數量、遊戲時長、底池大小</li>
            <li>篩選標籤：直觀顯示已套用的篩選條件</li>
            <li>篩選預設值：儲存和載入常用篩選組合</li>
            <li>響應式設計：支援手機和平板設備</li>
          </ul>
        </template>
      </el-alert>

      <!-- 進階篩選面板 -->
      <advanced-filter-panel
        :loading="isLoading"
        :current-filters="filters"
        @filter-change="handleFilterChange"
        @apply-filters="handleApplyFilters"
        @reset-filters="handleResetFilters"
      />

      <!-- 篩選結果顯示 -->
      <el-card v-if="searchResults.length > 0" class="results-card" shadow="never">
        <template #header>
          <div class="card-header">
            <h4>篩選結果 ({{ pagination.total }} 筆)</h4>
            <el-tag v-if="hasActiveFilters" type="success" size="small">
              已套用 {{ activeFilterCount }} 個篩選條件
            </el-tag>
          </div>
        </template>

        <el-table
          :data="searchResults"
          stripe
          :loading="isLoading"
          style="width: 100%"
        >
          <el-table-column prop="roundId" label="局號" width="120" />
          <el-table-column prop="createTime" label="建立時間" width="160" />
          <el-table-column prop="result" label="遊戲結果" width="100">
            <template #default="{ row }">
              <el-tag :type="getResultTagType(row.result)" effect="plain">
                {{ getResultLabel(row.result) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="tableType" label="桌台類型" width="100" />
          <el-table-column prop="playerCount" label="玩家數" width="80" />
          <el-table-column prop="duration" label="時長(分)" width="80" />
          <el-table-column prop="potSize" label="底池" width="100">
            <template #default="{ row }">
              {{ formatCurrency(row.potSize) }}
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
        description="暫無篩選結果"
        :image-size="100"
      />

      <!-- 系統狀態 -->
      <el-card class="status-card" shadow="never">
        <template #header>
          <h4>系統狀態</h4>
        </template>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-statistic title="已套用篩選" :value="activeFilterCount" />
          </el-col>
          <el-col :span="8">
            <el-statistic title="篩選結果" :value="searchResults.length" />
          </el-col>
          <el-col :span="8">
            <el-statistic title="載入狀態" :value="isLoading ? '載入中' : '已完成'" />
          </el-col>
        </el-row>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import AdvancedFilterPanel from './filters/AdvancedFilterPanel.vue'
import { useAdvancedFilter } from '../composables/useAdvancedFilter.js'

// Emits
const emit = defineEmits(['back'])

// 使用進階篩選組合式函數
const {
  isLoading,
  filters,
  searchResults,
  pagination,
  hasActiveFilters,
  activeFilterCount,
  applyFilters,
  resetFilters,
  handlePageChange,
  handleSizeChange
} = useAdvancedFilter()

// 響應式數據
const showEmpty = ref(false)

// 方法
const handleFilterChange = (newFilters) => {
  console.log('篩選條件已變更:', newFilters)
}

const handleApplyFilters = async (filterData) => {
  showEmpty.value = false

  try {
    await applyFilters(true)

    if (searchResults.value.length === 0) {
      showEmpty.value = true
    }
  } catch (error) {
    console.error('套用篩選失敗:', error)
    showEmpty.value = true
  }
}

const handleResetFilters = () => {
  resetFilters()
  showEmpty.value = false
}

const getResultTagType = (result) => {
  const types = {
    'BANKER': 'danger',
    'PLAYER': 'primary',
    'TIE': 'warning'
  }
  return types[result] || 'info'
}

const getResultLabel = (result) => {
  const labels = {
    'BANKER': '莊贏',
    'PLAYER': '閒贏',
    'TIE': '和局'
  }
  return labels[result] || result
}

const formatCurrency = (value) => {
  return new Intl.NumberFormat('zh-TW', {
    style: 'currency',
    currency: 'TWD',
    minimumFractionDigits: 0
  }).format(value)
}
</script>

<style scoped>
.filter-demo {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.demo-content {
  margin-top: 20px;
}

.results-card,
.status-card {
  margin-top: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h4 {
  margin: 0;
  color: #303133;
}

.pagination-container {
  margin-top: 20px;
  text-align: center;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .filter-demo {
    padding: 10px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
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
}
</style>