<template>
  <div class="filter-presets">
    <el-divider content-position="left">
      <span class="divider-text">篩選預設值</span>
    </el-divider>

    <div class="presets-container">
      <!-- 快速預設值 -->
      <div class="quick-presets">
        <h5 class="section-title">快速預設值</h5>
        <div class="preset-buttons">
          <el-button
            v-for="preset in quickPresets"
            :key="preset.id"
            size="small"
            type="primary"
            plain
            @click="loadPreset(preset)"
          >
            <el-icon><component :is="preset.icon" /></el-icon>
            {{ preset.name }}
          </el-button>
        </div>
      </div>

      <!-- 自訂預設值 -->
      <div class="custom-presets">
        <div class="custom-header">
          <h5 class="section-title">自訂預設值</h5>
          <el-button
            size="small"
            type="success"
            @click="showSaveDialog = true"
          >
            <el-icon><Plus /></el-icon>
            儲存目前篩選
          </el-button>
        </div>

        <!-- 預設值列表 -->
        <div v-if="customPresets.length > 0" class="preset-list">
          <div
            v-for="preset in customPresets"
            :key="preset.id"
            class="preset-item"
          >
            <div class="preset-info">
              <div class="preset-name">{{ preset.name }}</div>
              <div class="preset-description">{{ preset.description }}</div>
              <div class="preset-meta">
                <el-icon><Calendar /></el-icon>
                {{ formatDate(preset.createdAt) }}
                <el-divider direction="vertical" />
                <el-icon><View /></el-icon>
                使用 {{ preset.usageCount }} 次
              </div>
            </div>
            <div class="preset-actions">
              <el-button
                size="small"
                type="primary"
                @click="loadPreset(preset)"
              >
                載入
              </el-button>
              <el-button
                size="small"
                @click="editPreset(preset)"
              >
                編輯
              </el-button>
              <el-button
                size="small"
                type="danger"
                @click="deletePreset(preset.id)"
              >
                刪除
              </el-button>
            </div>
          </div>
        </div>

        <!-- 空狀態 -->
        <el-empty
          v-else
          description="尚無自訂預設值"
          :image-size="80"
        >
          <template #description>
            <span class="empty-description">
              點擊上方「儲存目前篩選」按鈕來建立您的第一個預設值
            </span>
          </template>
        </el-empty>
      </div>
    </div>

    <!-- 儲存預設值對話框 -->
    <el-dialog
      v-model="showSaveDialog"
      title="儲存篩選預設值"
      width="500px"
      :before-close="closeSaveDialog"
    >
      <el-form
        ref="saveFormRef"
        :model="saveForm"
        :rules="saveRules"
        label-width="80px"
      >
        <el-form-item label="名稱" prop="name">
          <el-input
            v-model="saveForm.name"
            placeholder="請輸入預設值名稱"
            maxlength="20"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="saveForm.description"
            type="textarea"
            :rows="3"
            placeholder="請輸入預設值描述（選填）"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="設定">
          <div class="preset-preview">
            <div
              v-for="filter in currentFiltersPreview"
              :key="filter.key"
              class="preview-item"
            >
              <el-tag size="small" type="info">{{ filter.label }}</el-tag>
            </div>
            <div v-if="currentFiltersPreview.length === 0" class="no-filters">
              目前沒有套用任何篩選條件
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="closeSaveDialog">取消</el-button>
          <el-button
            type="primary"
            :loading="saving"
            @click="savePreset"
          >
            儲存
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 編輯預設值對話框 -->
    <el-dialog
      v-model="showEditDialog"
      title="編輯篩選預設值"
      width="500px"
      :before-close="closeEditDialog"
    >
      <el-form
        ref="editFormRef"
        :model="editForm"
        :rules="saveRules"
        label-width="80px"
      >
        <el-form-item label="名稱" prop="name">
          <el-input
            v-model="editForm.name"
            placeholder="請輸入預設值名稱"
            maxlength="20"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="editForm.description"
            type="textarea"
            :rows="3"
            placeholder="請輸入預設值描述（選填）"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="closeEditDialog">取消</el-button>
          <el-button
            type="primary"
            :loading="saving"
            @click="updatePreset"
          >
            更新
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus,
  Calendar,
  View,
  Trophy,
  Timer,
  Money,
  User,
  Star
} from '@element-plus/icons-vue'

// Props
const props = defineProps({
  currentFilters: {
    type: Object,
    default: () => ({})
  }
})

// Emits
const emit = defineEmits(['load', 'save'])

