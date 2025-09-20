<template>
  <div class="advanced-filter-panel">
    <el-card class="filter-card" shadow="never">
      <template #header>
        <div class="filter-header">
          <div class="header-left">
            <h4>進階篩選</h4>
            <el-badge
              v-if="activeFilterCount > 0"
              :value="activeFilterCount"
              class="filter-badge"
            />
          </div>
          <div class="header-actions">
            <el-button
              v-if="activeFilterCount > 0"
              size="small"
              @click="clearAllFilters"
            >
              清除全部
            </el-button>
            <el-button
              type="text"
              size="small"
              @click="togglePanel"
            >
              <el-icon>
                <ArrowDown v-if="!collapsed" />
                <ArrowRight v-else />
              </el-icon>
              {{ collapsed ? '展開' : '收起' }}
            </el-button>
          </div>
        </div>
      </template>

      <el-collapse-transition>
        <div v-show="!collapsed" class="filter-content">
          <!-- 快速篩選標籤 -->
          <filter-tags
            v-if="activeFilterCount > 0"
            :filters="activeFilters"
            @remove="removeFilter"
            @clear="clearAllFilters"
          />

          <!-- 篩選表單 -->
          <el-form :model="filters" label-width="100px" class="filter-form">
            <el-row :gutter="20">
              <!-- 日期範圍篩選 -->
              <el-col :span="24">
                <date-range-selector
                  v-model="filters.dateRange"
                  @change="handleFilterChange"
                />
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <!-- 遊戲結果篩選 -->
              <el-col :span="12">
                <el-form-item label="遊戲結果">
                  <el-select
                    v-model="filters.gameResults"
                    multiple
                    placeholder="請選擇遊戲結果"
                    collapse-tags
                    collapse-tags-tooltip
                    style="width: 100%"
                    @change="handleFilterChange"
                  >
                    <el-option
                      v-for="result in gameResultOptions"
                      :key="result.value"
                      :label="result.label"
                      :value="result.value"
                    />
                  </el-select>
                </el-form-item>
              </el-col>

              <!-- 桌台類型篩選 -->
              <el-col :span="12">
                <el-form-item label="桌台類型">
                  <el-select
                    v-model="filters.tableTypes"
                    multiple
                    placeholder="請選擇桌台類型"
                    collapse-tags
                    collapse-tags-tooltip
                    style="width: 100%"
                    @change="handleFilterChange"
                  >
                    <el-option
                      v-for="type in tableTypeOptions"
                      :key="type.value"
                      :label="type.label"
                      :value="type.value"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <!-- 玩家數量範圍 -->
              <el-col :span="12">
                <el-form-item label="玩家數量">
                  <div class="range-filter">
                    <el-slider
                      v-model="filters.playerRange"
                      range
                      :min="2"
                      :max="10"
                      :step="1"
                      show-stops
                      @change="handleFilterChange"
                    />
                    <div class="range-labels">
                      <span>{{ filters.playerRange[0] }}人</span>
                      <span>{{ filters.playerRange[1] }}人</span>
                    </div>
                  </div>
                </el-form-item>
              </el-col>

              <!-- 遊戲時長範圍 -->
              <el-col :span="12">
                <el-form-item label="遊戲時長">
                  <div class="range-filter">
                    <el-slider
                      v-model="filters.durationRange"
                      range
                      :min="1"
                      :max="120"
                      :step="5"
                      show-stops
                      @change="handleFilterChange"
                    />
                    <div class="range-labels">
                      <span>{{ filters.durationRange[0] }}分鐘</span>
                      <span>{{ filters.durationRange[1] }}分鐘</span>
                    </div>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <!-- 底池範圍 -->
              <el-col :span="12">
                <el-form-item label="底池範圍">
                  <div class="range-filter">
                    <el-slider
                      v-model="filters.potRange"
                      range
                      :min="0"
                      :max="10000"
                      :step="100"
                      @change="handleFilterChange"
                    />
                    <div class="range-labels">
                      <span>{{ formatCurrency(filters.potRange[0]) }}</span>
                      <span>{{ formatCurrency(filters.potRange[1]) }}</span>
                    </div>
                  </div>
                </el-form-item>
              </el-col>

              <!-- 手牌數量 -->
              <el-col :span="12">
                <el-form-item label="手牌數量">
                  <div class="range-filter">
                    <el-slider
                      v-model="filters.handCountRange"
                      range
                      :min="1"
                      :max="50"
                      :step="1"
                      @change="handleFilterChange"
                    />
                    <div class="range-labels">
                      <span>{{ filters.handCountRange[0] }}手</span>
                      <span>{{ filters.handCountRange[1] }}手</span>
                    </div>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
          </el-form>

          <!-- 篩選預設值 -->
          <filter-presets
            @load="loadPreset"
            @save="savePreset"
          />

          <!-- 篩選操作按鈕 -->
          <div class="filter-actions">
            <el-button type="primary" @click="applyFilters" :loading="loading">
              <el-icon><Search /></el-icon>
              套用篩選
            </el-button>
            <el-button @click="resetFilters">
              <el-icon><Refresh /></el-icon>
              重置篩選
            </el-button>
          </div>
        </div>
      </el-collapse-transition>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ArrowDown, ArrowRight, Search, Refresh } from '@element-plus/icons-vue'
