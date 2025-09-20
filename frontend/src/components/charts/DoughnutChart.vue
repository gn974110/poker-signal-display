<template>
  <BaseChart
    :loading="loading"
    :error="error"
    :height="height"
    @chart-click="handleChartClick"
    @chart-hover="handleChartHover"
  >
    <Doughnut
      :data="chartData"
      :options="chartOptions"
      :key="chartKey"
    />
  </BaseChart>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  CategoryScale
} from 'chart.js'
import BaseChart from './BaseChart.vue'

// 註冊 Chart.js 組件
ChartJS.register(Title, Tooltip, Legend, ArcElement, CategoryScale)

const props = defineProps({
  data: {
    type: Array,
    required: true,
    default: () => []
  },
  labels: {
    type: Array,
    required: true,
    default: () => []
  },
  colors: {
    type: Array,
    default: () => [
      '#409EFF', // Element Plus 主藍色
      '#67C23A', // 成功綠色
      '#E6A23C', // 警告橙色
      '#F56C6C', // 危險紅色
      '#909399', // 信息灰色
      '#0084FF', // 深藍色
      '#1BC7B1', // 青綠色
      '#FF6B6B', // 珊瑚紅
      '#4ECDC4', // 淺青色
      '#45B7D1'  // 天藍色
    ]
  },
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
  },
  showValues: {
    type: Boolean,
    default: true
  },
  showPercentage: {
    type: Boolean,
    default: true
  },
  centerText: {
    type: String,
    default: ''
  },
  centerValue: {
    type: [String, Number],
    default: ''
  },
  cutout: {
    type: String,
    default: '60%'
  }
})

const emit = defineEmits(['chart-click', 'chart-hover'])

const chartKey = ref(0)
const baseChart = ref(null)

// 圖表數據
const chartData = computed(() => {
  if (!props.data.length || !props.labels.length) {
    return {
      labels: [],
      datasets: []
    }
  }

  return {
    labels: props.labels,
    datasets: [
      {
        data: props.data,
        backgroundColor: props.colors.slice(0, props.data.length),
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverBorderWidth: 4,
        hoverOffset: 8,
        spacing: 2
      }
    ]
  }
})

// 圖表配置選項
const chartOptions = computed(() => {
  const baseOptions = baseChart.value?.getBaseOptions?.() || {}

  return {
    ...baseOptions,
    cutout: props.cutout,
    plugins: {
      ...baseOptions.plugins,
      legend: {
        ...baseOptions.plugins?.legend,
        position: 'bottom',
        labels: {
          ...baseOptions.plugins?.legend?.labels,
          generateLabels: (chart) => {
            const data = chart.data
            if (data.labels.length && data.datasets.length) {
              return data.labels.map((label, i) => {
                const dataset = data.datasets[0]
                const value = dataset.data[i]
                const total = dataset.data.reduce((a, b) => a + b, 0)
                const percentage = ((value / total) * 100).toFixed(1)

                let labelText = label
                if (props.showValues) {
                  labelText += `: ${value}`
                }
                if (props.showPercentage) {
                  labelText += ` (${percentage}%)`
                }

                return {
                  text: labelText,
                  fillStyle: dataset.backgroundColor[i],
                  strokeStyle: dataset.borderColor,
                  lineWidth: dataset.borderWidth,
                  hidden: false,
                  index: i
                }
              })
            }
            return []
          }
        }
      },
      tooltip: {
        ...baseOptions.plugins?.tooltip,
        callbacks: {
          label: (context) => {
            const label = context.label || ''
            const value = context.parsed
            const total = context.dataset.data.reduce((a, b) => a + b, 0)
            const percentage = ((value / total) * 100).toFixed(1)

            let tooltipText = label
            if (props.showValues) {
              tooltipText += `: ${value}`
            }
            if (props.showPercentage) {
              tooltipText += ` (${percentage}%)`
            }

            return tooltipText
          }
        }
      }
    },
    // 添加中心文字插件
    plugins: [
      ...(baseOptions.plugins || []),
      {
        id: 'centerText',
        beforeDraw: (chart) => {
          if (props.centerText || props.centerValue) {
            const { ctx, chartArea } = chart
            ctx.save()

            const centerX = (chartArea.left + chartArea.right) / 2
            const centerY = (chartArea.top + chartArea.bottom) / 2

            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'

            // 繪製中心標題
            if (props.centerText) {
              ctx.font = '14px PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif'
              ctx.fillStyle = '#666666'
              ctx.fillText(props.centerText, centerX, centerY - 10)
            }

            // 繪製中心數值
            if (props.centerValue) {
              ctx.font = 'bold 24px PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif'
              ctx.fillStyle = '#333333'
              ctx.fillText(props.centerValue.toString(), centerX, centerY + 15)
            }

            ctx.restore()
          }
        }
      }
    ]
  }
})

// 事件處理
const handleChartClick = (data) => {
  emit('chart-click', data)
}

const handleChartHover = (data) => {
  emit('chart-hover', data)
}

// 監聽數據變化，重新渲染圖表
watch([() => props.data, () => props.labels], () => {
  chartKey.value++
}, { deep: true })
</script>

<style scoped>
/* 響應式調整 */
@media (max-width: 768px) {
  :deep(.chart-wrapper) {
    height: 350px;
  }
}

@media (max-width: 480px) {
  :deep(.chart-wrapper) {
    height: 300px;
  }
}
</style>