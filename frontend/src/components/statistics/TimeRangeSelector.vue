<template>
  <div class="time-range-selector">
    <div class="time-range-selector__header">
      <h4 class="time-range-selector__title">時間範圍</h4>
      <el-button
        v-if="showReset"
        type="text"
        size="small"
        @click="handleReset"
      >
        重置
      </el-button>
    </div>

    <div class="time-range-selector__content">
      <!-- 快速選擇 -->
      <div class="time-range-selector__quick">
        <el-radio-group
          v-model="selectedRange"
          size="small"
          @change="handleQuickSelect"
        >
          <el-radio-button
            v-for="option in quickOptions"
            :key="option.value"
            :label="option.value"
            :disabled="option.disabled"
          >
            {{ option.label }}
          </el-radio-button>
        </el-radio-group>
      </div>

      <!-- 自定義時間範圍 -->
      <div v-if="showCustomRange" class="time-range-selector__custom">
        <el-divider content-position="left">
          <span class="time-range-selector__divider-text">自定義範圍</span>
        </el-divider>

        <div class="time-range-selector__date-picker">
          <el-date-picker
            v-model="customDateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="開始日期"
            end-placeholder="結束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :shortcuts="dateShortcuts"
            :disabled-date="disabledDate"
            :clearable="true"
            @change="handleCustomDateChange"
          />
        </div>
      </div>

      <!-- 額外篩選條件 -->
      <div v-if="showFilters" class="time-range-selector__filters">
        <el-divider content-position="left">
          <span class="time-range-selector__divider-text">篩選條件</span>
        </el-divider>

        <div class="time-range-selector__filter-row">
          <div class="time-range-selector__filter-item">
            <label class="time-range-selector__filter-label">遊戲類型</label>
            <el-select
              v-model="selectedGameType"
              size="small"
              placeholder="選擇遊戲類型"
              @change="handleGameTypeChange"
            >
              <el-option
                v-for="gameType in gameTypeOptions"
                :key="gameType.value"
                :label="gameType.label"
                :value="gameType.value"
              />
            </el-select>
          </div>

          <div class="time-range-selector__filter-item">
            <label class="time-range-selector__filter-label">桌台類型</label>
            <el-select
              v-model="selectedTableType"
              size="small"
              placeholder="選擇桌台類型"
              @change="handleTableTypeChange"
            >
              <el-option
                v-for="tableType in tableTypeOptions"
                :key="tableType.value"
                :label="tableType.label"
                :value="tableType.value"
              />
            </el-select>
          </div>
        </div>
      </div>

      <!-- 應用按鈕 -->
      <div v-if="showApplyButton" class="time-range-selector__actions">
        <el-button
          type="primary"
          size="small"
          :loading="loading"
          @click="handleApply"
        >
          應用篩選
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'

const props = defineProps({
  // 當前選中的時間範圍
  modelValue: {
    type: String,
    default: '7d'
  },

  // 自定義日期範圍
  dateRange: {
    type: Array,
    default: () => []
  },

  // 遊戲類型
  gameType: {
    type: String,
    default: 'all'
  },

  // 桌台類型
  tableType: {
    type: String,
    default: 'all'
  },

  // 是否顯示自定義範圍
  showCustomRange: {
    type: Boolean,
    default: true
  },

  // 是否顯示額外篩選條件
  showFilters: {
    type: Boolean,
    default: true
  },

  // 是否顯示應用按鈕
  showApplyButton: {
    type: Boolean,
    default: false
  },

  // 是否顯示重置按鈕
  showReset: {
    type: Boolean,
    default: true
  },

  // 載入狀態
  loading: {
    type: Boolean,
    default: false
  },

  // 最大日期範圍（天數）
  maxDateRange: {
    type: Number,
    default: 365
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:dateRange',
  'update:gameType',
  'update:tableType',
  'change',
  'apply',
  'reset'
])

// 響應式數據
const selectedRange = ref(props.modelValue)
const customDateRange = ref(props.dateRange)
const selectedGameType = ref(props.gameType)
const selectedTableType = ref(props.tableType)

// 快速選擇選項
const quickOptions = [
  { label: '今天', value: '1d' },
  { label: '最近 7 天', value: '7d' },
  { label: '最近 30 天', value: '30d' },
  { label: '最近 90 天', value: '90d' },
  { label: '最近 1 年', value: '1y' }
]

// 遊戲類型選項
const gameTypeOptions = [
  { label: '所有遊戲', value: 'all' },
  { label: '百家樂', value: 'baccarat' },
  { label: '21點', value: 'blackjack' },
  { label: '撲克', value: 'poker' }
]

// 桌台類型選項
const tableTypeOptions = [
  { label: '所有桌台', value: 'all' },
  { label: 'VIP 桌台', value: 'vip' },
  { label: '普通桌台', value: 'regular' }
]

// 日期選擇器快捷選項
const dateShortcuts = [
  {
    text: '最近一週',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 7)
      return [start, end]
    }
  },
  {
    text: '最近一個月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 30)
      return [start, end]
    }
  },
  {
    text: '最近三個月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 90)
      return [start, end]
    }
  }
]

