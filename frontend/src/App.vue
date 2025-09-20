<template>
  <div id="app">
<<<<<<< HEAD
    <!-- 使用 RouterView 來顯示路由組件 -->
    <RouterView />
  </div>
</template>

<script>
import { RouterView } from 'vue-router'

export default {
  name: 'App',
  components: {
    RouterView
  }
}
</script>

<style>
/* 全局樣式 */
=======
    <!-- 跳過導航連結 -->
    <a href="#main-content" class="skip-link">跳過導航</a>

    <AppNavigation />
    <main id="main-content" class="app-main" tabindex="-1">
      <ErrorBoundary>
        <router-view />
      </ErrorBoundary>
    </main>

    <!-- 全局 UI 組件 -->
    <GlobalLoading
      v-model:visible="globalLoading"
      :aria-hidden="!globalLoading"
      role="status"
      aria-live="polite"
    />
    <ToastContainer
      ref="toastContainerRef"
      position="top-right"
      role="region"
      aria-label="通知訊息"
    />
    <ConfirmDialog
      ref="confirmDialogRef"
      role="dialog"
      aria-modal="true"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import AppNavigation from '@/components/AppNavigation.vue'
import ErrorBoundary from '@/components/ui/ErrorBoundary.vue'
import GlobalLoading from '@/components/ui/GlobalLoading.vue'
import ToastContainer from '@/components/ui/ToastContainer.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { useTheme } from '@/composables/useTheme'
import { useUI, useLoading } from '@/composables/useUI'

// 初始化主題系統
const { initTheme } = useTheme()

// 初始化 UI 系統
const ui = useUI()
const { globalLoading } = useLoading()

// 組件引用
const toastContainerRef = ref(null)
const confirmDialogRef = ref(null)

onMounted(() => {
  console.log('撲克信號顯示系統已啟動')

  // 初始化主題
  initTheme()

  // 註冊全局 UI 組件
  ui.registerToastContainer(toastContainerRef.value)
  ui.registerConfirmDialog(confirmDialogRef.value)

  // 全局錯誤處理
  window.addEventListener('unhandledrejection', (event) => {
    console.error('未處理的 Promise 錯誤:', event.reason)
    ui.toast.error('系統發生未預期的錯誤，請重試')
  })
})
</script>

<style>
>>>>>>> epic/poker-signal-display
#app {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', '微軟雅黑', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #2c3e50;
<<<<<<< HEAD
}

* {
  margin: 0;
  padding: 0;
=======
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-main {
  flex: 1;
  overflow-x: hidden;
}

* {
>>>>>>> epic/poker-signal-display
  box-sizing: border-box;
}

html, body {
<<<<<<< HEAD
  height: 100%;
  overflow-x: hidden;
}

/* Element Plus 自定義主題顏色 */
:root {
  --el-color-primary: #409eff;
  --el-color-primary-light-3: #79bbff;
  --el-color-primary-light-5: #a0cfff;
  --el-color-primary-light-7: #c6e2ff;
  --el-color-primary-light-8: #d9ecff;
  --el-color-primary-light-9: #ecf5ff;
  --el-color-primary-dark-2: #337ecc;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .el-container {
    flex-direction: column;
  }

  .el-aside {
    width: 100% !important;
    height: auto !important;
=======
  margin: 0;
  padding: 0;
  min-height: 100vh;
}

/* 全局樣式 */
.text-center {
  text-align: center;
}

.text-left {
  text-align: left;
}

.text-right {
  text-align: right;
}

.mb-10 {
  margin-bottom: 10px;
}

.mb-20 {
  margin-bottom: 20px;
}

.mt-10 {
  margin-top: 10px;
}

.mt-20 {
  margin-top: 20px;
}

/* Element Plus 全局樣式調整 */
.el-card {
  border-radius: 8px;
}

.el-button {
  border-radius: 6px;
}

.el-input {
  border-radius: 6px;
}

/* 響應式工具類 */
@media (max-width: 768px) {
  .hidden-xs {
    display: none !important;
  }
}

@media (min-width: 769px) {
  .hidden-sm {
    display: none !important;
  }
}

/* 滾動條樣式 */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* 動畫效果 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
}

.slide-enter-from {
  transform: translateX(-100%);
}

.slide-leave-to {
  transform: translateX(100%);
}

/* 可訪問性增強 */
/* 聚焦樣式 */
*:focus {
  outline: 2px solid var(--theme-primary, var(--el-color-primary));
  outline-offset: 2px;
}

*:focus:not(:focus-visible) {
  outline: none;
}

*:focus-visible {
  outline: 2px solid var(--theme-primary, var(--el-color-primary));
  outline-offset: 2px;
}

/* 高對比度模式支援 */
@media (prefers-contrast: high) {
  * {
    border-color: currentColor !important;
  }
}

/* 減少動畫偏好 */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* 觸摸友好的最小尺寸 */
.touch-target {
  min-height: 44px;
  min-width: 44px;
}

/* 螢幕閱讀器專用內容 */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* 跳過導航連結 */
.skip-link {
  position: absolute;
  top: -40px;
  left: 6px;
  background: var(--theme-primary, var(--el-color-primary));
  color: white;
  padding: 8px;
  text-decoration: none;
  z-index: 10001;
  border-radius: 4px;
}

.skip-link:focus {
  top: 6px;
}

/* 強制顯示焦點指示器（用於調試） */
.debug-focus *:focus {
  outline: 3px solid red !important;
  outline-offset: 2px !important;
}

/* 中文字體優化 */
.chinese-text {
  font-family: 'PingFang SC', 'Hiragino Sans GB', 'Heiti SC', 'Microsoft YaHei', '微軟雅黑', 'SimHei', sans-serif;
  line-height: 1.6;
  letter-spacing: 0.02em;
}

/* 響應式字體大小 */
@media (max-width: 768px) {
  html {
    font-size: 14px;
  }
}

@media (max-width: 480px) {
  html {
    font-size: 13px;
  }
}

/* 大字體偏好支援 */
@media (prefers-reduced-data: no-preference) {
  .large-text {
    font-size: 1.2em;
    line-height: 1.8;
>>>>>>> epic/poker-signal-display
  }
}
</style>