import FilterTags from './FilterTags.vue'
import DateRangeSelector from './DateRangeSelector.vue'
import FilterPresets from './FilterPresets.vue'

// Props
const props = defineProps({
  loading: {
    type: Boolean,
    default: false
  }
})

// Emits
const emit = defineEmits(['filter-change', 'apply-filters', 'reset-filters'])

// 響應式數據
const collapsed = ref(false)

// 篩選表單數據
const filters = reactive({
  dateRange: {
    type: 'all', // all, today, week, month, year, custom
    startDate: null,
    endDate: null
  },
  gameResults: [],
  tableTypes: [],
  playerRange: [2, 10],
  durationRange: [1, 120],
  potRange: [0, 10000],
  handCountRange: [1, 50]
})

// 預設選項數據
const gameResultOptions = ref([
  { value: 'BANKER', label: '莊贏' },
  { value: 'PLAYER', label: '閒贏' },
  { value: 'TIE', label: '和局' },
  { value: 'BANKER_PAIR', label: '莊對' },
  { value: 'PLAYER_PAIR', label: '閒對' },
  { value: 'PERFECT_PAIR', label: '完美對' },
  { value: 'BIG', label: '大' },
  { value: 'SMALL', label: '小' }
])

const tableTypeOptions = ref([
  { value: 'STANDARD', label: '標準桌' },
  { value: 'VIP', label: 'VIP桌' },
  { value: 'PRIVATE', label: '私人桌' },
  { value: 'TOURNAMENT', label: '錦標賽桌' },
  { value: 'SPEED', label: '快速桌' }
])

// 計算屬性
const activeFilterCount = computed(() => {
  let count = 0

  // 日期範圍
  if (filters.dateRange.type !== 'all') count++

  // 遊戲結果
  if (filters.gameResults.length > 0) count++

  // 桌台類型
  if (filters.tableTypes.length > 0) count++

  // 玩家數量（非預設值）
  if (filters.playerRange[0] !== 2 || filters.playerRange[1] !== 10) count++

  // 遊戲時長（非預設值）
  if (filters.durationRange[0] !== 1 || filters.durationRange[1] !== 120) count++

  // 底池範圍（非預設值）
  if (filters.potRange[0] !== 0 || filters.potRange[1] !== 10000) count++

  // 手牌數量（非預設值）
  if (filters.handCountRange[0] !== 1 || filters.handCountRange[1] !== 50) count++

  return count
})

const activeFilters = computed(() => {
  const active = []

  if (filters.dateRange.type !== 'all') {
    active.push({
      key: 'dateRange',
      label: getDateRangeLabel(filters.dateRange),
      type: 'date'
    })
  }

  if (filters.gameResults.length > 0) {
    active.push({
      key: 'gameResults',
      label: `遊戲結果: ${filters.gameResults.length}項`,
      type: 'multiple',
      count: filters.gameResults.length
    })
  }

  if (filters.tableTypes.length > 0) {
    active.push({
      key: 'tableTypes',
      label: `桌台類型: ${filters.tableTypes.length}項`,
      type: 'multiple',
      count: filters.tableTypes.length
    })
  }

  if (filters.playerRange[0] !== 2 || filters.playerRange[1] !== 10) {
    active.push({
      key: 'playerRange',
      label: `玩家: ${filters.playerRange[0]}-${filters.playerRange[1]}人`,
      type: 'range'
    })
  }

  if (filters.durationRange[0] !== 1 || filters.durationRange[1] !== 120) {
    active.push({
      key: 'durationRange',
      label: `時長: ${filters.durationRange[0]}-${filters.durationRange[1]}分鐘`,
      type: 'range'
    })
  }

  if (filters.potRange[0] !== 0 || filters.potRange[1] !== 10000) {
    active.push({
      key: 'potRange',
      label: `底池: ${formatCurrency(filters.potRange[0])}-${formatCurrency(filters.potRange[1])}`,
      type: 'range'
    })
  }

  if (filters.handCountRange[0] !== 1 || filters.handCountRange[1] !== 50) {
    active.push({
      key: 'handCountRange',
      label: `手牌: ${filters.handCountRange[0]}-${filters.handCountRange[1]}手`,
      type: 'range'
    })
  }

  return active
})

