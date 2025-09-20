<template>
  <BaseChart
    :loading="loading"
    :error="error"
    :height="height"
    @chart-click="handleChartClick"
    @chart-hover="handleChartHover"
  >
    <Bar
      :data="chartData"
      :options="chartOptions"
      :key="chartKey"
    />
  </BaseChart>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale
} from 'chart.js'
import BaseChart from './BaseChart.vue'

// 註冊 Chart.js 組件
ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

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
  datasets: {
    type: Array,
    default: () => null
  },
  colors: {
    type: Array,
    default: () => [
      '#409EFF', // Element Plus 主藍色
      '#67C23A', // 成功綠色
      '#E6A23C', // 警告橙色
      '#F56C6C', // 危險紅色
      '#909399'  // 信息灰色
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
  horizontal: {
    type: Boolean,
    default: false
  },
  showValues: {
    type: Boolean,
    default: true
  },
  title: {
    type: String,
    default: ''
  },
  xAxisLabel: {
    type: String,
    default: ''
  },
  yAxisLabel: {
    type: String,
    default: ''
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

  // 如果提供了自定義數據集，使用自定義數據集
  if (props.datasets) {
    return {
      labels: props.labels,
      datasets: props.datasets.map((dataset, index) => ({
        ...dataset,
        backgroundColor: dataset.backgroundColor || props.colors[index % props.colors.length],
        borderColor: dataset.borderColor || props.colors[index % props.colors.length],
        borderWidth: dataset.borderWidth || 1,
        borderRadius: dataset.borderRadius || 4,
        borderSkipped: false
      }))
    }
  }

  // 默認單一數據集
  return {
    labels: props.labels,
    datasets: [
      {
        data: props.data,
        backgroundColor: props.colors[0],
        borderColor: props.colors[0],
        borderWidth: 1,
        borderRadius: 4,
        borderSkipped: false,
        hoverBackgroundColor: props.colors[0] + 'CC',
        hoverBorderColor: props.colors[0],
        hoverBorderWidth: 2
      }
    ]
  }
})

// 圖表配置選項
const chartOptions = computed(() => {
  const baseOptions = baseChart.value?.getBaseOptions?.() || {}

  return {
    ...baseOptions,
    indexAxis: props.horizontal ? 'y' : 'x',
    plugins: {
      ...baseOptions.plugins,
      title: {
        display: !!props.title,
        text: props.title,
        font: {
          family: 'PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif',
          size: 16,
          weight: 'bold'
        },
        padding: {
          top: 10,
          bottom: 30
        }
      },
      legend: {
        ...baseOptions.plugins?.legend,
        display: props.datasets ? props.datasets.length > 1 : false
      },
      tooltip: {
        ...baseOptions.plugins?.tooltip,
        callbacks: {
          label: (context) => {
            const label = context.dataset.label || ''
            const value = context.parsed[props.horizontal ? 'x' : 'y']
            return `${label}: ${value}`
          }
        }
      }
    },
    scales: {
      x: {
        display: true,
        title: {
          display: !!props.xAxisLabel,
          text: props.xAxisLabel,
          font: {
            family: 'PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif'
          }
        },
        ticks: {
          font: {
            family: 'PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif'
          }
        },
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        }
      },
      y: {
        display: true,
        title: {
          display: !!props.yAxisLabel,
          text: props.yAxisLabel,
          font: {
            family: 'PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif'
          }
        },
        ticks: {
          font: {
            family: 'PingFang SC, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif'
          }
        },
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        }
      }
    },
    animation: {
      duration: 1000,
      easing: 'easeOutQuart'
    }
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
watch([() => props.data, () => props.labels, () => props.datasets], () => {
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