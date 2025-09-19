<template>
  <el-container class="layout-container">
    <!-- 頂部導航欄 -->
    <el-header class="header">
      <el-row align="middle" justify="space-between">
        <el-col :span="8">
          <div class="header-left">
            <el-button
              type="text"
              @click="toggleSidebar"
              class="sidebar-toggle"
              v-if="isMobile"
            >
              <el-icon size="20"><Menu /></el-icon>
            </el-button>
            <h1 class="title">
              <router-link to="/" class="title-link">
                Poker Signal Display
              </router-link>
            </h1>
          </div>
        </el-col>
        <el-col :span="8" class="header-center">
          <el-input
            v-model="searchKeyword"
            placeholder="搜尋遊戲、玩家..."
            class="search-input"
            @keyup.enter="handleQuickSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </el-col>
        <el-col :span="8" class="header-actions">
          <el-space>
            <el-button type="text" @click="refreshData">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
            <el-dropdown @command="handleUserAction">
              <el-button type="text">
                <el-icon><User /></el-icon>
                用戶
                <el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">個人資料</el-dropdown-item>
                  <el-dropdown-item command="settings">系統設置</el-dropdown-item>
                  <el-dropdown-item divided command="logout">登出</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </el-space>
        </el-col>
      </el-row>
    </el-header>

    <el-container>
      <!-- 側邊欄導航 -->
      <el-aside
        :width="sidebarCollapsed ? '64px' : '200px'"
        class="sidebar"
        :class="{ 'sidebar-mobile': isMobile, 'sidebar-hidden': isMobile && !sidebarVisible }"
      >
        <el-menu
          :default-active="$route.path"
          :collapse="sidebarCollapsed"
          :unique-opened="true"
          router
          class="sidebar-menu"
        >
          <el-menu-item index="/">
            <el-icon><House /></el-icon>
            <template #title>控制台</template>
          </el-menu-item>
          <el-menu-item index="/search">
            <el-icon><Search /></el-icon>
            <template #title>遊戲搜尋</template>
          </el-menu-item>
          <el-menu-item index="/history">
            <el-icon><Clock /></el-icon>
            <template #title>遊戲歷史</template>
          </el-menu-item>
          <el-menu-item index="/stats">
            <el-icon><TrendCharts /></el-icon>
            <template #title>統計分析</template>
          </el-menu-item>
          <el-divider style="margin: 12px 0;" />
          <el-sub-menu index="tools">
            <template #title>
              <el-icon><Tools /></el-icon>
              <span>工具</span>
            </template>
            <el-menu-item index="/settings">系統設置</el-menu-item>
            <el-menu-item index="/logs">系統日誌</el-menu-item>
          </el-sub-menu>
        </el-menu>

        <!-- 側邊欄摺疊按鈕 -->
        <div class="sidebar-footer" v-if="!isMobile">
          <el-button
            type="text"
            @click="toggleSidebarCollapse"
            class="collapse-btn"
          >
            <el-icon>
              <component :is="sidebarCollapsed ? 'Expand' : 'Fold'" />
            </el-icon>
          </el-button>
        </div>
      </el-aside>

      <!-- 遮罩層 (移動端) -->
      <div
        v-if="isMobile && sidebarVisible"
        class="sidebar-overlay"
        @click="closeSidebar"
      ></div>

      <el-container>
        <!-- 麵包屑導航 -->
        <div class="breadcrumb-container" v-if="breadcrumbs.length > 1">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item
              v-for="(item, index) in breadcrumbs"
              :key="index"
              :to="index < breadcrumbs.length - 1 ? item.path : undefined"
            >
              {{ item.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <!-- 主內容區域 -->
        <el-main class="main-content">
          <slot />
        </el-main>
      </el-container>
    </el-container>

    <!-- 底部狀態欄 -->
    <el-footer class="footer">
      <el-row align="middle" justify="space-between">
        <el-col :span="12">
          <el-text size="small" type="info">
            © 2025 Poker Signal Display System
          </el-text>
        </el-col>
        <el-col :span="12" class="footer-right">
          <el-space size="large">
            <el-text size="small" type="info">
              連接狀態: <el-tag size="small" type="success">正常</el-tag>
            </el-text>
            <el-text size="small" type="info">
              版本: v1.0.0
            </el-text>
          </el-space>
        </el-col>
      </el-row>
    </el-footer>
  </el-container>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Refresh, Search, User, ArrowDown, Menu, House, Clock, TrendCharts,
  Tools, Expand, Fold
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const emit = defineEmits(['refresh'])

// 響應式狀態
const searchKeyword = ref('')
const sidebarCollapsed = ref(false)
const sidebarVisible = ref(false)
const screenWidth = ref(window.innerWidth)

// 計算屬性
const isMobile = computed(() => screenWidth.value < 768)

// 麵包屑導航
const breadcrumbs = computed(() => {
  return route.meta?.breadcrumb || [{ title: '首頁', path: '/' }]
})

// 方法
const refreshData = () => {
  emit('refresh')
}

const handleQuickSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push(`/search?q=${encodeURIComponent(searchKeyword.value)}`)
  }
}

