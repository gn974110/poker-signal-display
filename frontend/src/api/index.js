import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores'

// 創建 axios 實例
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 請求攔截器
api.interceptors.request.use(
  config => {
    // 顯示加載狀態
    // 可以在這裡添加全局加載狀態

    // 添加認證 token
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }

    // 添加請求時間戳（防止緩存）
    if (config.method === 'get') {
      config.params = {
        ...config.params,
        _t: Date.now()
      }
    }

    console.log('發送請求:', config.url, config.method?.toUpperCase())
    return config
  },
  error => {
    console.error('請求配置錯誤:', error)
    return Promise.reject(error)
  }
)

// 響應攔截器
api.interceptors.response.use(
  response => {
    // 隱藏加載狀態

    const { code, message, data } = response.data

    // 根據業務狀態碼處理
    if (code === 200 || code === 0) {
      return response.data
    } else if (code === 401) {
      // 未授權，清除用戶信息並跳轉到登入頁
      ElMessage.error('登入已過期，請重新登入')
      const userStore = useUserStore()
      userStore.logout()
      window.location.href = '/login'
      return Promise.reject(new Error(message || '未授權'))
    } else if (code === 403) {
      ElMessage.error('沒有權限執行此操作')
      return Promise.reject(new Error(message || '權限不足'))
    } else {
      ElMessage.error(message || '請求失敗')
      return Promise.reject(new Error(message || '請求失敗'))
    }
  },
  error => {
    // 隱藏加載狀態

    console.error('API 請求錯誤:', error)

    // 網絡錯誤處理
    if (!error.response) {
      ElMessage.error('網絡連接失敗，請檢查網絡狀態')
      return Promise.reject(error)
    }

    const { status, data } = error.response

    switch (status) {
      case 400:
        ElMessage.error(data?.message || '請求參數錯誤')
        break
      case 401:
        ElMessage.error('身份驗證失敗')
        const userStore = useUserStore()
        userStore.logout()
        window.location.href = '/login'
        break
      case 403:
        ElMessage.error('沒有權限訪問')
        break
      case 404:
        ElMessage.error('請求的資源不存在')
        break
      case 422:
        ElMessage.error(data?.message || '數據驗證失敗')
        break
      case 429:
        ElMessage.error('請求過於頻繁，請稍後再試')
        break
      case 500:
        ElMessage.error('服務器內部錯誤')
        break
      case 502:
      case 503:
      case 504:
        ElMessage.error('服務器暫時不可用，請稍後再試')
        break
      default:
        ElMessage.error(data?.message || `請求失敗 (${status})`)
    }

    return Promise.reject(error)
  }
)

// API 方法封裝
export const apiClient = {
  // GET 請求
  get(url, params = {}) {
    return api.get(url, { params })
  },

  // POST 請求
  post(url, data = {}) {
    return api.post(url, data)
  },

  // PUT 請求
  put(url, data = {}) {
    return api.put(url, data)
  },

  // PATCH 請求
  patch(url, data = {}) {
    return api.patch(url, data)
  },

  // DELETE 請求
  delete(url, params = {}) {
    return api.delete(url, { params })
  },

  // 文件上傳
  upload(url, formData, onProgress) {
    return api.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      onUploadProgress: onProgress
    })
  },

  // 文件下載
  download(url, params = {}, filename = '') {
    return api.get(url, {
      params,
      responseType: 'blob'
    }).then(response => {
      const blob = new Blob([response.data])
      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = filename || 'download'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(downloadUrl)
    })
  }
}

// 具體 API 接口
export const userApi = {
  // 用戶登入
  login(credentials) {
    return apiClient.post('/auth/login', credentials)
  },

  // 用戶註冊
  register(userData) {
    return apiClient.post('/auth/register', userData)
  },

  // 獲取用戶信息
  getUserInfo() {
    return apiClient.get('/user/profile')
  },

  // 更新用戶信息
  updateProfile(userData) {
    return apiClient.put('/user/profile', userData)
  },

  // 修改密碼
  changePassword(passwordData) {
    return apiClient.post('/user/change-password', passwordData)
  },

  // 登出
  logout() {
    return apiClient.post('/auth/logout')
  }
}

export const pokerApi = {
  // 獲取遊戲列表
  getGames(params = {}) {
    return apiClient.get('/poker/games', params)
  },

  // 獲取遊戲詳情
  getGameDetail(gameId) {
    return apiClient.get(`/poker/games/${gameId}`)
  },

  // 創建新遊戲
  createGame(gameData) {
    return apiClient.post('/poker/games', gameData)
  },

  // 更新遊戲
  updateGame(gameId, gameData) {
    return apiClient.put(`/poker/games/${gameId}`, gameData)
  },

  // 刪除遊戲
  deleteGame(gameId) {
    return apiClient.delete(`/poker/games/${gameId}`)
  },

  // 獲取信號列表
  getSignals(params = {}) {
    return apiClient.get('/poker/signals', params)
  },

  // 創建信號
  createSignal(signalData) {
    return apiClient.post('/poker/signals', signalData)
  },

  // 獲取統計數據
  getStatistics(params = {}) {
    return apiClient.get('/poker/statistics', params)
  }
}

export const systemApi = {
  // 健康檢查
  health() {
    return apiClient.get('/health')
  },

  // 獲取系統信息
  getSystemInfo() {
    return apiClient.get('/system/info')
  },

  // 獲取系統設置
  getSettings() {
    return apiClient.get('/system/settings')
  },

  // 更新系統設置
  updateSettings(settings) {
    return apiClient.put('/system/settings', settings)
  }
}

export default api