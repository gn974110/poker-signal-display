<template>
  <div class="error-boundary">
    <div v-if="hasError" class="error-boundary__content">
      <div class="error-boundary__icon">
        <el-icon :size="48" color="var(--theme-danger, var(--el-color-danger))">
          <Warning />
        </el-icon>
      </div>

      <div class="error-boundary__message">
        <h3 class="error-boundary__title">{{ title }}</h3>
        <p class="error-boundary__description">{{ description }}</p>

        <div v-if="showDetails && errorDetails" class="error-boundary__details">
          <el-collapse v-model="activeCollapse">
            <el-collapse-item title="錯誤詳情" name="error-details">
              <pre class="error-boundary__stack">{{ errorDetails }}</pre>
            </el-collapse-item>
          </el-collapse>
        </div>
      </div>

      <div class="error-boundary__actions">
        <el-button @click="handleRetry" type="primary" :icon="Refresh">
          重試
        </el-button>
        <el-button @click="handleReload" :icon="RefreshRight">
          重新載入頁面
        </el-button>
        <el-button
          v-if="showReport"
          @click="handleReport"
          type="info"
          :icon="Document"
        >
          回報問題
        </el-button>
      </div>
    </div>

    <slot v-else />
  </div>
</template>

<script setup>
import { ref, onErrorCaptured, computed } from 'vue'
import { Warning, Refresh, RefreshRight, Document } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  title: {
    type: String,
    default: '糟糕！出現了錯誤'
  },
  description: {
    type: String,
    default: '抱歉，系統遇到了未預期的錯誤。請嘗試重新載入頁面，或聯繫技術支援。'
  },
  showDetails: {
    type: Boolean,
    default: false
  },
  showReport: {
    type: Boolean,
    default: true
  },
  onRetry: {
    type: Function,
    default: null
  }
})

const emit = defineEmits(['error', 'retry', 'report'])

const hasError = ref(false)
const errorDetails = ref('')
const activeCollapse = ref([])

// 捕獲子組件錯誤
onErrorCaptured((error, instance, info) => {
  console.error('ErrorBoundary 捕獲錯誤:', error)
  console.error('組件實例:', instance)
  console.error('錯誤訊息:', info)

  hasError.value = true
  errorDetails.value = `${error.message}\n\n${error.stack}\n\n組件: ${info}`

  // 發送錯誤事件
  emit('error', { error, instance, info })

  // 阻止錯誤向上傳播
  return false
})

// 重試處理
const handleRetry = () => {
  if (props.onRetry) {
    props.onRetry()
  } else {
    hasError.value = false
    errorDetails.value = ''
    activeCollapse.value = []
  }

  emit('retry')
  ElMessage.success('正在重試...')
}

// 重新載入頁面
const handleReload = () => {
  if (typeof window !== 'undefined') {
    window.location.reload()
  }
}

// 回報問題
const handleReport = () => {
  const reportData = {
    error: errorDetails.value,
    userAgent: navigator.userAgent,
    url: window.location.href,
    timestamp: new Date().toISOString()
  }

  // 這裡可以實現錯誤回報邏輯
  console.log('錯誤回報數據:', reportData)
  emit('report', reportData)

  ElMessage.info('錯誤回報已記錄，感謝您的反饋')
}

// 重置錯誤狀態（供外部調用）
const resetError = () => {
  hasError.value = false
  errorDetails.value = ''
  activeCollapse.value = []
}

defineExpose({
  resetError,
  hasError: computed(() => hasError.value)
})
</script>

<style scoped>
.error-boundary {
  width: 100%;
  min-height: inherit;
}

.error-boundary__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
  text-align: center;
  min-height: 400px;
  background: var(--theme-bg-primary, var(--el-bg-color));
  border-radius: 12px;
  border: 1px solid var(--theme-border-light, var(--el-border-color-light));
}

.error-boundary__icon {
  margin-bottom: 24px;
  opacity: 0.8;
}

.error-boundary__message {
  max-width: 600px;
  margin-bottom: 32px;
}

.error-boundary__title {
  font-size: 24px;
  font-weight: 600;
  color: var(--theme-text-primary, var(--el-text-color-primary));
  margin: 0 0 16px 0;
  line-height: 1.4;
}

.error-boundary__description {
  font-size: 16px;
  color: var(--theme-text-regular, var(--el-text-color-regular));
  margin: 0 0 24px 0;
  line-height: 1.6;
}

.error-boundary__details {
  width: 100%;
  text-align: left;
  margin-top: 16px;
}

.error-boundary__stack {
  background: var(--theme-bg-secondary, var(--el-bg-color-page));
  border: 1px solid var(--theme-border-base, var(--el-border-color));
  border-radius: 6px;
  padding: 16px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 12px;
  color: var(--theme-text-regular, var(--el-text-color-regular));
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 300px;
  overflow-y: auto;
}

.error-boundary__actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .error-boundary__content {
    padding: 32px 16px;
    min-height: 300px;
  }

  .error-boundary__title {
    font-size: 20px;
  }

  .error-boundary__description {
    font-size: 14px;
  }

  .error-boundary__actions {
    flex-direction: column;
    width: 100%;
  }

  .error-boundary__actions .el-button {
    width: 100%;
  }
}

/* 可訪問性 */
@media (prefers-reduced-motion: reduce) {
  .error-boundary__icon {
    animation: none;
  }
}

/* 打印樣式 */
@media print {
  .error-boundary__actions {
    display: none;
  }
}
</style>