<template>
  <transition name="loading-fade">
    <div v-if="visible" class="global-loading" :class="{ 'global-loading--overlay': overlay }">
      <div class="global-loading__content">
        <el-icon class="global-loading__icon" :size="size">
          <Loading />
        </el-icon>
        <div v-if="text" class="global-loading__text">{{ text }}</div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { computed } from 'vue'
import { Loading } from '@element-plus/icons-vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  text: {
    type: String,
    default: '載入中...'
  },
  size: {
    type: [Number, String],
    default: 40
  },
  overlay: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:visible'])

const handleBackdropClick = () => {
  if (!props.overlay) {
    emit('update:visible', false)
  }
}
</script>

<style scoped>
.global-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  width: 100%;
}

.global-loading--overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(2px);
  z-index: 9999;
  min-height: 100vh;
}

.dark .global-loading--overlay {
  background: rgba(20, 20, 20, 0.8);
}

.global-loading__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 32px;
  background: var(--theme-bg-primary, var(--el-bg-color));
  border-radius: 12px;
  box-shadow: var(--theme-shadow-base, var(--el-box-shadow-base));
  border: 1px solid var(--theme-border-light, var(--el-border-color-light));
}

.global-loading__icon {
  color: var(--theme-primary, var(--el-color-primary));
  animation: loading-rotate 1.5s linear infinite;
}

.global-loading__text {
  color: var(--theme-text-regular, var(--el-text-color-regular));
  font-size: 14px;
  text-align: center;
  max-width: 200px;
  line-height: 1.5;
}

/* 動畫效果 */
.loading-fade-enter-active,
.loading-fade-leave-active {
  transition: all 0.3s ease;
}

.loading-fade-enter-from,
.loading-fade-leave-to {
  opacity: 0;
}

.loading-fade-enter-from .global-loading__content,
.loading-fade-leave-to .global-loading__content {
  transform: scale(0.9) translateY(-20px);
}

@keyframes loading-rotate {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

/* 響應式設計 */
@media (max-width: 768px) {
  .global-loading__content {
    padding: 24px;
    margin: 16px;
  }

  .global-loading__text {
    font-size: 13px;
  }
}

/* 可訪問性 */
.global-loading[aria-hidden="true"] {
  pointer-events: none;
}

/* 觸摸設備優化 */
@media (hover: none) and (pointer: coarse) {
  .global-loading__content {
    min-height: 44px;
    min-width: 44px;
  }
}
</style>