<template>
  <div class="ui-demo container">
    <div class="ui-demo__header mb-4">
      <h2 class="chinese-text">UI 優化展示</h2>
      <p class="text-secondary">展示新的 UI 組件和功能</p>
    </div>

    <div class="row">
      <!-- 主題切換演示 -->
      <div class="col-12 col-md-6 mb-4">
        <el-card class="ui-demo__card">
          <template #header>
            <div class="d-flex justify-content-between align-items-center">
              <span>主題系統</span>
              <el-tag :type="isDark ? 'info' : 'warning'">
                {{ isDark ? '深色模式' : '淺色模式' }}
              </el-tag>
            </div>
          </template>

          <div class="d-flex flex-column gap-3">
            <el-button @click="toggleTheme" type="primary" class="touch-target">
              切換主題
            </el-button>
            <p class="text-sm">
              當前主題會自動保存到本地存儲，並支援系統主題偏好檢測。
            </p>
          </div>
        </el-card>
      </div>

      <!-- 通知系統演示 -->
      <div class="col-12 col-md-6 mb-4">
        <el-card class="ui-demo__card">
          <template #header>
            <span>通知系統</span>
          </template>

          <div class="d-flex flex-column gap-2">
            <el-button @click="showSuccessToast" type="success" size="small">
              成功通知
            </el-button>
            <el-button @click="showWarningToast" type="warning" size="small">
              警告通知
            </el-button>
            <el-button @click="showErrorToast" type="danger" size="small">
              錯誤通知
            </el-button>
            <el-button @click="showInfoToast" type="info" size="small">
              資訊通知
            </el-button>
          </div>
        </el-card>
      </div>

      <!-- 確認對話框演示 -->
      <div class="col-12 col-md-6 mb-4">
        <el-card class="ui-demo__card">
          <template #header>
            <span>確認對話框</span>
          </template>

          <div class="d-flex flex-column gap-2">
            <el-button @click="showConfirmDialog" type="primary" size="small">
              顯示確認對話框
            </el-button>
            <el-button @click="showDeleteConfirm" type="danger" size="small">
              刪除確認
            </el-button>
            <el-button @click="showPromptDialog" size="small">
              輸入對話框
            </el-button>
          </div>
        </el-card>
      </div>

      <!-- 載入狀態演示 -->
      <div class="col-12 col-md-6 mb-4">
        <el-card class="ui-demo__card">
          <template #header>
            <span>載入狀態</span>
          </template>

          <div class="d-flex flex-column gap-2">
            <el-button @click="showGlobalLoading" type="primary" size="small">
              全域載入
            </el-button>
            <el-button @click="showLocalLoading" size="small">
              局部載入
            </el-button>
            <el-button @click="simulateAsyncOperation" type="warning" size="small">
              模擬異步操作
            </el-button>
          </div>
        </el-card>
      </div>

      <!-- 響應式設計演示 -->
      <div class="col-12 mb-4">
        <el-card class="ui-demo__card">
          <template #header>
            <span>響應式設計</span>
          </template>

          <div class="ui-demo__responsive">
            <div class="row">
              <div class="col-12 col-sm-6 col-md-4 col-lg-3 mb-2">
                <div class="ui-demo__box">XS: 12, SM: 6, MD: 4, LG: 3</div>
              </div>
              <div class="col-12 col-sm-6 col-md-4 col-lg-3 mb-2">
                <div class="ui-demo__box">XS: 12, SM: 6, MD: 4, LG: 3</div>
              </div>
              <div class="col-12 col-sm-6 col-md-4 col-lg-3 mb-2">
                <div class="ui-demo__box">XS: 12, SM: 6, MD: 4, LG: 3</div>
              </div>
              <div class="col-12 col-sm-6 col-md-4 col-lg-3 mb-2">
                <div class="ui-demo__box">XS: 12, SM: 6, MD: 4, LG: 3</div>
              </div>
            </div>

            <div class="mt-3">
              <p class="text-sm">
                當前斷點：<el-tag>{{ currentBreakpoint.toUpperCase() }}</el-tag>
                視窗寬度：<el-tag type="info">{{ windowWidth }}px</el-tag>
              </p>
              <p class="text-sm">
                設備類型：
                <el-tag v-if="isMobile" type="warning">手機</el-tag>
                <el-tag v-else-if="isTablet" type="info">平板</el-tag>
                <el-tag v-else type="success">桌面</el-tag>
              </p>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 可訪問性演示 -->
      <div class="col-12 mb-4">
        <el-card class="ui-demo__card">
          <template #header>
            <span>可訪問性功能</span>
          </template>

          <div class="ui-demo__accessibility">
            <div class="row">
              <div class="col-12 col-md-6 mb-3">
                <h4>鍵盤導航</h4>
                <p class="text-sm">使用 Tab 鍵導航，Enter 或空格鍵激活。</p>
                <div class="d-flex gap-2">
                  <el-button
                    v-for="i in 3"
                    :key="i"
                    size="small"
                    :aria-label="`按鈕 ${i}`"
                    @click="$toast.info(`點擊了按鈕 ${i}`)"
                  >
                    按鈕 {{ i }}
                  </el-button>
                </div>
              </div>

              <div class="col-12 col-md-6 mb-3">
                <h4>觸摸友好</h4>
                <p class="text-sm">所有按鈕都符合 44px 最小觸摸目標。</p>
                <div class="d-flex gap-2">
                  <el-button
                    v-for="i in 2"
                    :key="i"
                    class="touch-target"
                    size="large"
                    @click="$toast.success(`觸摸按鈕 ${i}`)"
                  >
                    觸摸 {{ i }}
                  </el-button>
                </div>
              </div>
            </div>

            <div class="mt-3">
              <h4>偏好設置檢測</h4>
              <div class="d-flex gap-3 flex-wrap">
                <el-tag :type="prefersReducedMotion ? 'warning' : 'success'">
                  減少動畫：{{ prefersReducedMotion ? '是' : '否' }}
                </el-tag>
                <el-tag :type="prefersHighContrast ? 'warning' : 'info'">
                  高對比度：{{ prefersHighContrast ? '是' : '否' }}
                </el-tag>
              </div>
            </div>
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useTheme } from '@/composables/useTheme'
import { useUI } from '@/composables/useUI'
import { useBreakpoints, useAccessibility } from '@/composables/useKeyboard'

