<template>
  <teleport to="body">
    <div class="toast-container" :class="`toast-container--${position}`">
      <transition-group name="toast" tag="div">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast"
          :class="[
            `toast--${toast.type}`,
            { 'toast--with-action': toast.action }
          ]"
          @click="handleToastClick(toast)"
        >
          <div class="toast__icon">
            <el-icon :size="20">
              <component :is="getIcon(toast.type)" />
            </el-icon>
          </div>

          <div class="toast__content">
            <div class="toast__title" v-if="toast.title">{{ toast.title }}</div>
            <div class="toast__message">{{ toast.message }}</div>
          </div>

          <div v-if="toast.action" class="toast__action">
            <el-button
              size="small"
              :type="toast.action.type || 'primary'"
              @click.stop="handleAction(toast)"
            >
              {{ toast.action.text }}
            </el-button>
          </div>

          <div class="toast__close" @click.stop="removeToast(toast.id)">
            <el-icon :size="16">
              <Close />
            </el-icon>
          </div>

          <div
            v-if="toast.duration > 0"
            class="toast__progress"
            :style="{ animationDuration: `${toast.duration}ms` }"
          ></div>
        </div>
      </transition-group>
    </div>
  </teleport>
</template>

<script setup>
import { ref, computed } from 'vue'
import {
  Close,
  SuccessFilled,
  WarningFilled,
  CircleCloseFilled,
  InfoFilled
} from '@element-plus/icons-vue'

const props = defineProps({
  position: {
    type: String,
    default: 'top-right',
    validator: (value) => [
      'top-left', 'top-center', 'top-right',
      'bottom-left', 'bottom-center', 'bottom-right'
    ].includes(value)
  }
})

const toasts = ref([])

// 圖標映射
const iconMap = {
  success: SuccessFilled,
  warning: WarningFilled,
  error: CircleCloseFilled,
  info: InfoFilled
}

const getIcon = (type) => iconMap[type] || InfoFilled

// 添加吐司通知
const addToast = (options) => {
  const toast = {
    id: Date.now() + Math.random(),
    type: 'info',
    title: '',
    message: '',
    duration: 4000,
    clickable: false,
    action: null,
    ...options
  }

  toasts.value.push(toast)

  // 自動移除
  if (toast.duration > 0) {
    setTimeout(() => {
      removeToast(toast.id)
    }, toast.duration)
  }

  return toast.id
}

// 移除吐司通知
const removeToast = (id) => {
  const index = toasts.value.findIndex(toast => toast.id === id)
  if (index > -1) {
    toasts.value.splice(index, 1)
  }
}

// 清除所有通知
const clearAll = () => {
  toasts.value = []
}

// 處理吐司點擊
const handleToastClick = (toast) => {
  if (toast.clickable && toast.onClick) {
    toast.onClick(toast)
  }
}

// 處理動作按鈕點擊
const handleAction = (toast) => {
  if (toast.action && toast.action.handler) {
    toast.action.handler(toast)
  }
  removeToast(toast.id)
}

// 便捷方法
const success = (message, options = {}) => {
  return addToast({
    type: 'success',
    message,
    ...options
  })
}

const warning = (message, options = {}) => {
  return addToast({
    type: 'warning',
    message,
    ...options
  })
}

const error = (message, options = {}) => {
  return addToast({
    type: 'error',
    message,
    duration: 6000, // 錯誤訊息顯示更久
    ...options
  })
}

const info = (message, options = {}) => {
  return addToast({
    type: 'info',
    message,
    ...options
  })
}

defineExpose({
  addToast,
  removeToast,
  clearAll,
  success,
  warning,
  error,
  info
})
</script>

<style scoped>
.toast-container {
  position: fixed;
  z-index: 10000;
  pointer-events: none;
  max-width: 400px;
  width: 100%;
}

/* 位置樣式 */
.toast-container--top-left {
  top: 20px;
  left: 20px;
}

.toast-container--top-center {
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
}

.toast-container--top-right {
  top: 20px;
  right: 20px;
}

