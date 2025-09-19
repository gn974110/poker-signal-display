<template>
  <div class="settings-container">
    <!-- 頁面標題 -->
    <div class="page-header">
      <h1>系統設置</h1>
      <p>管理您的系統偏好設置和配置</p>
    </div>

    <el-row :gutter="20">
      <!-- 設置菜單 -->
      <el-col :xs="24" :md="6">
        <el-card class="settings-menu">
          <el-menu
            :default-active="activeSection"
            @select="handleSectionChange"
            class="settings-nav"
          >
            <el-menu-item index="general">
              <el-icon><Setting /></el-icon>
              <span>一般設置</span>
            </el-menu-item>
            <el-menu-item index="appearance">
              <el-icon><Monitor /></el-icon>
              <span>外觀設置</span>
            </el-menu-item>
            <el-menu-item index="notifications">
              <el-icon><Bell /></el-icon>
              <span>通知設置</span>
            </el-menu-item>
            <el-menu-item index="security">
              <el-icon><Lock /></el-icon>
              <span>安全設置</span>
            </el-menu-item>
            <el-menu-item index="data">
              <el-icon><FolderOpened /></el-icon>
              <span>數據管理</span>
            </el-menu-item>
          </el-menu>
        </el-card>
      </el-col>

      <!-- 設置內容 -->
      <el-col :xs="24" :md="18">
        <el-card class="settings-content">
          <!-- 一般設置 -->
          <div v-if="activeSection === 'general'" class="settings-section">
            <h3>一般設置</h3>
            <el-form :model="settings.general" label-width="120px">
              <el-form-item label="語言">
                <el-select v-model="settings.general.language">
                  <el-option label="繁體中文" value="zh-TW" />
                  <el-option label="簡體中文" value="zh-CN" />
                  <el-option label="English" value="en" />
                </el-select>
              </el-form-item>
              <el-form-item label="時區">
                <el-select v-model="settings.general.timezone">
                  <el-option label="台北時間 (UTC+8)" value="Asia/Taipei" />
                  <el-option label="北京時間 (UTC+8)" value="Asia/Shanghai" />
                  <el-option label="東京時間 (UTC+9)" value="Asia/Tokyo" />
                </el-select>
              </el-form-item>
              <el-form-item label="自動保存">
                <el-switch v-model="settings.general.autoSave" />
                <span class="setting-description">自動保存遊戲數據</span>
              </el-form-item>
              <el-form-item label="啟動時恢復">
                <el-switch v-model="settings.general.restoreOnStartup" />
                <span class="setting-description">啟動時恢復上次的頁面狀態</span>
              </el-form-item>
            </el-form>
          </div>

          <!-- 外觀設置 -->
          <div v-if="activeSection === 'appearance'" class="settings-section">
            <h3>外觀設置</h3>
            <el-form :model="settings.appearance" label-width="120px">
              <el-form-item label="主題模式">
                <el-radio-group v-model="settings.appearance.theme">
                  <el-radio label="light">淺色模式</el-radio>
                  <el-radio label="dark">深色模式</el-radio>
                  <el-radio label="auto">跟隨系統</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="主題色彩">
                <div class="color-picker-group">
                  <el-color-picker
                    v-model="settings.appearance.primaryColor"
                    :predefine="predefineColors"
                  />
                  <span class="color-description">選擇您喜歡的主題色彩</span>
                </div>
              </el-form-item>
              <el-form-item label="側邊欄">
                <el-switch v-model="settings.appearance.sidebarCollapsed" />
                <span class="setting-description">默認收起側邊欄</span>
              </el-form-item>
              <el-form-item label="動畫效果">
                <el-switch v-model="settings.appearance.animations" />
                <span class="setting-description">啟用界面動畫效果</span>
              </el-form-item>
            </el-form>
          </div>

          <!-- 通知設置 -->
          <div v-if="activeSection === 'notifications'" class="settings-section">
            <h3>通知設置</h3>
            <el-form :model="settings.notifications" label-width="120px">
              <el-form-item label="桌面通知">
                <el-switch v-model="settings.notifications.desktop" />
                <span class="setting-description">允許桌面通知</span>
              </el-form-item>
              <el-form-item label="聲音提醒">
                <el-switch v-model="settings.notifications.sound" />
                <span class="setting-description">播放通知聲音</span>
              </el-form-item>
              <el-form-item label="遊戲結束提醒">
                <el-switch v-model="settings.notifications.gameEnd" />
                <span class="setting-description">遊戲結束時發送通知</span>
              </el-form-item>
              <el-form-item label="信號更新提醒">
                <el-switch v-model="settings.notifications.signalUpdate" />
                <span class="setting-description">新信號添加時發送通知</span>
              </el-form-item>
              <el-form-item label="統計報告">
                <el-switch v-model="settings.notifications.weeklyReport" />
                <span class="setting-description">每週發送統計報告</span>
              </el-form-item>
            </el-form>
          </div>

          <!-- 安全設置 -->
          <div v-if="activeSection === 'security'" class="settings-section">
            <h3>安全設置</h3>
            <el-form :model="settings.security" label-width="120px">
              <el-form-item label="自動登出">
                <el-select v-model="settings.security.autoLogout">
                  <el-option label="永不" value="never" />
                  <el-option label="30分鐘" value="30m" />
                  <el-option label="1小時" value="1h" />
                  <el-option label="2小時" value="2h" />
                  <el-option label="8小時" value="8h" />
                </el-select>
              </el-form-item>
              <el-form-item label="雙重認證">
                <el-switch v-model="settings.security.twoFactor" />
                <span class="setting-description">啟用兩步驟驗證</span>
              </el-form-item>
              <el-form-item label="登入記錄">
                <el-switch v-model="settings.security.loginLog" />
                <span class="setting-description">記錄登入活動</span>
              </el-form-item>
              <el-form-item label="數據加密">
                <el-switch v-model="settings.security.dataEncryption" />
                <span class="setting-description">加密本地存儲數據</span>
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="handleChangePassword">
                  修改密碼
                </el-button>
              </el-form-item>
            </el-form>
          </div>

          <!-- 數據管理 -->
          <div v-if="activeSection === 'data'" class="settings-section">
            <h3>數據管理</h3>
            <el-form label-width="120px">
              <el-form-item label="數據導出">
                <div class="data-export">
                  <el-button @click="handleExportData('games')">
                    <el-icon><Download /></el-icon>
                    導出遊戲數據
                  </el-button>
                  <el-button @click="handleExportData('signals')">
                    <el-icon><Download /></el-icon>
                    導出信號數據
                  </el-button>
                  <el-button @click="handleExportData('all')">
                    <el-icon><Download /></el-icon>
                    導出全部數據
                  </el-button>
                </div>
              </el-form-item>
              <el-form-item label="數據導入">
                <div class="data-import">
                  <el-upload
                    action="/api/data/import"
                    :show-file-list="false"
                    accept=".json,.csv"
                    :before-upload="handleBeforeUpload"
                  >
                    <el-button>
                      <el-icon><Upload /></el-icon>
                      選擇文件導入
                    </el-button>
                  </el-upload>
                </div>
              </el-form-item>
              <el-form-item label="清除數據">
                <div class="data-clear">
                  <el-button type="warning" @click="handleClearCache">
                    清除緩存
                  </el-button>
                  <el-button type="danger" @click="handleClearAllData">
                    清除所有數據
                  </el-button>
                </div>
              </el-form-item>
            </el-form>
          </div>

          <!-- 保存按鈕 -->
          <div class="settings-actions">
            <el-button type="primary" @click="handleSaveSettings">
              保存設置
            </el-button>
            <el-button @click="handleResetSettings">
              重置默認
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Setting,
  Monitor,
  Bell,
  Lock,
  FolderOpened,
  Download,
  Upload
} from '@element-plus/icons-vue'