// 響應式數據
const showSaveDialog = ref(false)
const showEditDialog = ref(false)
const saving = ref(false)
const saveFormRef = ref()
const editFormRef = ref()
const editingPreset = ref(null)

// 表單數據
const saveForm = reactive({
  name: '',
  description: ''
})

const editForm = reactive({
  name: '',
  description: ''
})

// 表單驗證規則
const saveRules = {
  name: [
    { required: true, message: '請輸入預設值名稱', trigger: 'blur' },
    { min: 2, max: 20, message: '長度在 2 到 20 個字符', trigger: 'blur' }
  ]
}

// 快速預設值
const quickPresets = ref([
  {
    id: 'today_wins',
    name: '今日勝局',
    description: '查看今天的勝利記錄',
    icon: Trophy,
    filters: {
      dateRange: { type: 'today', startDate: null, endDate: null },
      gameResults: ['BANKER', 'PLAYER'],
      tableTypes: [],
      playerRange: [2, 10],
      durationRange: [1, 120],
      potRange: [0, 10000],
      handCountRange: [1, 50]
    }
  },
  {
    id: 'week_big_pots',
    name: '本週大底池',
    description: '本週底池超過5000的遊戲',
    icon: Money,
    filters: {
      dateRange: { type: 'week', startDate: null, endDate: null },
      gameResults: [],
      tableTypes: [],
      playerRange: [2, 10],
      durationRange: [1, 120],
      potRange: [5000, 10000],
      handCountRange: [1, 50]
    }
  },
  {
    id: 'long_games',
    name: '長時間遊戲',
    description: '遊戲時長超過30分鐘',
    icon: Timer,
    filters: {
      dateRange: { type: 'all', startDate: null, endDate: null },
      gameResults: [],
      tableTypes: [],
      playerRange: [2, 10],
      durationRange: [30, 120],
      potRange: [0, 10000],
      handCountRange: [1, 50]
    }
  },
  {
    id: 'vip_tables',
    name: 'VIP桌局',
    description: '所有VIP桌台的遊戲記錄',
    icon: Star,
    filters: {
      dateRange: { type: 'all', startDate: null, endDate: null },
      gameResults: [],
      tableTypes: ['VIP'],
      playerRange: [2, 10],
      durationRange: [1, 120],
      potRange: [0, 10000],
      handCountRange: [1, 50]
    }
  }
])

// 自訂預設值（從 localStorage 載入）
const customPresets = ref([])

// 計算屬性
const currentFiltersPreview = computed(() => {
  const filters = props.currentFilters
  const preview = []

  if (filters.dateRange && filters.dateRange.type !== 'all') {
    preview.push({
      key: 'dateRange',
      label: getDateRangeLabel(filters.dateRange)
    })
  }

  if (filters.gameResults && filters.gameResults.length > 0) {
    preview.push({
      key: 'gameResults',
      label: `遊戲結果: ${filters.gameResults.length}項`
    })
  }

  if (filters.tableTypes && filters.tableTypes.length > 0) {
    preview.push({
      key: 'tableTypes',
      label: `桌台類型: ${filters.tableTypes.length}項`
    })
  }

  // 添加其他篩選條件...

  return preview
})

// 方法
const loadPreset = (preset) => {
  // 更新使用次數
  if (preset.id && !preset.id.startsWith('today_') && !preset.id.startsWith('week_')) {
    updateUsageCount(preset.id)
  }

  emit('load', preset)
  ElMessage.success(`已載入預設值：${preset.name}`)
}

const savePreset = async () => {
  try {
    await saveFormRef.value.validate()

    saving.value = true

    // 檢查名稱是否重複
    const exists = customPresets.value.some(p => p.name === saveForm.name)
    if (exists) {
      ElMessage.warning('預設值名稱已存在，請使用其他名稱')
      saving.value = false
      return
    }

    // 建立新預設值
    const newPreset = {
      id: `custom_${Date.now()}`,
      name: saveForm.name,
      description: saveForm.description,
      filters: { ...props.currentFilters },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      usageCount: 0
    }

    customPresets.value.push(newPreset)
    savePresetsToStorage()

    emit('save', newPreset)
    ElMessage.success('預設值儲存成功')
    closeSaveDialog()
  } catch (error) {
    console.error('保存預設值失敗:', error)
  } finally {
    saving.value = false
  }
}

const editPreset = (preset) => {
  editingPreset.value = preset
  editForm.name = preset.name
  editForm.description = preset.description
  showEditDialog.value = true
}

