<template>
  <el-card class="stats-card" :class="{ 'stats-card--loading': loading }" shadow="hover">
    <template #header>
      <div class="stats-card__header">
        <div class="stats-card__icon" :style="{ backgroundColor: iconColor }">
          <el-icon :size="24">
            <component :is="icon" />
          </el-icon>
        </div>
        <div class="stats-card__title">
          <h3>{{ title }}</h3>
          <p v-if="subtitle">{{ subtitle }}</p>
        </div>
        <div v-if="$slots.actions" class="stats-card__actions">
          <slot name="actions" />
        </div>
      </div>
    </template>

    <div v-if="loading" class="stats-card__loading">
      <el-skeleton :rows="2" animated />
    </div>

    <div v-else-if="error" class="stats-card__error">
      <el-alert
        :title="error"
        type="error"
        show-icon
        :closable="false"
      />
    </div>

    <div v-else class="stats-card__content">
      <!-- 主要數值 -->
      <div v-if="value !== null && value !== undefined" class="stats-card__value">
        <span class="stats-card__number" :style="{ color: valueColor }">
          {{ formattedValue }}
        </span>
        <span v-if="unit" class="stats-card__unit">{{ unit }}</span>
      </div>

      <!-- 變化趨勢 -->
      <div v-if="trend !== null" class="stats-card__trend">
        <el-icon
          :size="16"
          :class="[
            'stats-card__trend-icon',
            { 'stats-card__trend-icon--up': trend > 0 },
            { 'stats-card__trend-icon--down': trend < 0 }
          ]"
        >
          <ArrowUp v-if="trend > 0" />
          <ArrowDown v-if="trend < 0" />
          <Minus v-if="trend === 0" />
        </el-icon>
        <span
          class="stats-card__trend-value"
          :class="[
            { 'stats-card__trend-value--up': trend > 0 },
            { 'stats-card__trend-value--down': trend < 0 }
          ]"
        >
          {{ Math.abs(trend) }}%
        </span>
        <span class="stats-card__trend-label">{{ trendLabel }}</span>
      </div>

      <!-- 額外內容 -->
      <div v-if="$slots.content" class="stats-card__extra">
        <slot name="content" />
      </div>

      <!-- 描述文字 */
      <div v-if="description" class="stats-card__description">
        {{ description }}
      </div>
    </div>

    <!-- 底部操作區 -->
    <template v-if="$slots.footer" #footer>
      <div class="stats-card__footer">
        <slot name="footer" />
      </div>
    </template>
  </el-card>
</template>

<script setup>
import { computed } from 'vue'
import { ArrowUp, ArrowDown, Minus } from '@element-plus/icons-vue'

const props = defineProps({
  // 卡片標題
  title: {
    type: String,
    required: true
  },

  // 卡片副標題
  subtitle: {
    type: String,
    default: ''
  },

  // 主要數值
  value: {
    type: [Number, String],
    default: null
  },

  // 數值單位
  unit: {
    type: String,
    default: ''
  },

  // 數值顏色
  valueColor: {
    type: String,
    default: '#409EFF'
  },

  // 圖標
  icon: {
    type: String,
    default: 'DataAnalysis'
  },

  // 圖標顏色
  iconColor: {
    type: String,
    default: '#409EFF'
  },

  // 變化趨勢（百分比）
  trend: {
    type: Number,
    default: null
  },

  // 趨勢標籤
  trendLabel: {
    type: String,
    default: '較上期'
  },

  // 描述文字
  description: {
    type: String,
    default: ''
  },

  // 載入狀態
  loading: {
    type: Boolean,
    default: false
  },

  // 錯誤信息
  error: {
    type: String,
    default: null
  },

  // 數值格式化類型
  formatType: {
    type: String,
    default: 'number', // number, percentage, currency, compact
    validator: (value) => ['number', 'percentage', 'currency', 'compact'].includes(value)
  },

  // 小數位數
  decimalPlaces: {
    type: Number,
    default: 0
  }
})

// 格式化數值
const formattedValue = computed(() => {
  if (props.value === null || props.value === undefined) {
    return '--'
  }

  const num = Number(props.value)
  if (isNaN(num)) {
    return props.value
  }

  switch (props.formatType) {
    case 'percentage':
      return (num * 100).toFixed(props.decimalPlaces) + '%'

    case 'currency':
      return new Intl.NumberFormat('zh-TW', {
        style: 'currency',
        currency: 'TWD',
        minimumFractionDigits: props.decimalPlaces,
        maximumFractionDigits: props.decimalPlaces
      }).format(num)

    case 'compact':
      if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M'
      } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K'
      }
      return num.toFixed(props.decimalPlaces)

    default: // number
      return new Intl.NumberFormat('zh-TW', {
        minimumFractionDigits: props.decimalPlaces,
        maximumFractionDigits: props.decimalPlaces
      }).format(num)
  }
})
</script>

<style scoped>
.stats-card {
  height: 100%;
  transition: all 0.3s ease;
}

.stats-card:hover {
  transform: translateY(-2px);
}

.stats-card--loading {
  opacity: 0.8;
}

.stats-card__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.stats-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 12px;
  color: white;
  flex-shrink: 0;
}

.stats-card__title {
  flex: 1;
  min-width: 0;
}

.stats-card__title h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.2;
}

.stats-card__title p {
  margin: 4px 0 0 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.2;
}

.stats-card__actions {
  flex-shrink: 0;
}

.stats-card__content {
  padding: 8px 0;
}

.stats-card__loading {
  padding: 20px 0;
}

.stats-card__error {
  margin: -8px 0;
}

.stats-card__value {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-bottom: 12px;
}

.stats-card__number {
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
}

.stats-card__unit {
  font-size: 14px;
  color: #909399;
  font-weight: 500;
}

.stats-card__trend {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 8px;
}

.stats-card__trend-icon {
  flex-shrink: 0;
}

.stats-card__trend-icon--up {
  color: #67C23A;
}

.stats-card__trend-icon--down {
  color: #F56C6C;
}

.stats-card__trend-value {
  font-size: 14px;
  font-weight: 600;
}

.stats-card__trend-value--up {
  color: #67C23A;
}

.stats-card__trend-value--down {
  color: #F56C6C;
}

.stats-card__trend-label {
  font-size: 12px;
  color: #909399;
}

.stats-card__extra {
  margin-bottom: 8px;
}

.stats-card__description {
  font-size: 12px;
  color: #606266;
  line-height: 1.4;
}

.stats-card__footer {
  padding-top: 8px;
  border-top: 1px solid #EBEEF5;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .stats-card__header {
    gap: 8px;
  }

  .stats-card__icon {
    width: 40px;
    height: 40px;
  }

  .stats-card__title h3 {
    font-size: 14px;
  }

  .stats-card__number {
    font-size: 24px;
  }
}

/* 深色模式適配 */
.dark .stats-card__title h3 {
  color: #E5EAF3;
}

.dark .stats-card__description {
  color: #CFD3DC;
}
</style>