// 方法
const togglePanel = () => {
  collapsed.value = !collapsed.value
}

const handleFilterChange = () => {
  emit('filter-change', { ...filters })
}

const applyFilters = () => {
  emit('apply-filters', { ...filters })
}

const resetFilters = () => {
  Object.assign(filters, {
    dateRange: {
      type: 'all',
      startDate: null,
      endDate: null
    },
    gameResults: [],
    tableTypes: [],
    playerRange: [2, 10],
    durationRange: [1, 120],
    potRange: [0, 10000],
    handCountRange: [1, 50]
  })

  emit('reset-filters')
}

const clearAllFilters = () => {
  resetFilters()
}

const removeFilter = (filterKey) => {
  switch (filterKey) {
    case 'dateRange':
      filters.dateRange = { type: 'all', startDate: null, endDate: null }
      break
    case 'gameResults':
      filters.gameResults = []
      break
    case 'tableTypes':
      filters.tableTypes = []
      break
    case 'playerRange':
      filters.playerRange = [2, 10]
      break
    case 'durationRange':
      filters.durationRange = [1, 120]
      break
    case 'potRange':
      filters.potRange = [0, 10000]
      break
    case 'handCountRange':
      filters.handCountRange = [1, 50]
      break
  }

  handleFilterChange()
}

const loadPreset = (preset) => {
  Object.assign(filters, preset.filters)
  handleFilterChange()
}

const savePreset = (presetData) => {
  // 儲存預設值邏輯（可以存到 localStorage 或後端）
  console.log('保存篩選預設值:', presetData)
}

const getDateRangeLabel = (dateRange) => {
  const labels = {
    all: '全部',
    today: '今天',
    week: '本週',
    month: '本月',
    year: '今年',
    custom: '自訂範圍'
  }
  return labels[dateRange.type] || '日期範圍'
}

const formatCurrency = (value) => {
  return new Intl.NumberFormat('zh-TW', {
    style: 'currency',
    currency: 'TWD',
    minimumFractionDigits: 0
  }).format(value)
}

// 監聽篩選變化
watch(filters, () => {
  handleFilterChange()
}, { deep: true })
</script>

<style scoped>
.advanced-filter-panel {
  margin-bottom: 20px;
}

.filter-card {
  border: 1px solid #e4e7ed;
}

.filter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-left h4 {
  margin: 0;
  color: #303133;
}

.filter-badge {
  --el-badge-bg-color: #409eff;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.filter-content {
  padding-top: 20px;
}

.filter-form {
  margin: 20px 0;
}

.range-filter {
  width: 100%;
}

.range-labels {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
}

.filter-actions {
  margin-top: 20px;
  text-align: center;
  border-top: 1px solid #e4e7ed;
  padding-top: 20px;
}

.filter-actions .el-button {
  margin: 0 10px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .filter-header {
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
    justify-content: flex-end;
  }

  :deep(.el-col) {
    margin-bottom: 10px;
  }

  .filter-actions .el-button {
    margin: 5px;
    width: auto;
  }
}

/* Element Plus 樣式覆蓋 */
:deep(.el-form-item__label) {
  color: #606266;
  font-weight: 500;
}

:deep(.el-slider__runway) {
  margin: 16px 0;
}

:deep(.el-select .el-tag) {
  margin: 2px;
}

:deep(.el-card__header) {
  background-color: #f8f9fa;
  border-bottom: 1px solid #e4e7ed;
}
</style>