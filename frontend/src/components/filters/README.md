# 進階篩選系統 (Advanced Filter System)

這是一個完整的Vue 3 + Element Plus進階篩選系統實現，專為撲克信號顯示項目的Task #7設計。

## 📁 文件結構

```
frontend/src/
├── components/
│   ├── filters/
│   │   ├── AdvancedFilterPanel.vue    # 主篩選面板
│   │   ├── DateRangeSelector.vue      # 日期範圍選擇器
│   │   ├── FilterTags.vue             # 篩選標籤顯示
│   │   ├── FilterPresets.vue          # 篩選預設值管理
│   │   └── README.md                  # 本文件
│   ├── GameSearch.vue                 # 已整合進階篩選的搜尋組件
│   └── FilterSystemDemo.vue           # 系統演示組件
├── composables/
│   └── useAdvancedFilter.js           # 篩選狀態管理邏輯
```

## 🎯 功能特色

### 1. 多維度篩選
- ✅ **日期範圍篩選**：支援快速選項（今天、本週、本月等）和自訂日期範圍
- ✅ **遊戲結果篩選**：多選支援，包含莊贏、閒贏、和局等
- ✅ **桌台類型篩選**：標準桌、VIP桌、私人桌等
- ✅ **範圍篩選**：玩家數量、遊戲時長、底池金額、手牌數量

### 2. 用戶體驗優化
- ✅ **篩選標籤**：直觀顯示已套用的篩選條件
- ✅ **預設值管理**：儲存和載入常用篩選組合
- ✅ **響應式設計**：完整支援手機和平板設備
- ✅ **防抖搜索**：避免頻繁的API請求
- ✅ **狀態持久化**：篩選條件自動儲存到localStorage

### 3. 開發者友好
- ✅ **組合式函數**：可重用的篩選邏輯
- ✅ **TypeScript友好**：完整的JSDoc註釋
- ✅ **模組化設計**：易於擴展和維護
- ✅ **中文優先**：所有UI文本均為中文

## 🚀 快速開始

### 基本使用

```vue
<template>
  <div>
    <!-- 進階篩選面板 -->
    <AdvancedFilterPanel
      :loading="isLoading"
      @filter-change="handleFilterChange"
      @apply-filters="handleApplyFilters"
      @reset-filters="handleResetFilters"
    />

    <!-- 搜尋結果 -->
    <div v-if="searchResults.length > 0">
      <!-- 您的結果顯示邏輯 -->
    </div>
  </div>
</template>

<script setup>
import AdvancedFilterPanel from './filters/AdvancedFilterPanel.vue'
import { useAdvancedFilter } from '../composables/useAdvancedFilter.js'

const {
  isLoading,
  searchResults,
  applyFilters,
  resetFilters
} = useAdvancedFilter()

const handleFilterChange = (filters) => {
  console.log('篩選條件變更:', filters)
}

const handleApplyFilters = async () => {
  await applyFilters(true)
}

const handleResetFilters = () => {
  resetFilters()
}
</script>
```

### 在現有組件中整合

參考 `GameSearch.vue` 的實現方式，可以輕鬆將進階篩選整合到現有搜尋組件中：

```vue
<template>
  <div>
    <!-- 切換按鈕 -->
    <el-button @click="toggleAdvancedFilter">
      {{ showAdvancedFilter ? '關閉進階篩選' : '進階篩選' }}
    </el-button>

    <!-- 進階篩選面板 -->
    <AdvancedFilterPanel v-if="showAdvancedFilter" />

    <!-- 原有的簡單搜尋表單 -->
    <el-form v-else>
      <!-- 簡單搜尋邏輯 -->
    </el-form>
  </div>
</template>
```

## 🔧 組件API

### AdvancedFilterPanel

#### Props
- `loading` (Boolean): 載入狀態
- `currentFilters` (Object): 當前篩選條件

#### Events
- `filter-change`: 篩選條件變更時觸發
- `apply-filters`: 套用篩選時觸發
- `reset-filters`: 重置篩選時觸發

### DateRangeSelector

#### Props
- `modelValue` (Object): 日期範圍對象
  ```javascript
  {
    type: 'all|today|week|month|year|custom',
    startDate: String|null,
    endDate: String|null
  }
  ```

#### Events
- `update:modelValue`: 雙向綁定更新
- `change`: 日期範圍變更時觸發