// 主題管理
const { isDark, toggleTheme } = useTheme()

// UI 管理
const ui = useUI()
const { $toast, $loading, $confirm } = ui

// 響應式設計
const { currentBreakpoint, windowWidth, isMobile, isTablet, isDesktop } = useBreakpoints()

// 可訪問性
const { prefersReducedMotion, prefersHighContrast } = useAccessibility()

// 通知演示
const showSuccessToast = () => {
  $toast.success('這是一個成功通知！', {
    title: '操作成功',
    duration: 3000
  })
}

const showWarningToast = () => {
  $toast.warning('這是一個警告通知！', {
    title: '注意',
    duration: 4000
  })
}

const showErrorToast = () => {
  $toast.error('這是一個錯誤通知！', {
    title: '錯誤',
    duration: 5000
  })
}

const showInfoToast = () => {
  $toast.info('這是一個資訊通知！', {
    title: '提示',
    duration: 3000,
    action: {
      text: '查看詳情',
      handler: () => {
        $toast.success('查看了詳情')
      }
    }
  })
}

// 確認對話框演示
const showConfirmDialog = async () => {
  try {
    await $confirm.confirm({
      title: '確認操作',
      message: '您確定要執行此操作嗎？這個操作不可撤銷。',
      type: 'warning'
    })
    $toast.success('用戶確認了操作')
  } catch {
    $toast.info('用戶取消了操作')
  }
}

const showDeleteConfirm = async () => {
  try {
    await $confirm.confirm({
      title: '刪除確認',
      message: '您確定要刪除這個項目嗎？刪除後無法恢復。',
      type: 'error',
      confirmButtonText: '確定刪除',
      cancelButtonText: '取消'
    })
    $toast.success('項目已刪除')
  } catch {
    $toast.info('取消刪除')
  }
}

const showPromptDialog = async () => {
  try {
    const result = await $confirm.prompt('請輸入您的姓名', '用戶資訊')
    $toast.success(`您好，${result}！`)
  } catch {
    $toast.info('取消輸入')
  }
}

// 載入狀態演示
const showGlobalLoading = () => {
  const hide = $loading.showGlobalLoading('全域載入中...')
  setTimeout(hide, 2000)
}

const showLocalLoading = () => {
  const hide = $loading.showLoading(document.querySelector('.ui-demo__card'), {
    text: '局部載入中...'
  })
  setTimeout(hide, 1500)
}

const simulateAsyncOperation = async () => {
  try {
    await ui.handleAsync(
      () => new Promise(resolve => setTimeout(resolve, 2000)),
      {
        loadingText: '處理中，請稍候...',
        successMessage: '異步操作完成！',
        errorMessage: '操作失敗'
      }
    )
  } catch (error) {
    console.error('操作失敗:', error)
  }
}
</script>

<style scoped>
.ui-demo {
  padding: var(--spacing-lg) 0;
}

.ui-demo__header {
  text-align: center;
  margin-bottom: var(--spacing-xl);
}

.ui-demo__card {
  height: 100%;
}

.ui-demo__box {
  background: var(--theme-bg-secondary, var(--el-bg-color-page));
  border: 2px solid var(--theme-border-base, var(--el-border-color));
  border-radius: 8px;
  padding: var(--spacing-md);
  text-align: center;
  font-size: 14px;
  color: var(--theme-text-regular, var(--el-text-color-regular));
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ui-demo__responsive {
  margin-top: var(--spacing-md);
}

.ui-demo__accessibility h4 {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: var(--spacing-sm);
  color: var(--theme-text-primary, var(--el-text-color-primary));
}

.gap-2 {
  gap: var(--spacing-sm);
}

.gap-3 {
  gap: var(--spacing-md);
}

.text-sm {
  font-size: 14px;
  color: var(--theme-text-regular, var(--el-text-color-regular));
  line-height: 1.5;
}

.text-secondary {
  color: var(--theme-text-secondary, var(--el-text-color-secondary));
}

/* 響應式調整 */
@media (max-width: 768px) {
  .ui-demo {
    padding: var(--spacing-md) 0;
  }

  .ui-demo__box {
    min-height: 50px;
    font-size: 13px;
  }

  .gap-2 {
    gap: var(--spacing-xs);
  }

  .d-flex.flex-column .el-button {
    width: 100%;
    margin-bottom: var(--spacing-xs);
  }
}

/* 可訪問性增強 */
.ui-demo__card :deep(.el-card__header) {
  font-weight: 600;
}

.ui-demo__box:focus {
  outline: 2px solid var(--theme-primary, var(--el-color-primary));
  outline-offset: 2px;
}

/* 觸摸設備優化 */
@media (hover: none) and (pointer: coarse) {
  .ui-demo__box {
    min-height: 70px;
  }
}
</style>