.toast-container--bottom-left {
  bottom: 20px;
  left: 20px;
}

.toast-container--bottom-center {
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
}

.toast-container--bottom-right {
  bottom: 20px;
  right: 20px;
}

.toast {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  margin-bottom: 12px;
  background: var(--theme-bg-primary, var(--el-bg-color));
  border: 1px solid var(--theme-border-light, var(--el-border-color-light));
  border-radius: 8px;
  box-shadow: var(--theme-shadow-base, var(--el-box-shadow-base));
  pointer-events: all;
  cursor: default;
  overflow: hidden;
  min-height: 44px; /* 觸摸友好的最小高度 */
}

.toast--with-action {
  cursor: pointer;
}

/* 類型樣式 */
.toast--success {
  border-left: 4px solid var(--theme-success, var(--el-color-success));
}

.toast--success .toast__icon {
  color: var(--theme-success, var(--el-color-success));
}

.toast--warning {
  border-left: 4px solid var(--theme-warning, var(--el-color-warning));
}

.toast--warning .toast__icon {
  color: var(--theme-warning, var(--el-color-warning));
}

.toast--error {
  border-left: 4px solid var(--theme-danger, var(--el-color-danger));
}

.toast--error .toast__icon {
  color: var(--theme-danger, var(--el-color-danger));
}

.toast--info {
  border-left: 4px solid var(--theme-info, var(--el-color-info));
}

.toast--info .toast__icon {
  color: var(--theme-info, var(--el-color-info));
}

.toast__icon {
  flex-shrink: 0;
  margin-top: 2px;
}

.toast__content {
  flex: 1;
  min-width: 0;
}

.toast__title {
  font-weight: 600;
  font-size: 14px;
  color: var(--theme-text-primary, var(--el-text-color-primary));
  margin-bottom: 4px;
  line-height: 1.4;
}

.toast__message {
  font-size: 14px;
  color: var(--theme-text-regular, var(--el-text-color-regular));
  line-height: 1.5;
  word-break: break-word;
}

.toast__action {
  flex-shrink: 0;
  margin-left: 8px;
}

.toast__close {
  position: absolute;
  top: 8px;
  right: 8px;
  cursor: pointer;
  color: var(--theme-text-placeholder, var(--el-text-color-placeholder));
  transition: color 0.2s;
  padding: 4px;
  border-radius: 4px;
}

.toast__close:hover {
  color: var(--theme-text-regular, var(--el-text-color-regular));
  background: var(--theme-bg-secondary, var(--el-bg-color-page));
}

.toast__progress {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 3px;
  background: var(--theme-primary, var(--el-color-primary));
  animation: toast-progress linear forwards;
  opacity: 0.6;
}

/* 動畫效果 */
.toast-enter-active {
  transition: all 0.3s ease;
}

.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.toast-container--top-left .toast-enter-from,
.toast-container--bottom-left .toast-enter-from {
  transform: translateX(-100%);
}

.toast-container--top-left .toast-leave-to,
.toast-container--bottom-left .toast-leave-to {
  transform: translateX(-100%);
}

.toast-container--top-center .toast-enter-from,
.toast-container--bottom-center .toast-enter-from {
  transform: translateY(-100%);
}

.toast-container--top-center .toast-leave-to,
.toast-container--bottom-center .toast-leave-to {
  transform: translateY(-100%);
}

@keyframes toast-progress {
  from {
    width: 100%;
  }
  to {
    width: 0%;
  }
}

/* 響應式設計 */
@media (max-width: 768px) {
  .toast-container {
    left: 16px !important;
    right: 16px !important;
    max-width: none;
    transform: none !important;
  }

  .toast {
    margin-bottom: 8px;
    padding: 12px;
  }

  .toast__message {
    font-size: 13px;
  }
}

/* 可訪問性 */
@media (prefers-reduced-motion: reduce) {
  .toast-enter-active,
  .toast-leave-active {
    transition: opacity 0.2s ease;
  }

  .toast-enter-from,
  .toast-leave-to {
    transform: none;
  }

  .toast__progress {
    animation: none;
  }
}
</style>