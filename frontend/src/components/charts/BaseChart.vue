<template>
  <div class="chart-container">
    <div v-if="loading" class="chart-loading">
      <el-skeleton :rows="5" animated />
    </div>
    <div v-else-if="error" class="chart-error">
      <el-alert
        :title="error"
        type="error"
        show-icon
        :closable="false"
      />
    </div>
    <div v-else class="chart-wrapper">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'

const props = defineProps({
  loading: {
    type: Boolean,
    default: false
  },
  error: {
    type: String,
    default: null
  },
  height: {
    type: String,
    default: '400px'
  }
})

const emit = defineEmits(['chart-click', 'chart-hover'])

// 圖表點擊事件處理
const handleChartClick = (event, elements) => {
  emit('chart-click', { event, elements })
}

// 圖表懸停事件處理
const handleChartHover = (event, elements) => {
  emit('chart-hover', { event, elements })
}

// 共用的圖表選項配置
const getBaseOptions = (customOptions = {}) => {
  const baseOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          usePointStyle: true,
          font: {
            family: 'PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif'
          }
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: '#409eff',
        borderWidth: 1,
        titleFont: {
          family: 'PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif'
        },
        bodyFont: {
          family: 'PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif'
        }
      }
    },
    onClick: handleChartClick,
    onHover: handleChartHover
  }

  // 深度合併自定義選項
  return mergeDeep(baseOptions, customOptions)
}

// 深度合併對象的工具函數
const mergeDeep = (target, source) => {
  if (typeof target !== 'object' || target === null) {
    return source
  }

  if (typeof source !== 'object' || source === null) {
    return target
  }

  const result = { ...target }

  for (const key in source) {
    if (source.hasOwnProperty(key)) {
      if (typeof source[key] === 'object' && source[key] !== null && !Array.isArray(source[key])) {
        result[key] = mergeDeep(target[key], source[key])
      } else {
        result[key] = source[key]
      }
    }
  }

  return result
}

defineExpose({
  getBaseOptions
})
</script>

<style scoped>
.chart-container {
  width: 100%;
  position: relative;
}

.chart-wrapper {
  width: 100%;
  height: v-bind(height);
}

.chart-loading {
  padding: 20px;
}

.chart-error {
  padding: 20px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .chart-wrapper {
    height: 300px;
  }
}

@media (max-width: 480px) {
  .chart-wrapper {
    height: 250px;
  }
}
</style>