const handleUserAction = (command) => {
  console.log('User action:', command)
  // TODO: Implement user actions
  switch (command) {
    case 'profile':
      // Navigate to profile
      break
    case 'settings':
      // Navigate to settings
      break
    case 'logout':
      // Handle logout
      break
  }
}

const toggleSidebar = () => {
  sidebarVisible.value = !sidebarVisible.value
}

const closeSidebar = () => {
  sidebarVisible.value = false
}

const toggleSidebarCollapse = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
  // 保存用戶偏好到 localStorage
  localStorage.setItem('sidebarCollapsed', sidebarCollapsed.value.toString())
}

// 窗口大小變化處理
const handleResize = () => {
  screenWidth.value = window.innerWidth

  // 移動端自動關閉側邊欄
  if (isMobile.value) {
    sidebarVisible.value = false
  }
}

// 路由變化時關閉移動端側邊欄
watch(() => route.path, () => {
  if (isMobile.value) {
    sidebarVisible.value = false
  }
})

// 生命週期
onMounted(() => {
  // 恢復側邊欄摺疊狀態
  const savedCollapsed = localStorage.getItem('sidebarCollapsed')
  if (savedCollapsed !== null) {
    sidebarCollapsed.value = savedCollapsed === 'true'
  }

  // 添加窗口大小變化監聽
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.layout-container {
  height: 100vh;
}

/* 頂部導航欄 */
.header {
  background-color: #409eff;
  color: white;
  padding: 0 20px;
  line-height: 60px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  z-index: 1000;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sidebar-toggle {
  color: white;
  padding: 8px;
}

.title {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
}

.title-link {
  color: white;
  text-decoration: none;
}

.title-link:hover {
  color: #ecf5ff;
}

.header-center {
  display: flex;
  justify-content: center;
}

.search-input {
  max-width: 300px;
}

.search-input :deep(.el-input__inner) {
  background-color: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.3);
  color: white;
}

.search-input :deep(.el-input__inner::placeholder) {
  color: rgba(255, 255, 255, 0.7);
}

.search-input :deep(.el-input__prefix) {
  color: rgba(255, 255, 255, 0.7);
}

.header-actions {
  text-align: right;
}

.header-actions .el-button {
  color: white;
  border-color: transparent;
}

.header-actions .el-button:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

/* 側邊欄 */
.sidebar {
  background-color: #fff;
  border-right: 1px solid #e4e7ed;
  transition: width 0.3s ease;
  overflow: hidden;
  position: relative;
}

.sidebar-mobile {
  position: fixed;
  top: 60px;
  left: 0;
  bottom: 0;
  z-index: 999;
  transform: translateX(0);
  transition: transform 0.3s ease;
}

.sidebar-hidden {
  transform: translateX(-100%);
}

.sidebar-menu {
  border-right: none;
  height: calc(100vh - 60px - 50px); /* 減去頭部和底部高度 */
}

.sidebar-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-top: 1px solid #e4e7ed;
  background-color: #fff;
}

.collapse-btn {
  width: 100%;
  height: 100%;
  border-radius: 0;
}

.sidebar-overlay {
  position: fixed;
  top: 60px;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 998;
}

/* 麵包屑導航 */
.breadcrumb-container {
  padding: 12px 20px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
}

.breadcrumb-container :deep(.el-breadcrumb__item:last-child .el-breadcrumb__inner) {
  color: #909399;
  cursor: default;
}

/* 主內容區域 */
.main-content {
  padding: 20px;
  background-color: #f5f7fa;
  overflow-y: auto;
  min-height: calc(100vh - 60px - 45px); /* 減去頭部和底部高度 */
}

/* 底部狀態欄 */
.footer {
  background-color: #f8f9fa;
  padding: 8px 20px;
  border-top: 1px solid #e9ecef;
  height: 45px;
  line-height: 29px;
}

.footer-right {
  text-align: right;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .header-center {
    display: none;
  }

  .main-content {
    padding: 15px;
  }

  .breadcrumb-container {
    padding: 8px 15px;
  }

  .footer {
    padding: 8px 15px;
  }

  .header {
    padding: 0 15px;
  }
}

@media (max-width: 480px) {
  .title {
    font-size: 16px;
  }

  .main-content {
    padding: 10px;
  }

  .breadcrumb-container {
    padding: 6px 10px;
  }

  .footer {
    padding: 6px 10px;
  }

  .header {
    padding: 0 10px;
  }

  .footer-right {
    display: none;
  }
}

/* Element Plus 主題覆蓋 */
:deep(.el-menu) {
  border-right: none;
}

:deep(.el-menu-item) {
  height: 48px;
  line-height: 48px;
}

:deep(.el-sub-menu .el-sub-menu__title) {
  height: 48px;
  line-height: 48px;
}

:deep(.el-menu--collapse) .el-sub-menu .el-sub-menu__title {
  padding: 0 20px;
}
</style>