<template>
  <nav role="navigation" aria-label="主要導航">
    <el-menu
      :default-active="activeIndex"
      class="app-navigation"
      mode="horizontal"
      :ellipsis="false"
      @select="handleSelect"
      role="menubar"
    >
      <div class="app-navigation__brand">
        <el-icon :size="24" aria-hidden="true"><DataBoard /></el-icon>
        <span class="app-navigation__title">撲克信號顯示系統</span>
      </div>

      <div class="app-navigation__menu" role="none">
        <el-menu-item
          index="/"
          role="menuitem"
          :aria-current="route.path === '/' ? 'page' : false"
          tabindex="0"
        >
          <el-icon aria-hidden="true"><House /></el-icon>
          <span>首頁</span>
        </el-menu-item>

        <el-menu-item
          index="/search"
          role="menuitem"
          :aria-current="route.path === '/search' ? 'page' : false"
          tabindex="0"
        >
          <el-icon aria-hidden="true"><Search /></el-icon>
          <span>搜尋</span>
        </el-menu-item>

        <el-menu-item
          index="/statistics"
          role="menuitem"
          :aria-current="route.path === '/statistics' ? 'page' : false"
          tabindex="0"
        >
          <el-icon aria-hidden="true"><DataAnalysis /></el-icon>
          <span>統計</span>
        </el-menu-item>

        <el-menu-item
          index="/ui-demo"
          role="menuitem"
          :aria-current="route.path === '/ui-demo' ? 'page' : false"
          tabindex="0"
        >
          <el-icon aria-hidden="true"><DataBoard /></el-icon>
          <span>UI 展示</span>
        </el-menu-item>
      </div>

      <div class="app-navigation__actions" role="toolbar" aria-label="工具列">
        <el-tooltip content="切換主題" placement="bottom">
          <el-button
            type="text"
            :icon="isDark ? Sunny : Moon"
            @click="toggleTheme"
            :aria-label="isDark ? '切換至淺色主題' : '切換至深色主題'"
            class="touch-target"
          >
            <span class="sr-only">{{ isDark ? '切換至淺色主題' : '切換至深色主題' }}</span>
          </el-button>
        </el-tooltip>

        <el-tooltip content="設置" placement="bottom">
          <el-button
            type="text"
            :icon="Setting"
            @click="openSettings"
            aria-label="開啟設置"
            class="touch-target"
          >
            <span class="sr-only">開啟設置</span>
          </el-button>
        </el-tooltip>
      </div>
    </el-menu>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  DataBoard,
  House,
  Search,
  DataAnalysis,
  Setting,
  Moon,
  Sunny
} from '@element-plus/icons-vue'
import { useTheme } from '@/composables/useTheme'

// 路由相關
const router = useRouter()
const route = useRoute()

// 計算當前激活的菜單項
const activeIndex = computed(() => {
  return route.path
})

// 處理菜單選擇
const handleSelect = (key) => {
  if (key !== route.path) {
    router.push(key)
  }
}

// 使用主題系統
const { isDark, toggleTheme: themeToggle } = useTheme()

// 切換主題
const toggleTheme = () => {
  themeToggle()
}

// 打開設置
const openSettings = () => {
  // 這裡可以打開設置對話框或跳轉到設置頁面
  console.log('Open settings')
}
</script>

<style scoped>
.app-navigation {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color);
  padding: 0 24px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.06);
}

.app-navigation__brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--el-color-primary);
  flex-shrink: 0;
}

.app-navigation__title {
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.app-navigation__menu {
  display: flex;
  flex: 1;
  justify-content: center;
}

.app-navigation__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

/* 覆蓋 Element Plus 默認樣式 */
:deep(.el-menu--horizontal) {
  border-bottom: none;
  background: transparent;
}

:deep(.el-menu-item) {
  border-bottom: none;
  margin: 0 8px;
  border-radius: 6px;
  transition: all 0.3s ease;
}

:deep(.el-menu-item:hover) {
  background-color: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}

:deep(.el-menu-item.is-active) {
  background-color: var(--el-color-primary-light-8);
  color: var(--el-color-primary);
  border-bottom: none;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .app-navigation {
    padding: 0 16px;
  }

  .app-navigation__title {
    display: none;
  }

  .app-navigation__menu {
    gap: 0;
  }

  :deep(.el-menu-item) {
    margin: 0 4px;
    padding: 0 12px;
    font-size: 14px;
  }

  :deep(.el-menu-item span) {
    display: none;
  }
}

@media (max-width: 480px) {
  .app-navigation {
    padding: 0 12px;
  }

  :deep(.el-menu-item) {
    margin: 0 2px;
    padding: 0 8px;
  }
}

/* 深色模式適配 */
.dark .app-navigation {
  background: var(--el-bg-color);
  border-color: var(--el-border-color);
}

.dark .app-navigation__title {
  color: var(--el-text-color-primary);
}
</style>