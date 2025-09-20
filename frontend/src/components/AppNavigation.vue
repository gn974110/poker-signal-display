<template>
  <el-menu
    :default-active="activeIndex"
    class="app-navigation"
    mode="horizontal"
    :ellipsis="false"
    @select="handleSelect"
  >
    <div class="app-navigation__brand">
      <el-icon :size="24"><DataBoard /></el-icon>
      <span class="app-navigation__title">撲克信號顯示系統</span>
    </div>

    <div class="app-navigation__menu">
      <el-menu-item index="/">
        <el-icon><House /></el-icon>
        <span>首頁</span>
      </el-menu-item>

      <el-menu-item index="/search">
        <el-icon><Search /></el-icon>
        <span>搜尋</span>
      </el-menu-item>

      <el-menu-item index="/statistics">
        <el-icon><DataAnalysis /></el-icon>
        <span>統計</span>
      </el-menu-item>
    </div>

    <div class="app-navigation__actions">
      <el-tooltip content="切換主題" placement="bottom">
        <el-button
          type="text"
          :icon="isDark ? Sunny : Moon"
          @click="toggleTheme"
        />
      </el-tooltip>

      <el-tooltip content="設置" placement="bottom">
        <el-button
          type="text"
          :icon="Setting"
          @click="openSettings"
        />
      </el-tooltip>
    </div>
  </el-menu>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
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

// 路由相關
const router = useRouter()
const route = useRoute()

// 響應式數據
const isDark = ref(false)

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

// 切換主題
const toggleTheme = () => {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)

  // 保存主題設置到本地存儲
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
}

// 打開設置
const openSettings = () => {
  // 這裡可以打開設置對話框或跳轉到設置頁面
  console.log('Open settings')
}

// 組件掛載時初始化主題
onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme) {
    isDark.value = savedTheme === 'dark'
    document.documentElement.classList.toggle('dark', isDark.value)
  } else {
    // 檢測系統主題偏好
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    isDark.value = prefersDark
    document.documentElement.classList.toggle('dark', isDark.value)
  }
})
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