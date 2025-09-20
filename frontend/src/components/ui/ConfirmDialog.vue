<template>
  <el-dialog
    v-model="visible"
    :title="title"
    :width="width"
    :show-close="showClose"
    :close-on-click-modal="closeOnClickModal"
    :close-on-press-escape="closeOnPressEscape"
    :before-close="handleClose"
    class="confirm-dialog"
    :class="{ [`confirm-dialog--${type}`]: type }"
    append-to-body
  >
    <div class="confirm-dialog__content">
      <div v-if="icon || type" class="confirm-dialog__icon">
        <el-icon :size="48" :color="iconColor">
          <component :is="iconComponent" />
        </el-icon>
      </div>

      <div class="confirm-dialog__message">
        <div v-if="message" class="confirm-dialog__text">
          {{ message }}
        </div>
        <div v-if="html" class="confirm-dialog__html" v-html="html"></div>
        <slot />
      </div>
    </div>

    <template #footer>
      <div class="confirm-dialog__actions">
        <el-button
          v-if="showCancelButton"
          :loading="loading"
          @click="handleCancel"
          :size="buttonSize"
        >
          {{ cancelButtonText }}
        </el-button>
        <el-button
          :type="confirmButtonType"
          :loading="loading"
          @click="handleConfirm"
          :size="buttonSize"
          autofocus
        >
          {{ confirmButtonText }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import {
  QuestionFilled,
  WarningFilled,
  CircleCloseFilled,
  InfoFilled,
  SuccessFilled
} from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: '確認操作'
  },
  message: {
    type: String,
    default: ''
  },
  html: {
    type: String,
    default: ''
  },
  type: {
    type: String,
    default: 'warning',
    validator: (value) => ['info', 'success', 'warning', 'error', 'question'].includes(value)
  },
  icon: {
    type: [String, Object],
    default: null
  },
  width: {
    type: [String, Number],
    default: '420px'
  },
  showClose: {
    type: Boolean,
    default: true
  },
  closeOnClickModal: {
    type: Boolean,
    default: false
  },
  closeOnPressEscape: {
    type: Boolean,
    default: true
  },
  showCancelButton: {
    type: Boolean,
    default: true
  },
  confirmButtonText: {
    type: String,
    default: '確認'
  },
  cancelButtonText: {
    type: String,
    default: '取消'
  },
  confirmButtonType: {
    type: String,
    default: 'primary'
  },
  buttonSize: {
    type: String,
    default: 'default'
  },
  beforeConfirm: {
    type: Function,
    default: null
  },
  beforeCancel: {
    type: Function,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel', 'close'])

const visible = ref(props.modelValue)
const loading = ref(false)

// 圖標映射
const iconMap = {
  info: InfoFilled,
  success: SuccessFilled,
  warning: WarningFilled,
  error: CircleCloseFilled,
  question: QuestionFilled
}

const colorMap = {
  info: 'var(--theme-info, var(--el-color-info))',
  success: 'var(--theme-success, var(--el-color-success))',
  warning: 'var(--theme-warning, var(--el-color-warning))',
  error: 'var(--theme-danger, var(--el-color-danger))',
  question: 'var(--theme-primary, var(--el-color-primary))'
}

const iconComponent = computed(() => {
  if (props.icon) {
    return props.icon
  }
  return iconMap[props.type] || QuestionFilled
})

const iconColor = computed(() => {
  return colorMap[props.type] || colorMap.question
})

// 監聽 modelValue 變化
watch(() => props.modelValue, (newVal) => {
  visible.value = newVal
})

watch(visible, (newVal) => {
  emit('update:modelValue', newVal)
})

// 處理確認
const handleConfirm = async () => {
  try {
    loading.value = true

    // 執行前置檢查
    if (props.beforeConfirm) {
      const result = await props.beforeConfirm()
      if (result === false) {
        return
      }
    }

    emit('confirm')
    visible.value = false
  } catch (error) {
    console.error('確認操作失敗:', error)
  } finally {
    loading.value = false
  }
}

// 處理取消
const handleCancel = async () => {
  try {
    // 執行前置檢查
    if (props.beforeCancel) {
      const result = await props.beforeCancel()
      if (result === false) {
        return
      }
    }

    emit('cancel')
    visible.value = false
  } catch (error) {
    console.error('取消操作失敗:', error)
  }
}

// 處理關閉
const handleClose = (done) => {
  if (loading.value) {
    return
  }

  emit('close')
  done()
}

// 外部調用方法
const show = () => {
  visible.value = true
}

const hide = () => {
  visible.value = false
}

defineExpose({
  show,
  hide,
  loading: computed(() => loading.value)
})
</script>

<style scoped>
.confirm-dialog :deep(.el-dialog__header) {
  padding: 24px 24px 16px;
  border-bottom: 1px solid var(--theme-border-light, var(--el-border-color-light));
}

.confirm-dialog :deep(.el-dialog__body) {
  padding: 24px;
}

.confirm-dialog :deep(.el-dialog__footer) {
  padding: 16px 24px 24px;
  border-top: 1px solid var(--theme-border-light, var(--el-border-color-light));
  background: var(--theme-bg-secondary, var(--el-bg-color-page));
}

.confirm-dialog__content {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  min-height: 80px;
}

.confirm-dialog__icon {
  flex-shrink: 0;
  margin-top: 4px;
}

.confirm-dialog__message {
  flex: 1;
  min-width: 0;
}

.confirm-dialog__text,
.confirm-dialog__html {
  font-size: 16px;
  line-height: 1.6;
  color: var(--theme-text-regular, var(--el-text-color-regular));
  word-break: break-word;
}

.confirm-dialog__html :deep(p) {
  margin: 0 0 12px 0;
}

.confirm-dialog__html :deep(p:last-child) {
  margin-bottom: 0;
}

.confirm-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 類型特定樣式 */
.confirm-dialog--error :deep(.el-dialog__title) {
  color: var(--theme-danger, var(--el-color-danger));
}

.confirm-dialog--warning :deep(.el-dialog__title) {
  color: var(--theme-warning, var(--el-color-warning));
}

.confirm-dialog--success :deep(.el-dialog__title) {
  color: var(--theme-success, var(--el-color-success));
}

.confirm-dialog--info :deep(.el-dialog__title) {
  color: var(--theme-info, var(--el-color-info));
}

/* 響應式設計 */
@media (max-width: 768px) {
  .confirm-dialog :deep(.el-dialog) {
    width: 90% !important;
    margin: 5vh auto !important;
  }

  .confirm-dialog :deep(.el-dialog__header),
  .confirm-dialog :deep(.el-dialog__body) {
    padding: 20px 16px;
  }

  .confirm-dialog :deep(.el-dialog__footer) {
    padding: 12px 16px 20px;
  }

  .confirm-dialog__content {
    gap: 16px;
    min-height: 60px;
  }

  .confirm-dialog__icon :deep(.el-icon) {
    font-size: 36px !important;
  }

  .confirm-dialog__text,
  .confirm-dialog__html {
    font-size: 15px;
  }

  .confirm-dialog__actions {
    flex-direction: column-reverse;
    gap: 8px;
  }

  .confirm-dialog__actions .el-button {
    width: 100%;
    margin: 0;
  }
}

/* 可訪問性 */
.confirm-dialog :deep(.el-dialog) {
  outline: none;
}

.confirm-dialog :deep(.el-button[autofocus]) {
  outline: 2px solid var(--theme-primary, var(--el-color-primary));
  outline-offset: 2px;
}

/* 觸摸設備優化 */
@media (hover: none) and (pointer: coarse) {
  .confirm-dialog__actions .el-button {
    min-height: 44px;
    padding: 12px 20px;
  }
}

/* 動畫增強 */
.confirm-dialog :deep(.el-dialog) {
  transition: all 0.3s ease;
}

.confirm-dialog :deep(.el-overlay) {
  backdrop-filter: blur(2px);
}

/* 深色模式適配 */
.dark .confirm-dialog :deep(.el-dialog__footer) {
  background: var(--theme-bg-tertiary, var(--el-bg-color-page));
}
</style>