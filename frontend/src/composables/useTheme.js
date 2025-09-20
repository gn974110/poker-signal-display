import { ref, computed, onMounted, watch } from 'vue'

// 主題狀態管理
const isDark = ref(false)
const theme = computed(() => isDark.value ? 'dark' : 'light')

// 主題配置
const themeConfig = {
  light: {
    // 主色調
    '--theme-primary': '#409eff',
    '--theme-primary-light': '#79bbff',
    '--theme-primary-dark': '#337ecc',

    // 背景色
    '--theme-bg-primary': '#ffffff',
    '--theme-bg-secondary': '#f5f7fa',
    '--theme-bg-tertiary': '#ebeef5',

    // 文字色
    '--theme-text-primary': '#303133',
    '--theme-text-regular': '#606266',
    '--theme-text-secondary': '#909399',
    '--theme-text-placeholder': '#c0c4cc',

    // 邊框色
    '--theme-border-light': '#ebeef5',
    '--theme-border-base': '#dcdfe6',
    '--theme-border-dark': '#c0c4cc',

    // 陰影
    '--theme-shadow-light': '0 2px 4px rgba(0, 0, 0, 0.12), 0 0 6px rgba(0, 0, 0, 0.04)',
    '--theme-shadow-base': '0 2px 4px rgba(0, 0, 0, 0.12), 0 0 6px rgba(0, 0, 0, 0.12)',
    '--theme-shadow-dark': '0 4px 8px rgba(0, 0, 0, 0.12), 0 0 12px rgba(0, 0, 0, 0.12)',

    // 狀態色
    '--theme-success': '#67c23a',
    '--theme-warning': '#e6a23c',
    '--theme-danger': '#f56c6c',
    '--theme-info': '#909399'
  },
  dark: {
    // 主色調
    '--theme-primary': '#409eff',
    '--theme-primary-light': '#79bbff',
    '--theme-primary-dark': '#337ecc',

    // 背景色
    '--theme-bg-primary': '#141414',
    '--theme-bg-secondary': '#1f1f1f',
    '--theme-bg-tertiary': '#262626',

    // 文字色
    '--theme-text-primary': '#e5eaf3',
    '--theme-text-regular': '#cfd3dc',
    '--theme-text-secondary': '#a3a6ad',
    '--theme-text-placeholder': '#6c6e72',

    // 邊框色
    '--theme-border-light': '#2b2b2f',
    '--theme-border-base': '#414243',
    '--theme-border-dark': '#58585b',

    // 陰影
    '--theme-shadow-light': '0 2px 4px rgba(0, 0, 0, 0.3), 0 0 6px rgba(0, 0, 0, 0.2)',
    '--theme-shadow-base': '0 2px 4px rgba(0, 0, 0, 0.3), 0 0 6px rgba(0, 0, 0, 0.3)',
    '--theme-shadow-dark': '0 4px 8px rgba(0, 0, 0, 0.3), 0 0 12px rgba(0, 0, 0, 0.3)',

    // 狀態色
    '--theme-success': '#67c23a',
    '--theme-warning': '#e6a23c',
    '--theme-danger': '#f56c6c',
    '--theme-info': '#909399'
  }
}

// 應用主題
const applyTheme = (themeName) => {
  const root = document.documentElement
  const colors = themeConfig[themeName]

  Object.entries(colors).forEach(([property, value]) => {
    root.style.setProperty(property, value)
  })

  // 添加主題類名
  root.classList.remove('light', 'dark')
  root.classList.add(themeName)

  // Element Plus 主題切換
  if (themeName === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

// 主題切換
const toggleTheme = () => {
  isDark.value = !isDark.value
}

// 設置主題
const setTheme = (themeName) => {
  isDark.value = themeName === 'dark'
}

// 保存主題設置
const saveTheme = () => {
  try {
    localStorage.setItem('poker-signal-theme', theme.value)
  } catch (error) {
    console.warn('無法保存主題設置:', error)
  }
}

// 加載主題設置
const loadTheme = () => {
  try {
    const savedTheme = localStorage.getItem('poker-signal-theme')
    if (savedTheme && ['light', 'dark'].includes(savedTheme)) {
      setTheme(savedTheme)
      return true
    }
  } catch (error) {
    console.warn('無法讀取主題設置:', error)
  }
  return false
}

// 檢測系統主題偏好
const detectSystemTheme = () => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    setTheme(prefersDark ? 'dark' : 'light')

    // 監聽系統主題變化
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e) => {
      if (!localStorage.getItem('poker-signal-theme')) {
        setTheme(e.matches ? 'dark' : 'light')
      }
    }

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange)
    } else {
      // 支援舊版瀏覽器
      mediaQuery.addListener(handleChange)
    }
  }
}

// 初始化主題
const initTheme = () => {
  if (!loadTheme()) {
    detectSystemTheme()
  }
}

// useTheme composable
export function useTheme() {
  // 監聽主題變化並應用
  watch(theme, (newTheme) => {
    applyTheme(newTheme)
    saveTheme()
  }, { immediate: true })

  onMounted(() => {
    initTheme()
  })

  return {
    isDark: computed(() => isDark.value),
    theme: computed(() => theme.value),
    toggleTheme,
    setTheme,
    initTheme
  }
}

// 導出響應式數據供全局使用
export { isDark, theme }