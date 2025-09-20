<template>
  <el-card class="export-panel" shadow="hover">
    <template #header>
      <div class="export-panel__header">
        <div class="export-panel__icon">
          <el-icon :size="20">
            <Download />
          </el-icon>
        </div>
        <div class="export-panel__title">
          <h4>數據導出</h4>
          <p>導出統計數據以供離線分析</p>
        </div>
      </div>
    </template>

    <div class="export-panel__content">
      <!-- 導出格式選擇 -->
      <div class="export-panel__format">
        <label class="export-panel__label">導出格式</label>
        <el-radio-group v-model="selectedFormat" size="small">
          <el-radio-button label="csv">CSV</el-radio-button>
          <el-radio-button label="excel">Excel</el-radio-button>
          <el-radio-button label="json">JSON</el-radio-button>
        </el-radio-group>
      </div>

      <!-- 導出內容選擇 -->
      <div class="export-panel__content-selection">
        <label class="export-panel__label">導出內容</label>
        <el-checkbox-group v-model="selectedContents">
          <el-checkbox label="handTypes">牌型分布統計</el-checkbox>
          <el-checkbox label="searchHistory">搜尋歷史統計</el-checkbox>
          <el-checkbox label="popularHands">熱門牌型排行</el-checkbox>
          <el-checkbox label="timeTrends">時間趨勢分析</el-checkbox>
        </el-checkbox-group>
      </div>

      <!-- 導出選項 -->
      <div class="export-panel__options">
        <label class="export-panel__label">導出選項</label>
        <div class="export-panel__option-list">
          <el-checkbox v-model="includeCharts">包含圖表圖片</el-checkbox>
          <el-checkbox v-model="includeMetadata">包含元數據</el-checkbox>
          <el-checkbox v-model="compressFile">壓縮文件</el-checkbox>
        </div>
      </div>

      <!-- 時間範圍摘要 -->
      <div v-if="timeRangeSummary" class="export-panel__summary">
        <label class="export-panel__label">數據範圍</label>
        <div class="export-panel__summary-content">
          <div class="export-panel__summary-item">
            <span class="export-panel__summary-key">時間範圍：</span>
            <span class="export-panel__summary-value">{{ timeRangeSummary.timeRange }}</span>
          </div>
          <div class="export-panel__summary-item">
            <span class="export-panel__summary-key">遊戲類型：</span>
            <span class="export-panel__summary-value">{{ timeRangeSummary.gameType }}</span>
          </div>
          <div v-if="timeRangeSummary.totalRecords" class="export-panel__summary-item">
            <span class="export-panel__summary-key">記錄數量：</span>
            <span class="export-panel__summary-value">{{ timeRangeSummary.totalRecords }} 筆</span>
          </div>
        </div>
      </div>

      <!-- 導出按鈕 -->
      <div class="export-panel__actions">
        <el-button
          type="primary"
          :loading="exporting"
          :disabled="!canExport"
          @click="handleExport"
        >
          <el-icon><Download /></el-icon>
          {{ exporting ? '導出中...' : '開始導出' }}
        </el-button>

        <el-button
          v-if="showPreview"
          type="default"
          :disabled="!canExport"
          @click="handlePreview"
        >
          <el-icon><View /></el-icon>
          預覽數據
        </el-button>
      </div>

      <!-- 導出歷史 -->
      <div v-if="showHistory && exportHistory.length > 0" class="export-panel__history">
        <label class="export-panel__label">最近導出</label>
        <div class="export-panel__history-list">
          <div
            v-for="item in exportHistory"
            :key="item.id"
            class="export-panel__history-item"
          >
            <div class="export-panel__history-info">
              <span class="export-panel__history-name">{{ item.filename }}</span>
              <span class="export-panel__history-time">{{ formatDate(item.createdAt) }}</span>
            </div>
            <div class="export-panel__history-actions">
              <el-button
                type="text"
                size="small"
                @click="handleDownloadHistory(item)"
              >
                重新下載
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 預覽對話框 -->
    <el-dialog
      v-model="previewVisible"
      title="數據預覽"
      width="80%"
      :before-close="handleClosePreview"
    >
      <div class="export-panel__preview">
        <el-table
          v-if="previewData.length > 0"
          :data="previewData"
          border
          stripe
          max-height="400"
        >
          <el-table-column
            v-for="column in previewColumns"
            :key="column.prop"
            :prop="column.prop"
            :label="column.label"
            :width="column.width"
          />
        </el-table>
        <el-empty v-else description="無預覽數據" />
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="previewVisible = false">關閉</el-button>
          <el-button type="primary" @click="handleExportFromPreview">
            確認導出
          </el-button>
        </span>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download, View } from '@element-plus/icons-vue'

