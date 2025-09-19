<template>
  <div class="signals-container">
    <!-- 頁面標題 -->
    <div class="page-header">
      <h1>信號查詢</h1>
      <p>查詢和管理撲克遊戲中的各種信號</p>
    </div>

    <!-- 過濾器 -->
    <el-card class="filter-card">
      <el-form :model="filters" label-width="80px" :inline="true">
        <el-form-item label="信號類型">
          <el-select v-model="filters.type" placeholder="選擇類型" clearable>
            <el-option label="所有類型" value="" />
            <el-option label="強牌信號" value="strong" />
            <el-option label="弱牌信號" value="weak" />
            <el-option label="詐唬信號" value="bluff" />
            <el-option label="棄牌信號" value="fold" />
          </el-select>
        </el-form-item>
        <el-form-item label="置信度">
          <el-slider
            v-model="filters.confidence"
            range
            :min="0"
            :max="100"
            :format-tooltip="formatTooltip"
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleFilter">篩選</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 信號列表 -->
    <el-card class="signals-card">
      <div class="signals-grid">
        <div
          v-for="signal in filteredSignals"
          :key="signal.id"
          class="signal-item"
          @click="handleViewSignal(signal)"
        >
          <div class="signal-header">
            <div class="signal-title">{{ signal.title }}</div>
            <el-tag :type="getSignalTypeColor(signal.type)">
              {{ getSignalTypeText(signal.type) }}
            </el-tag>
          </div>
          <div class="signal-description">{{ signal.description }}</div>
          <div class="signal-footer">
            <div class="signal-confidence">
              <span class="confidence-label">置信度:</span>
              <el-progress
                :percentage="signal.confidence"
                :color="getConfidenceColor(signal.confidence)"
                :show-text="false"
                :stroke-width="6"
              />
              <span class="confidence-value">{{ signal.confidence }}%</span>
            </div>
            <div class="signal-actions">
              <el-button type="text" @click.stop="handleEditSignal(signal)">
                <el-icon><Edit /></el-icon>
              </el-button>
              <el-button type="text" @click.stop="handleDeleteSignal(signal)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 空狀態 -->
      <el-empty v-if="filteredSignals.length === 0" description="暫無信號數據" />
    </el-card>

    <!-- 添加信號按鈕 -->
    <el-button
      type="primary"
      class="add-signal-btn"
      @click="handleAddSignal"
      size="large"
      round
    >
      <el-icon><Plus /></el-icon>
      添加信號
    </el-button>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Edit, Delete } from '@element-plus/icons-vue'

// 響應式數據
const signals = ref([])
const filters = reactive({
  type: '',
  confidence: [0, 100]
})

// 計算屬性
const filteredSignals = computed(() => {
  return signals.value.filter(signal => {
    const typeMatch = !filters.type || signal.type === filters.type
    const confidenceMatch = signal.confidence >= filters.confidence[0] &&
                           signal.confidence <= filters.confidence[1]
    return typeMatch && confidenceMatch
  })
})

// 方法
const loadSignals = () => {
  // 模擬數據
  signals.value = [
    {
      id: 1,
      title: '強牌信號 - AA',
      type: 'strong',
      description: '擁有口袋對A，這是德州撲克中最強的起手牌。建議積極下注和加注。',
      confidence: 95,
      createdAt: new Date()
    },
    {
      id: 2,
      title: '詐唬檢測',
      type: 'bluff',
      description: '對手在公共牌不利的情況下持續大注，可能在進行詐唬。',
      confidence: 72,
      createdAt: new Date()
    },
    {
      id: 3,
      title: '棄牌建議',
      type: 'fold',
      description: '手牌為2-7不同花色，這是最弱的起手牌組合，建議立即棄牌。',
      confidence: 88,
      createdAt: new Date()
    },
    {
      id: 4,
      title: '中等牌力',
      type: 'weak',
      description: '手牌為中等對子，需要根據位置和對手行為謹慎決策。',
      confidence: 65,
      createdAt: new Date()
    }
  ]
}

const handleFilter = () => {
  // 過濾邏輯已在 computed 中實現
  ElMessage.success('篩選已應用')
}

const resetFilters = () => {
  filters.type = ''
  filters.confidence = [0, 100]
  ElMessage.info('篩選條件已重置')
}

const handleViewSignal = (signal) => {
  ElMessage.info(`查看信號: ${signal.title}`)
  // 這裡可以打開詳情對話框或跳轉到詳情頁面
}

const handleEditSignal = (signal) => {
  ElMessage.info(`編輯信號: ${signal.title}`)
  // 這裡可以打開編輯對話框
}

const handleDeleteSignal = (signal) => {
  ElMessage.warning(`刪除信號: ${signal.title}`)
  // 這裡可以添加刪除確認
}

const handleAddSignal = () => {
  ElMessage.info('添加新信號')
  // 這裡可以打開添加信號對話框
}

// 工具方法
const getSignalTypeColor = (type) => {
  switch (type) {
    case 'strong':
      return 'success'
    case 'weak':
      return 'warning'
    case 'bluff':
      return 'danger'
    case 'fold':
      return 'info'
    default:
      return 'primary'
  }
}

const getSignalTypeText = (type) => {
  switch (type) {
    case 'strong':
      return '強牌'
    case 'weak':
      return '弱牌'
    case 'bluff':
      return '詐唬'
    case 'fold':
      return '棄牌'
    default:
      return '未知'
  }
}

const getConfidenceColor = (confidence) => {
  if (confidence >= 80) return '#67c23a'
  if (confidence >= 60) return '#e6a23c'
  return '#f56c6c'
}

const formatTooltip = (value) => {
  return `${value}%`
}

// 組件掛載
onMounted(() => {
  loadSignals()
})
</script>

<style scoped>
.signals-container {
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

.filter-card {
  margin-bottom: 20px;
}

.signals-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.signal-item {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.3s;
  background-color: #fff;
}

.signal-item:hover {
  border-color: #409eff;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.signal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.signal-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.signal-description {
  color: #606266;
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 16px;
  min-height: 42px;
}

.signal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.signal-confidence {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.confidence-label {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
}

.confidence-value {
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
  min-width: 30px;
}

.signal-actions {
  display: flex;
  gap: 4px;
}

.add-signal-btn {
  position: fixed;
  bottom: 30px;
  right: 30px;
  z-index: 1000;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .signals-container {
    padding: 10px;
  }

  .signals-grid {
    grid-template-columns: 1fr;
    gap: 15px;
  }

  .filter-card .el-form {
    flex-direction: column;
  }

  .filter-card .el-form-item {
    margin-right: 0;
    margin-bottom: 10px;
  }

  .add-signal-btn {
    bottom: 20px;
    right: 20px;
  }
}
</style>