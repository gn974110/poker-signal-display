<template>
  <div class="login-container">
    <div class="login-card">
      <div class="login-header">
        <h1>德州撲克信號查詢系統</h1>
        <p>請登入您的帳號</p>
      </div>

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            size="large"
            placeholder="請輸入用戶名"
            prefix-icon="User"
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            size="large"
            placeholder="請輸入密碼"
            prefix-icon="Lock"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-form-item>
          <div class="login-options">
            <el-checkbox v-model="loginForm.remember">記住我</el-checkbox>
            <el-link type="primary">忘記密碼？</el-link>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loginLoading"
            @click="handleLogin"
            class="login-button"
          >
            登入
          </el-button>
        </el-form-item>

        <el-form-item>
          <div class="register-link">
            還沒有帳號？
            <el-link type="primary" @click="handleRegister">立即註冊</el-link>
          </div>
        </el-form-item>
      </el-form>
    </div>

    <div class="login-footer">
      <p>&copy; 2024 德州撲克信號查詢系統. All rights reserved.</p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores'
import { userApi } from '@/api'

const router = useRouter()
const userStore = useUserStore()

// 響應式數據
const loginFormRef = ref()
const loginLoading = ref(false)

const loginForm = reactive({
  username: '',
  password: '',
  remember: false
})

const loginRules = {
  username: [
    { required: true, message: '請輸入用戶名', trigger: 'blur' },
    { min: 3, max: 20, message: '用戶名長度應為 3-20 個字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '請輸入密碼', trigger: 'blur' },
    { min: 6, max: 50, message: '密碼長度應為 6-50 個字符', trigger: 'blur' }
  ]
}

// 方法
const handleLogin = async () => {
  if (!loginFormRef.value) return

  try {
    const valid = await loginFormRef.value.validate()
    if (!valid) return

    loginLoading.value = true

    // 模擬登入 API 調用
    // const response = await userApi.login(loginForm)

    // 模擬成功登入
    setTimeout(() => {
      // 模擬用戶數據
      const userData = {
        id: 1,
        name: loginForm.username,
        email: `${loginForm.username}@example.com`,
        role: 'user'
      }

      const token = 'mock-jwt-token-' + Date.now()

      // 設置用戶信息
      userStore.setUser(userData)
      userStore.setToken(token)

      ElMessage.success('登入成功！')

      // 跳轉到首頁
      router.push('/')

      loginLoading.value = false
    }, 1000)

  } catch (error) {
    console.error('登入失敗:', error)
    ElMessage.error('登入失敗，請檢查用戶名和密碼')
    loginLoading.value = false
  }
}

const handleRegister = () => {
  ElMessage.info('註冊功能開發中...')
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-card {
  width: 100%;
  max-width: 400px;
  background-color: white;
  border-radius: 8px;
  padding: 40px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
}

.login-header h1 {
  color: #303133;
  font-size: 24px;
  margin-bottom: 8px;
}

.login-header p {
  color: #606266;
  font-size: 14px;
  margin: 0;
}

.login-form {
  width: 100%;
}

.login-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.login-button {
  width: 100%;
}

.register-link {
  text-align: center;
  font-size: 14px;
  color: #606266;
}

.login-footer {
  margin-top: 40px;
  text-align: center;
}

.login-footer p {
  color: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  margin: 0;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .login-container {
    padding: 10px;
  }

  .login-card {
    padding: 30px 20px;
  }

  .login-header h1 {
    font-size: 20px;
  }
}

/* 動畫效果 */
.login-card {
  animation: fadeInUp 0.6s ease-out;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>