const props = defineProps({
  // 時間範圍摘要信息
  timeRangeSummary: {
    type: Object,
    default: () => ({})
  },

  // 統計數據
  statisticsData: {
    type: Object,
    default: () => ({})
  },

  // 是否顯示預覽功能
  showPreview: {
    type: Boolean,
    default: true
  },

  // 是否顯示導出歷史
  showHistory: {
    type: Boolean,
    default: true
  },

  // 導出函數
  exportFunction: {
    type: Function,
    required: true
  }
})

const emit = defineEmits(['export', 'preview'])

// 響應式數據
const selectedFormat = ref('csv')
const selectedContents = ref(['handTypes', 'searchHistory', 'popularHands', 'timeTrends'])
const includeCharts = ref(false)
const includeMetadata = ref(true)
const compressFile = ref(false)
const exporting = ref(false)
const previewVisible = ref(false)
const previewData = ref([])
const previewColumns = ref([])

// 導出歷史（模擬數據）
const exportHistory = ref([
  {
    id: 1,
    filename: 'poker-statistics-2023-12-01.csv',
    createdAt: new Date('2023-12-01T10:30:00'),
    format: 'csv',
    size: '2.5MB'
  },
  {
    id: 2,
    filename: 'poker-statistics-2023-11-30.xlsx',
    createdAt: new Date('2023-11-30T15:45:00'),
    format: 'excel',
    size: '3.1MB'
  }
])

// 計算屬性
const canExport = computed(() => {
  return selectedContents.value.length > 0 && !exporting.value
})

