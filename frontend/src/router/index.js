import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '@/views/Dashboard.vue'

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: Dashboard,
    meta: {
      title: '控制台',
      breadcrumb: [{ title: '首頁', path: '/' }],
      requiresAuth: false
    }
  },
  {
    path: '/search',
    name: 'GameSearch',
    component: () => import('@/views/GameSearch.vue'),
    meta: {
      title: '遊戲搜尋',
      breadcrumb: [
        { title: '首頁', path: '/' },
        { title: '遊戲搜尋', path: '/search' }
      ],
      requiresAuth: false
    }
  },
  {
    path: '/history',
    name: 'GameHistory',
    component: () => import('@/views/GameHistory.vue'),
    meta: {
      title: '遊戲歷史',
      breadcrumb: [
        { title: '首頁', path: '/' },
        { title: '遊戲歷史', path: '/history' }
      ],
      requiresAuth: false
    }
  },
  {
    path: '/stats',
    name: 'GameStats',
    component: () => import('@/views/GameStats.vue'),
    meta: {
      title: '統計分析',
      breadcrumb: [
        { title: '首頁', path: '/' },
        { title: '統計分析', path: '/stats' }
      ],
      requiresAuth: false
    }
  },
  {
    path: '/game/:id',
    name: 'GameDetail',
    component: () => import('@/views/GameDetail.vue'),
    meta: {
      title: '遊戲詳情',
      breadcrumb: [
        { title: '首頁', path: '/' },
        { title: '遊戲詳情', path: '/game' }
      ],
      requiresAuth: false
    }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// Global navigation guard for route meta handling
router.beforeEach((to, from, next) => {
  // Set page title
  if (to.meta?.title) {
    document.title = `${to.meta.title} - Poker Signal Display`
  } else {
    document.title = 'Poker Signal Display'
  }

  // Add any authentication logic here in the future
  if (to.meta?.requiresAuth) {
    // TODO: Add authentication check
    // For now, just proceed
    next()
  } else {
    next()
  }
})

// Global after guard for analytics or other tracking
router.afterEach((to, from) => {
  // TODO: Add analytics tracking here if needed
  console.log(`Navigated from ${from.path} to ${to.path}`)
})

export default router