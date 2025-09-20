import { createRouter, createWebHistory } from 'vue-router'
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
      requiresAuth: false
    }
  },
  {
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

export default router