// 格式化日期
const formatDate = (date) => {
  return new Intl.DateTimeFormat('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date))
}

// 處理導出
const handleExport = async () => {
  try {
    exporting.value = true

    const exportOptions = {
      format: selectedFormat.value,
      contents: selectedContents.value,
      includeCharts: includeCharts.value,
      includeMetadata: includeMetadata.value,
      compressFile: compressFile.value,
      timeRange: props.timeRangeSummary
    }

    await props.exportFunction(exportOptions)

    // 添加到導出歷史
    const timestamp = new Date()
    const filename = `poker-statistics-${timestamp.toISOString().slice(0, 10)}.${selectedFormat.value === 'excel' ? 'xlsx' : selectedFormat.value}`

    exportHistory.value.unshift({
      id: Date.now(),
      filename,
      createdAt: timestamp,
      format: selectedFormat.value,
      size: '估算大小'
    })

    // 只保留最近 5 筆記錄
    if (exportHistory.value.length > 5) {
      exportHistory.value = exportHistory.value.slice(0, 5)
    }

    ElMessage.success('數據導出成功！')
    emit('export', exportOptions)

  } catch (error) {
    console.error('Export error:', error)
    ElMessage.error(error.message || '導出失敗，請稍後重試')
  } finally {
    exporting.value = false
  }
}

// 處理預覽
const handlePreview = async () => {
  try {
    // 模擬預覽數據
    const mockData = generatePreviewData()
    previewData.value = mockData.data
    previewColumns.value = mockData.columns
    previewVisible.value = true

    emit('preview', {
      contents: selectedContents.value,
      format: selectedFormat.value
    })

  } catch (error) {
    console.error('Preview error:', error)
    ElMessage.error('預覽失敗，請稍後重試')
  }
}

// 處理從預覽導出
const handleExportFromPreview = () => {
  previewVisible.value = false
  handleExport()
}

// 處理關閉預覽
const handleClosePreview = (done) => {
  done()
}

// 處理歷史記錄下載
const handleDownloadHistory = async (item) => {
  try {
    ElMessage.info('正在重新生成下載連結...')
    // 這裡應該調用實際的重新下載邏輯
    await new Promise(resolve => setTimeout(resolve, 1000))
    ElMessage.success('下載已開始')
  } catch (error) {
    ElMessage.error('重新下載失敗')
  }
}

// 生成預覽數據
const generatePreviewData = () => {
  const data = []
  const columns = []

  if (selectedContents.value.includes('handTypes')) {
    columns.push(
      { prop: 'handType', label: '牌型', width: 120 },
      { prop: 'count', label: '次數', width: 100 },
      { prop: 'percentage', label: '百分比', width: 100 }
    )

    // 生成模擬數據
    const handTypes = ['莊贏', '閒贏', '和局', 'Player Pair', 'Banker Pair']
    handTypes.forEach((type, index) => {
      data.push({
        handType: type,
        count: Math.floor(Math.random() * 1000),
        percentage: `${(Math.random() * 100).toFixed(1)}%`
      })
    })
  }

  return { data: data.slice(0, 10), columns } // 只顯示前10筆作為預覽
}

// 監聽選中內容變化
watch(selectedContents, (newContents) => {
  if (newContents.length === 0) {
    ElMessage.warning('請至少選擇一種導出內容')
  }
})

// 組件掛載時的初始化
onMounted(() => {
  // 可以在這裡加載導出歷史等初始化邏輯
})
</script>

<style scoped>
.export-panel {
  height: 100%;
}

.export-panel__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.export-panel__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background-color: #409EFF;
  border-radius: 8px;
  color: white;
}

.export-panel__title h4 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.export-panel__title p {
  margin: 4px 0 0 0;
  font-size: 12px;
  color: #909399;
}

.export-panel__content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.export-panel__label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: #606266;
  margin-bottom: 8px;
}

.export-panel__format :deep(.el-radio-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.export-panel__content-selection :deep(.el-checkbox-group) {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.export-panel__option-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.export-panel__summary {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  padding: 12px;
}

.export-panel__summary-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.export-panel__summary-item {
  display: flex;
  font-size: 12px;
}

.export-panel__summary-key {
  color: #909399;
  width: 80px;
  flex-shrink: 0;
}

.export-panel__summary-value {
  color: #606266;
  font-weight: 500;
}

.export-panel__actions {
  display: flex;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid #EBEEF5;
}

.export-panel__actions .el-button {
  flex: 1;
}

.export-panel__history {
  border-top: 1px solid #EBEEF5;
  padding-top: 16px;
}

.export-panel__history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.export-panel__history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f8f9fa;
  border-radius: 4px;
  font-size: 12px;
}

.export-panel__history-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.export-panel__history-name {
  font-weight: 500;
  color: #606266;
  word-break: break-all;
}

.export-panel__history-time {
  color: #909399;
}

.export-panel__history-actions {
  flex-shrink: 0;
}

.export-panel__preview {
  max-height: 500px;
  overflow: auto;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .export-panel__actions {
    flex-direction: column;
  }

  .export-panel__history-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .export-panel__history-actions {
    align-self: flex-end;
  }
}

/* 深色模式適配 */
.dark .export-panel__title h4 {
  color: #E5EAF3;
}

.dark .export-panel__summary {
  background: #1d1e1f;
  border-color: #414243;
}

.dark .export-panel__history-item {
  background: #1d1e1f;
}
</style>