const updatePreset = async () => {
  try {
    await editFormRef.value.validate()

    saving.value = true

    // 檢查名稱是否重複（排除自己）
    const exists = customPresets.value.some(
      p => p.name === editForm.name && p.id !== editingPreset.value.id
    )
    if (exists) {
      ElMessage.warning('預設值名稱已存在，請使用其他名稱')
      saving.value = false
      return
    }

    // 更新預設值
    const index = customPresets.value.findIndex(p => p.id === editingPreset.value.id)
    if (index > -1) {
      customPresets.value[index] = {
        ...customPresets.value[index],
        name: editForm.name,
        description: editForm.description,
        updatedAt: new Date().toISOString()
      }
    }

    savePresetsToStorage()
    ElMessage.success('預設值更新成功')
    closeEditDialog()
  } catch (error) {
    console.error('更新預設值失敗:', error)
  } finally {
    saving.value = false
  }
}

const deletePreset = async (presetId) => {
  try {
    await ElMessageBox.confirm(
      '確定要刪除此預設值嗎？此操作無法撤銷。',
      '確認刪除',
      {
        confirmButtonText: '刪除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    const index = customPresets.value.findIndex(p => p.id === presetId)
    if (index > -1) {
      customPresets.value.splice(index, 1)
      savePresetsToStorage()
      ElMessage.success('預設值刪除成功')
    }
  } catch (error) {
    // 用戶取消刪除
  }
}

const updateUsageCount = (presetId) => {
  const preset = customPresets.value.find(p => p.id === presetId)
  if (preset) {
    preset.usageCount++
    preset.updatedAt = new Date().toISOString()
    savePresetsToStorage()
  }
}

const closeSaveDialog = () => {
  showSaveDialog.value = false
  saveForm.name = ''
  saveForm.description = ''
  saveFormRef.value?.resetFields()
}

const closeEditDialog = () => {
  showEditDialog.value = false
  editForm.name = ''
  editForm.description = ''
  editingPreset.value = null
  editFormRef.value?.resetFields()
}

const savePresetsToStorage = () => {
  try {
    localStorage.setItem('filter_presets', JSON.stringify(customPresets.value))
  } catch (error) {
    console.error('儲存預設值到本地失敗:', error)
  }
}

const loadPresetsFromStorage = () => {
  try {
    const saved = localStorage.getItem('filter_presets')
    if (saved) {
      customPresets.value = JSON.parse(saved)
    }
  } catch (error) {
    console.error('從本地載入預設值失敗:', error)
    customPresets.value = []
  }
}

const getDateRangeLabel = (dateRange) => {
  const labels = {
    all: '全部',
    today: '今天',
    week: '本週',
    month: '本月',
    year: '今年',
    custom: '自訂範圍'
  }
  return labels[dateRange.type] || '日期範圍'
}

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

// 生命週期
onMounted(() => {
  loadPresetsFromStorage()
})
</script>

<style scoped>
.filter-presets {
  margin-top: 20px;
}

.divider-text {
  color: #606266;
  font-weight: 500;
  font-size: 14px;
}

.presets-container {
  padding: 0 10px;
}

.quick-presets,
.custom-presets {
  margin-bottom: 20px;
}

.section-title {
  margin: 0 0 12px 0;
  color: #303133;
  font-size: 14px;
  font-weight: 500;
}

.preset-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.custom-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.preset-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.preset-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background-color: #fff;
  transition: all 0.3s ease;
}

.preset-item:hover {
  border-color: #409eff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}

.preset-info {
  flex: 1;
}

.preset-name {
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.preset-description {
  font-size: 13px;
  color: #606266;
  margin-bottom: 6px;
}

.preset-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #909399;
}

.preset-actions {
  display: flex;
  gap: 8px;
}

.preset-preview {
  max-height: 120px;
  overflow-y: auto;
  padding: 8px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background-color: #f8f9fa;
}

.preview-item {
  margin-bottom: 6px;
}

.preview-item:last-child {
  margin-bottom: 0;
}

.no-filters {
  text-align: center;
  color: #909399;
  font-size: 13px;
  font-style: italic;
}

.empty-description {
  color: #909399;
  font-size: 13px;
}

.dialog-footer {
  text-align: right;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .preset-buttons {
    flex-direction: column;
  }

  .preset-buttons .el-button {
    justify-content: flex-start;
  }

  .custom-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .preset-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .preset-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .preset-actions .el-button {
    font-size: 12px;
    padding: 4px 8px;
  }
}

/* Element Plus 樣式覆蓋 */
:deep(.el-divider__text) {
  background-color: #f8f9fa;
  padding: 0 10px;
}

:deep(.el-empty) {
  padding: 20px;
}

:deep(.el-empty__description) {
  margin-top: 10px;
}
</style>