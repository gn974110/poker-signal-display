<template>
  <div class="date-range-selector">
    <el-form-item label="日期範圍">
      <!-- 快速日期選項 -->
      <div class="quick-date-options">
        <el-radio-group
          v-model="localDateRange.type"
          size="small"
          @change="handleQuickDateChange"
        >
          <el-radio-button label="all">全部</el-radio-button>
          <el-radio-button label="today">今天</el-radio-button>
          <el-radio-button label="week">本週</el-radio-button>
          <el-radio-button label="month">本月</el-radio-button>
          <el-radio-button label="year">今年</el-radio-button>
          <el-radio-button label="custom">自訂</el-radio-button>
        </el-radio-group>
      </div>

      <!-- 自訂日期範圍選擇器 -->
      <div
        v-if="localDateRange.type === 'custom'"
        class="custom-date-range"
      >
        <el-date-picker
          v-model="customDateRange"
          type="datetimerange"
          range-separator="至"
          start-placeholder="開始日期"
          end-placeholder="結束日期"
          format="YYYY-MM-DD HH:mm:ss"
          value-format="YYYY-MM-DD HH:mm:ss"
          :shortcuts="dateShortcuts"
          style="width: 100%"
          @change="handleCustomDateChange"
        />
      </div>

      <!-- 相對日期選項 -->
      <div
        v-if="showRelativeOptions"
        class="relative-date-options"
      >
        <el-select
          v-model="relativeRange"
          placeholder="選擇相對時間範圍"
          style="width: 200px"
          @change="handleRelativeDateChange"
        >
          <el-option label="最近7天" value="last7days" />
          <el-option label="最近15天" value="last15days" />
          <el-option label="最近30天" value="last30days" />
          <el-option label="最近90天" value="last90days" />
          <el-option label="最近6個月" value="last6months" />
          <el-option label="最近1年" value="last1year" />
        </el-select>
      </div>

      <!-- 日期範圍顯示 -->
      <div
        v-if="dateRangeDisplay"
        class="date-range-display"
      >
        <el-tag size="small" type="info">
          {{ dateRangeDisplay }}
        </el-tag>
      </div>
    </el-form-item>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'

// Props
const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({
      type: 'all',
      startDate: null,
      endDate: null
    })
  }
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

// 響應式數據
const localDateRange = reactive({ ...props.modelValue })
const customDateRange = ref([])
const relativeRange = ref('')
const showRelativeOptions = ref(false)

// 日期快捷選項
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
  },
  {
    text: '最近半年',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 180)
      return [start, end]
    }
  },
  {
    text: '最近一年',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 365)
      return [start, end]
    }
  }
]

// 計算屬性
const dateRangeDisplay = computed(() => {
  if (localDateRange.type === 'all') {
    return null
  }

  if (localDateRange.type === 'custom' && localDateRange.startDate && localDateRange.endDate) {
    return `${formatDate(localDateRange.startDate)} 至 ${formatDate(localDateRange.endDate)}`
  }

  const labels = {
    today: '今天',
    week: '本週',
    month: '本月',
    year: '今年'
  }

  const label = labels[localDateRange.type]
  if (label && localDateRange.startDate && localDateRange.endDate) {
    return `${label} (${formatDate(localDateRange.startDate)} 至 ${formatDate(localDateRange.endDate)})`
  }

  return label || null
})

// 方法
const handleQuickDateChange = (type) => {
  const today = new Date()
  let startDate = null
  let endDate = null

  switch (type) {
    case 'all':
      startDate = null
      endDate = null
      break
    case 'today':
      startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate())
      endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
      break
    case 'week':
      const weekStart = new Date(today)
      weekStart.setDate(today.getDate() - today.getDay())
      weekStart.setHours(0, 0, 0, 0)
      startDate = weekStart
      endDate = new Date(weekStart)
      endDate.setDate(weekStart.getDate() + 6)
      endDate.setHours(23, 59, 59, 999)
      break
    case 'month':
      startDate = new Date(today.getFullYear(), today.getMonth(), 1)
      endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59)
      break
    case 'year':
      startDate = new Date(today.getFullYear(), 0, 1)
      endDate = new Date(today.getFullYear(), 11, 31, 23, 59, 59)
      break
    case 'custom':
      // 保持現有的自訂日期，如果沒有則設為空
      if (!localDateRange.startDate || !localDateRange.endDate) {
        startDate = null
        endDate = null
        customDateRange.value = []
      } else {
        customDateRange.value = [localDateRange.startDate, localDateRange.endDate]
      }
      break
  }

  if (type !== 'custom') {
    localDateRange.startDate = startDate ? formatDateTime(startDate) : null
    localDateRange.endDate = endDate ? formatDateTime(endDate) : null
    customDateRange.value = []
  }

  emitChange()
}