### FilterTags

#### Props
- `filters` (Array): 活躍篩選條件陣列
- `showStats` (Boolean): 是否顯示統計信息

#### Events
- `remove`: 移除特定篩選條件
- `clear`: 清除所有篩選條件

### FilterPresets

#### Props
- `currentFilters` (Object): 當前篩選條件

#### Events
- `load`: 載入預設值時觸發
- `save`: 儲存預設值時觸發

## 🔄 useAdvancedFilter 組合式函數

### 返回值

```javascript
const {
  // 狀態
  isLoading,           // 載入狀態
  filters,             // 篩選條件
  searchResults,       // 搜尋結果
  pagination,          // 分頁信息

  // 計算屬性
  hasActiveFilters,    // 是否有活躍篩選
  activeFilterCount,   // 活躍篩選數量
  activeFilters,       // 活躍篩選列表

  // 方法
  applyFilters,        // 套用篩選
  resetFilters,        // 重置篩選
  removeFilter,        // 移除單個篩選
  performSearch,       // 執行搜尋
  handlePageChange,    // 分頁變更
  handleSizeChange,    // 頁面大小變更
  loadPreset,          // 載入預設值

  // 工具方法
  validateFilters,     // 驗證篩選條件
  saveFiltersToStorage,    // 儲存到localStorage
  loadFiltersFromStorage,  // 從localStorage載入
  formatCurrency,      // 格式化貨幣
  getDateRangeLabel    // 獲取日期範圍標籤
} = useAdvancedFilter()
```

### 篩選條件結構

```javascript
const filters = {
  dateRange: {
    type: 'all',          // 日期類型
    startDate: null,      // 開始日期
    endDate: null         // 結束日期
  },
  gameResults: [],        // 遊戲結果陣列
  tableTypes: [],         // 桌台類型陣列
  playerRange: [2, 10],   // 玩家數量範圍
  durationRange: [1, 120], // 遊戲時長範圍（分鐘）
  potRange: [0, 10000],   // 底池範圍
  handCountRange: [1, 50], // 手牌數量範圍
  orderBy: 'createTime_desc', // 排序方式
  excludeIncomplete: false // 排除未完成遊戲
}
```

## 📱 響應式設計

系統完全支援響應式設計，在不同設備上提供最佳體驗：

### 桌面端 (≥1200px)
- 完整的篩選面板佈局
- 多列表單排列
- 完整的操作按鈕

### 平板端 (768px - 1199px)
- 調整的列寬度
- 優化的間距

### 手機端 (<768px)
- 垂直堆疊佈局
- 全寬按鈕
- 簡化的篩選面板
- 可滑動的表格和分頁

## 🎨 樣式自訂

所有組件都提供了完整的CSS變數支援，可以輕鬆自訂主題：

```css
/* 主要顏色 */
:root {
  --filter-primary-color: #409eff;
  --filter-success-color: #67c23a;
  --filter-warning-color: #e6a23c;
  --filter-danger-color: #f56c6c;
}

/* 間距 */
:root {
  --filter-padding: 20px;
  --filter-margin: 10px;
  --filter-border-radius: 6px;
}
```

## 🔌 API 整合

系統設計為與後端API無縫整合。在 `useAdvancedFilter.js` 中，將 `mockApiSearch` 函數替換為實際的API調用：

```javascript
// 替換模擬API為實際API調用
const performSearch = async () => {
  const params = buildApiParams()

  try {
    const response = await fetch('/api/games/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    })

    const data = await response.json()
    searchResults.value = data.results
    pagination.total = data.total
  } catch (error) {
    console.error('API 調用失敗:', error)
  }
}
```

## 🧪 測試

使用 `FilterSystemDemo.vue` 組件來測試所有功能：

1. 日期範圍選擇
2. 多選篩選器
3. 範圍滑桿
4. 篩選標籤管理
5. 預設值儲存和載入
6. 響應式佈局

## 📋 待辦事項

- [ ] 添加更多篩選選項（如特定玩家篩選）
- [ ] 實現篩選條件的匯出/匯入功能
- [ ] 添加篩選歷史記錄
- [ ] 優化大數據集的篩選效能
- [ ] 添加篩選條件的視覺化圖表

## 🤝 貢獻

歡迎提交Issue和Pull Request來改善此篩選系統。

## 📄 授權

此項目使用 MIT 授權條款。