// 禁用日期邏輯
const disabledDate = (time) => {
  const today = new Date()
  today.setHours(23, 59, 59, 999)

  // 禁用未來日期
  if (time.getTime() > today.getTime()) {
    return true
  }

  // 禁用超過最大範圍的日期
  const maxDate = new Date()
  maxDate.setTime(maxDate.getTime() - 3600 * 1000 * 24 * props.maxDateRange)

  return time.getTime() < maxDate.getTime()
}

// 處理快速選擇
const handleQuickSelect = (value) => {
  customDateRange.value = []
  emit('update:modelValue', value)
  emit('update:dateRange', [])

  if (!props.showApplyButton) {
    emitChange()
  }
}

// 處理自定義日期範圍變化
const handleCustomDateChange = (value) => {
  if (value && value.length === 2) {
    selectedRange.value = 'custom'
    emit('update:modelValue', 'custom')
    emit('update:dateRange', value)
  } else {
    emit('update:dateRange', [])
  }

  if (!props.showApplyButton) {
    emitChange()
  }
}

// 處理遊戲類型變化
const handleGameTypeChange = (value) => {
  emit('update:gameType', value)

  if (!props.showApplyButton) {
    emitChange()
  }
}

// 處理桌台類型變化
const handleTableTypeChange = (value) => {
  emit('update:tableType', value)

  if (!props.showApplyButton) {
    emitChange()
  }
}

// 處理應用篩選
const handleApply = () => {
  emitChange()
  emit('apply')
}

// 處理重置
const handleReset = () => {
  selectedRange.value = '7d'
  customDateRange.value = []
  selectedGameType.value = 'all'
  selectedTableType.value = 'all'

  emit('update:modelValue', '7d')
  emit('update:dateRange', [])
  emit('update:gameType', 'all')
  emit('update:tableType', 'all')
  emit('reset')

  if (!props.showApplyButton) {
    emitChange()
  }
}

// 發送變化事件
const emitChange = () => {
  const data = {
    timeRange: selectedRange.value,
    dateRange: customDateRange.value,
    gameType: selectedGameType.value,
    tableType: selectedTableType.value
  }

  emit('change', data)
}

// 監聽外部變化
watch(() => props.modelValue, (newValue) => {
  selectedRange.value = newValue
})

watch(() => props.dateRange, (newValue) => {
  customDateRange.value = newValue
})

watch(() => props.gameType, (newValue) => {
  selectedGameType.value = newValue
})

watch(() => props.tableType, (newValue) => {
  selectedTableType.value = newValue
})

// 組件掛載時初始化
onMounted(() => {
  if (!props.showApplyButton) {
    emitChange()
  }
})
</script>

<style scoped>
.time-range-selector {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 16px;
}

.time-range-selector__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.time-range-selector__title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.time-range-selector__content {
  space-y: 16px;
}

.time-range-selector__quick {
  margin-bottom: 16px;
}

.time-range-selector__custom {
  margin-bottom: 16px;
}

.time-range-selector__divider-text {
  font-size: 12px;
  color: #909399;
}

.time-range-selector__date-picker {
  margin-top: 12px;
}

.time-range-selector__filters {
  margin-bottom: 16px;
}

.time-range-selector__filter-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 12px;
}

.time-range-selector__filter-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.time-range-selector__filter-label {
  font-size: 12px;
  color: #606266;
  font-weight: 500;
}

.time-range-selector__actions {
  padding-top: 16px;
  border-top: 1px solid #e9ecef;
  text-align: right;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .time-range-selector {
    padding: 12px;
  }

  .time-range-selector__filter-row {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  :deep(.el-radio-group) {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  :deep(.el-radio-button) {
    margin-right: 0;
  }
}

@media (max-width: 480px) {
  .time-range-selector__header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  :deep(.el-date-editor) {
    width: 100%;
  }
}

/* 深色模式適配 */
.dark .time-range-selector {
  background: #1d1e1f;
  border-color: #414243;
}

.dark .time-range-selector__title {
  color: #E5EAF3;
}

.dark .time-range-selector__actions {
  border-color: #414243;
}
</style>