const handleCustomDateChange = (dates) => {
  if (dates && dates.length === 2) {
    localDateRange.startDate = dates[0]
    localDateRange.endDate = dates[1]

    // 驗證日期範圍
    if (new Date(dates[0]) > new Date(dates[1])) {
      ElMessage.warning('開始日期不能晚於結束日期')
      return
    }

    // 檢查日期範圍是否過大（例如超過1年）
    const diffDays = Math.abs(new Date(dates[1]) - new Date(dates[0])) / (1000 * 60 * 60 * 24)
    if (diffDays > 365) {
      ElMessage.warning('日期範圍不能超過1年')
      return
    }
  } else {
    localDateRange.startDate = null
    localDateRange.endDate = null
  }

  emitChange()
}

const handleRelativeDateChange = (range) => {
  const today = new Date()
  let startDate = new Date()

  switch (range) {
    case 'last7days':
      startDate.setDate(today.getDate() - 7)
      break
    case 'last15days':
      startDate.setDate(today.getDate() - 15)
      break
    case 'last30days':
      startDate.setDate(today.getDate() - 30)
      break
    case 'last90days':
      startDate.setDate(today.getDate() - 90)
      break
    case 'last6months':
      startDate.setMonth(today.getMonth() - 6)
      break
    case 'last1year':
      startDate.setFullYear(today.getFullYear() - 1)
      break
  }

  startDate.setHours(0, 0, 0, 0)
  const endDate = new Date(today)
  endDate.setHours(23, 59, 59, 999)

  localDateRange.type = 'custom'
  localDateRange.startDate = formatDateTime(startDate)
  localDateRange.endDate = formatDateTime(endDate)
  customDateRange.value = [localDateRange.startDate, localDateRange.endDate]

  emitChange()
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

const formatDateTime = (date) => {
  return date.toISOString().slice(0, 19).replace('T', ' ')
}

const emitChange = () => {
  const value = { ...localDateRange }
  emit('update:modelValue', value)
  emit('change', value)
}

const validateDateRange = () => {
  if (localDateRange.type === 'custom') {
    if (localDateRange.startDate && localDateRange.endDate) {
      const start = new Date(localDateRange.startDate)
      const end = new Date(localDateRange.endDate)

      if (start > end) {
        ElMessage.error('開始日期不能晚於結束日期')
        return false
      }

      const diffDays = Math.abs(end - start) / (1000 * 60 * 60 * 24)
      if (diffDays > 365) {
        ElMessage.error('日期範圍不能超過1年')
        return false
      }
    }
  }
  return true
}

// 監聽 props 變化
watch(
  () => props.modelValue,
  (newValue) => {
    Object.assign(localDateRange, newValue)
    if (newValue.type === 'custom' && newValue.startDate && newValue.endDate) {
      customDateRange.value = [newValue.startDate, newValue.endDate]
    }
  },
  { deep: true, immediate: true }
)

// 導出驗證方法供父組件使用
defineExpose({
  validateDateRange
})
</script>

<style scoped>
.date-range-selector {
  width: 100%;
}

.quick-date-options {
  margin-bottom: 15px;
}

.custom-date-range {
  margin-top: 15px;
}

.relative-date-options {
  margin-top: 15px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.date-range-display {
  margin-top: 10px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .quick-date-options {
    overflow-x: auto;
    padding-bottom: 5px;
  }

  :deep(.el-radio-group) {
    display: flex;
    flex-wrap: nowrap;
    min-width: max-content;
  }

  :deep(.el-radio-button) {
    flex-shrink: 0;
  }

  .relative-date-options {
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }

  .relative-date-options .el-select {
    width: 100% !important;
  }
}

/* Element Plus 樣式調整 */
:deep(.el-radio-button__inner) {
  padding: 8px 15px;
  font-size: 13px;
}

:deep(.el-radio-button:first-child .el-radio-button__inner) {
  border-radius: 4px 0 0 4px;
}

:deep(.el-radio-button:last-child .el-radio-button__inner) {
  border-radius: 0 4px 4px 0;
}

:deep(.el-date-editor) {
  width: 100%;
}

:deep(.el-form-item__label) {
  color: #606266;
  font-weight: 500;
}
</style>