// 響應式數據
const activeSection = ref('general')

const settings = reactive({
  general: {
    language: 'zh-TW',
    timezone: 'Asia/Taipei',
    autoSave: true,
    restoreOnStartup: true
  },
  appearance: {
    theme: 'light',
    primaryColor: '#409EFF',
    sidebarCollapsed: false,
    animations: true
  },
  notifications: {
    desktop: true,
    sound: true,
    gameEnd: true,
    signalUpdate: true,
    weeklyReport: false
  },
  security: {
    autoLogout: '2h',
    twoFactor: false,
    loginLog: true,
    dataEncryption: true
  }
})

const predefineColors = [
  '#ff4500',
  '#ff8c00',
  '#ffd700',
  '#90ee90',
  '#00ced1',
  '#1e90ff',
  '#c71585',
  '#409EFF'
]

// 方法
const handleSectionChange = (section) => {
  activeSection.value = section
}

const handleSaveSettings = () => {
  try {
    // 保存設置到本地存儲或後端
    localStorage.setItem('app-settings', JSON.stringify(settings))
    ElMessage.success('設置已保存')
  } catch (error) {
    console.error('保存設置失敗:', error)
    ElMessage.error('保存設置失敗')
  }
}

const handleResetSettings = async () => {
  try {
    await ElMessageBox.confirm(
      '確定要重置所有設置為默認值嗎？',
      '確認重置',
      {
        confirmButtonText: '確定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    // 重置設置
    Object.assign(settings, {
      general: {
        language: 'zh-TW',
        timezone: 'Asia/Taipei',
        autoSave: true,
        restoreOnStartup: true
      },
      appearance: {
        theme: 'light',
        primaryColor: '#409EFF',
        sidebarCollapsed: false,
        animations: true
      },
      notifications: {
        desktop: true,
        sound: true,
        gameEnd: true,
        signalUpdate: true,
        weeklyReport: false
      },
      security: {
        autoLogout: '2h',
        twoFactor: false,
        loginLog: true,
        dataEncryption: true
      }
    })

    ElMessage.success('設置已重置為默認值')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('重置設置失敗:', error)
      ElMessage.error('重置設置失敗')
    }
  }
}

const handleChangePassword = () => {
  ElMessage.info('修改密碼功能開發中...')
}

const handleExportData = (type) => {
  ElMessage.info(`導出${type}數據功能開發中...`)
}

const handleBeforeUpload = (file) => {
  const isValidType = file.type === 'application/json' ||
                     file.type === 'text/csv' ||
                     file.name.endsWith('.json') ||
                     file.name.endsWith('.csv')

  if (!isValidType) {
    ElMessage.error('只支持 JSON 和 CSV 格式的文件')
    return false
  }

  const isLt10M = file.size / 1024 / 1024 < 10
  if (!isLt10M) {
    ElMessage.error('文件大小不能超過 10MB')
    return false
  }

  return true
}

const handleClearCache = async () => {
  try {
    await ElMessageBox.confirm(
      '確定要清除所有緩存數據嗎？',
      '確認清除',
      {
        confirmButtonText: '確定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    // 清除緩存邏輯
    ElMessage.success('緩存已清除')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('清除緩存失敗:', error)
      ElMessage.error('清除緩存失敗')
    }
  }
}

const handleClearAllData = async () => {
  try {
    await ElMessageBox.confirm(
      '警告：此操作將刪除所有數據，包括遊戲記錄、信號數據等，且無法恢復！',
      '危險操作確認',
      {
        confirmButtonText: '我確定要刪除',
        cancelButtonText: '取消',
        type: 'error'
      }
    )

    // 清除所有數據邏輯
    ElMessage.success('所有數據已清除')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('清除數據失敗:', error)
      ElMessage.error('清除數據失敗')
    }
  }
}
</script>

<style scoped>
.settings-container {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 0 0 8px 0;
  color: #303133;
}

.page-header p {
  margin: 0;
  color: #606266;
  font-size: 14px;
}

.settings-menu {
  margin-bottom: 20px;
}

.settings-nav {
  border: none;
}

.settings-content {
  min-height: 600px;
}

.settings-section h3 {
  margin: 0 0 20px 0;
  color: #303133;
  font-size: 18px;
  border-bottom: 1px solid #e4e7ed;
  padding-bottom: 10px;
}

.setting-description {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}

.color-picker-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.color-description {
  font-size: 12px;
  color: #606266;
}

.data-export,
.data-import,
.data-clear {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.settings-actions {
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
  display: flex;
  gap: 12px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .settings-container {
    padding: 10px;
  }

  .settings-actions {
    flex-direction: column;
  }

  .data-export,
  .data-import,
  .data-clear {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>