import { createRouter, createWebHistory } from 'vue-router'
<<<<<<< HEAD

// 導入視圖組件
import Home from '@/views/Home.vue'
import Layout from '@/components/Layout.vue'

// 定義路由規則
const routes = [
  {
    path: '/',
    component: Layout,
    redirect: '/home',
    children: [
      {
        path: '/home',
        name: 'Home',
        component: Home,
        meta: {
          title: '首頁',
          icon: 'House',
          requiresAuth: false
        }
      },
      {
        path: '/poker',
        name: 'Poker',
        component: () => import('@/views/Poker.vue'),
        meta: {
          title: '撲克遊戲',
          icon: 'Trophy',
          requiresAuth: false
        }
      },
      {
        path: '/signals',
        name: 'Signals',
        component: () => import('@/views/Signals.vue'),
        meta: {
          title: '信號查詢',
          icon: 'Search',
          requiresAuth: false
        }
      },
      {
        path: '/statistics',
        name: 'Statistics',
        component: () => import('@/views/Statistics.vue'),
        meta: {
          title: '統計分析',
          icon: 'TrendCharts',
          requiresAuth: false
        }
      },
      {
        path: '/settings',
        name: 'Settings',
        component: () => import('@/views/Settings.vue'),
        meta: {
          title: '系統設置',
          icon: 'Setting',
          requiresAuth: false
        }
      }
    ]
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: {
      title: '登入',
      hideInMenu: true,
=======
import GameDetails from '@/components/GameDetails.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: GameDetails,
    props: true
  },
  {
    path: '/game/:roundId?',
    name: 'GameDetails',
    component: GameDetails,
    props: route => ({
      initialRoundId: route.params.roundId || '',
      showBackButton: true
    })
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('@/components/GameSearch.vue')
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: () => import('@/views/StatisticsDashboard.vue'),
    meta: {
      title: '統計儀表板',
>>>>>>> epic/poker-signal-display
      requiresAuth: false
    }
  },
  {
<<<<<<< HEAD
    path: '/404',
    name: 'NotFound',
    component: () => import('@/views/404.vue'),
    meta: {
      title: '頁面不存在',
      hideInMenu: true,
      requiresAuth: false
    }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/404'
  }
]

// 創建路由實例
const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // 滾動行為配置
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// 全局路由守衛 - 前置守衛
router.beforeEach((to, from, next) => {
  // 設置頁面標題
  if (to.meta.title) {
    document.title = `${to.meta.title} - 德州撲克信號查詢系統`
  }

  // 這裡可以添加登入驗證邏輯
  // if (to.meta.requiresAuth && !isAuthenticated()) {
  //   next('/login')
  //   return
  // }

  next()
})

// 全局路由守衛 - 後置守衛
router.afterEach((to) => {
  // 路由切換完成後的處理
  console.log(`導航至: ${to.path}`)
})

=======
    path: '/ui-demo',
    name: 'UIDemo',
    component: () => import('@/components/UIDemoComponent.vue'),
    meta: {
      title: 'UI 優化展示',
      requiresAuth: false
    }
  }
]

const router = createRouter({
  history: createWebHistory('/'),
  routes
})

// 路由守衛
router.beforeEach((to, from, next) => {
  // 可以在這裡添加認證、權限檢查等邏輯
  next()
})

>>>>>>> epic/poker-signal-display
export default router