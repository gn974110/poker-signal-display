<template>
  <el-container class="layout-container">
    <!-- 側邊欄 -->
    <el-aside :width="sidebarWidth" class="sidebar">
      <div class="logo">
        <h2 v-if="!appStore.sidebarCollapsed">撲克信號系統</h2>
        <h2 v-else>撲克</h2>
      </div>

      <!-- 導航菜單 -->
      <el-menu
        :default-active="activeMenu"
        class="sidebar-menu"
        background-color="#545c64"
        text-color="#fff"
        active-text-color="#ffd04b"
        :collapse="appStore.sidebarCollapsed"
        router
      >
        <el-menu-item
          v-for="route in menuRoutes"
          :key="route.path"
          :index="route.path"
        >
          <el-icon><component :is="route.meta.icon" /></el-icon>
          <template #title>{{ route.meta.title }}</template>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <!-- 主內容區域 -->
    <el-container class="main-container">
      <!-- 頂部導航欄 -->
      <el-header class="header">
        <div class="header-left">
          <!-- 側邊欄折疊按鈕 -->
          <el-button
            type="text"
            @click="appStore.toggleSidebar"
            class="collapse-btn"
          >
            <el-icon size="20">
              <component :is="appStore.sidebarCollapsed ? 'Expand' : 'Fold'" />
            </el-icon>
          </el-button>

          <!-- 麵包屑導航 -->
          <el-breadcrumb separator="/" class="breadcrumb">
            <el-breadcrumb-item
              v-for="item in appStore.breadcrumbs"
              :key="item.path"
              :to="item.path"
            >
              {{ item.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <div class="header-right">
          <!-- 主題切換 -->
          <el-button
            type="text"
            @click="appStore.toggleDarkMode"
            class="theme-btn"
          >
            <el-icon size="18">
              <component :is="appStore.darkMode ? 'Sunny' : 'Moon'" />
            </el-icon>
          </el-button>

          <!-- 用戶信息 -->
          <el-dropdown trigger="click" class="user-dropdown">
            <div class="user-info">
              <el-avatar :size="32" class="user-avatar">
                <el-icon><User /></el-icon>
              </el-avatar>
              <span class="user-name">{{ userStore.userName }}</span>
              <el-icon class="dropdown-icon"><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleProfile">個人資料</el-dropdown-item>
                <el-dropdown-item @click="handleSettings">系統設置</el-dropdown-item>
                <el-dropdown-item divided @click="handleLogout">登出</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <!-- 主要內容 -->
      <el-main class="main-content">
        <div class="content-wrapper">
          <RouterView />
        </div>
      </el-main>

      <!-- 底部 -->
      <el-footer class="footer">
        <div class="footer-content">
          <span>&copy; 2024 德州撲克信號查詢系統. All rights reserved.</span>
          <span>版本 v1.0.0</span>
        </div>
      </el-footer>
    </el-container>

    <!-- 全局加載遮罩 -->
    <el-loading
      v-model:visible="appStore.loading"
      text="載入中..."
      background="rgba(0, 0, 0, 0.7)"
    />
  </el-container>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore, useUserStore } from '@/stores'
import { ElMessage } from 'element-plus'

// 引入所需圖標
import {
  Fold,
  Expand,
  Sunny,
  Moon,
  User,
  ArrowDown
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const userStore = useUserStore()

// 計算屬性
const sidebarWidth = computed(() => {
  return appStore.sidebarCollapsed ? '64px' : '200px'
})

const activeMenu = computed(() => {
  return route.path
})

// 過濾出需要顯示在菜單中的路由
const menuRoutes = computed(() => {
  return router.getRoutes()
    .filter(route => route.meta && route.meta.title && !route.meta.hideInMenu)
    .filter(route => route.path !== '/')
})

// 方法
const handleProfile = () => {
  router.push('/profile')
}

const handleSettings = () => {
  router.push('/settings')
}

const handleLogout = () => {
  ElMessage.success('已成功登出')
  userStore.logout()
  router.push('/login')
}

// 更新麵包屑
const updateBreadcrumbs = () => {
  const matched = route.matched.filter(item => item.meta && item.meta.title)
  const breadcrumbs = matched.map(item => ({
    title: item.meta.title,
    path: item.path
  }))
  appStore.setBreadcrumbs(breadcrumbs)
}

// 監聽路由變化
watch(route, updateBreadcrumbs, { immediate: true })

// 組件掛載時
onMounted(() => {
  updateBreadcrumbs()
})
</script>

<style scoped>
.layout-container {
  height: 100vh;
}

.sidebar {
  background-color: #545c64;
  transition: width 0.3s;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #409eff;
  color: white;
  font-weight: bold;
}

.sidebar-menu {
  border: none;
  height: calc(100vh - 60px);
  overflow-y: auto;
}

.main-container {
  flex: 1;
}

.header {
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 1px 4px rgba(0,21,41,.08);
}

.header-left {
  display: flex;
  align-items: center;
}

.collapse-btn {
  margin-right: 20px;
  font-size: 18px;
}

.breadcrumb {
  font-size: 14px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 15px;
}

.theme-btn {
  font-size: 16px;
}

.user-dropdown {
  cursor: pointer;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.user-info:hover {
  background-color: #f5f7fa;
}

.user-name {
  font-size: 14px;
  color: #606266;
}

.dropdown-icon {
  font-size: 12px;
  color: #909399;
}

.main-content {
  background-color: #f0f2f5;
  padding: 20px;
  overflow-y: auto;
}

.content-wrapper {
  background-color: #fff;
  border-radius: 4px;
  padding: 20px;
  min-height: calc(100vh - 180px);
  box-shadow: 0 2px 4px rgba(0,0,0,.12), 0 0 6px rgba(0,0,0,.04);
}

.footer {
  background-color: #fff;
  border-top: 1px solid #e4e7ed;
  padding: 0 20px;
  height: 60px !important;
}

.footer-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  font-size: 12px;
  color: #909399;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .header {
    padding: 0 10px;
  }

  .main-content {
    padding: 10px;
  }

  .content-wrapper {
    padding: 15px;
  }

  .breadcrumb {
    display: none;
  }

  .user-name {
    display: none;
  }
}

/* 暗色主題 */
.dark .header {
  background-color: #1d1e1f;
  border-bottom-color: #414243;
}

.dark .main-content {
  background-color: #0a0a0a;
}

.dark .content-wrapper {
  background-color: #1d1e1f;
  color: #e5eaf3;
}

.dark .footer {
  background-color: #1d1e1f;
  border-top-color: #414243;
}

.dark .user-info:hover {
  background-color: #414243;
}
</style>