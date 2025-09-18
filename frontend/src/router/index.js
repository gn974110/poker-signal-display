import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/views/Home.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/signals',
    name: 'Signals',
    component: () => import('@/views/Signals.vue')
  },
  {
    path: '/analysis',
    name: 'Analysis',
    component: () => import('@/views/Analysis.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router