# 撲克信號顯示系統 - 前端

Vue.js 3 前端應用程序，用於顯示和分析撲克牌掃描信號數據。

## 功能特色

### 核心組件

1. **GameSearch.vue** - 遊戲搜尋組件
   - 局號搜尋與驗證
   - 日期範圍篩選
   - 遊戲結果類型篩選
   - 分頁和排序功能

2. **CardDisplay.vue** - 卡牌顯示組件
   - 真實撲克牌視覺效果
   - 支援單張和多張卡牌
   - 多種佈局模式
   - 百家樂計分規則

3. **SignalTimeline.vue** - 信號時間軸組件
   - 遊戲狀態時間軸
   - 垂直/水平顯示模式
   - 詳細的狀態描述
   - 自動刷新功能

4. **GameResult.vue** - 遊戲結果組件
   - 莊家/閒家對比顯示
   - 獲勝方高亮
   - 詳細統計信息
   - 時間分析

5. **GameDetails.vue** - 遊戲詳情整合組件
   - 整合所有子組件
   - 分頁/整合顯示模式
   - 最近查看記錄
   - 連接狀態監控

## 技術棧

- **Vue.js 3** - 使用 Composition API
- **Element Plus** - UI 組件庫
- **Vite** - 建置工具
- **Vue Router 4** - 路由管理
- **Pinia** - 狀態管理（可選）
- **Axios** - HTTP 客戶端

## 快速開始

### 安裝依賴

```bash
cd frontend
npm install
```

### 開發模式

```bash
npm run dev
```

前端服務器將在 http://localhost:3000 啟動

### 建置生產版本

```bash
npm run build
```

### 預覽生產版本

```bash
npm run preview
```

## 項目結構

```
frontend/
├── public/                 # 靜態資源
├── src/
│   ├── components/         # Vue 組件
│   │   ├── GameSearch.vue
│   │   ├── CardDisplay.vue
│   │   ├── SignalTimeline.vue
│   │   ├── GameResult.vue
│   │   └── GameDetails.vue
│   ├── router/             # 路由配置
│   ├── stores/             # Pinia 狀態管理
│   ├── App.vue             # 根組件
│   └── main.js             # 入口文件
├── index.html              # HTML 模板
├── vite.config.js          # Vite 配置
└── package.json            # 項目配置
```

## API 集成

### 代理配置

開發環境下，Vite 自動將 `/api` 請求代理到後端服務器 (`http://localhost:3001`)。

### 後端 API 端點

組件已準備好集成以下 API 端點：

- `GET /api/rounds/:roundId` - 獲取遊戲詳情
- `GET /api/rounds` - 搜尋遊戲列表
- `GET /api/rounds/:roundId/states` - 獲取狀態時間軸
- `GET /api/rounds/:roundId/result` - 獲取遊戲結果
- `GET /api/stats` - 獲取統計數據

### 模擬數據

目前所有組件都使用模擬數據進行演示。要集成真實 API：

1. 替換組件中的 `mockApi*` 函數
2. 使用 Axios 調用真實後端端點
3. 更新錯誤處理邏輯

## 組件使用

### GameSearch 組件

```vue
<template>
  <GameSearch
    @game-selected="handleGameSelected"
    @search-results="handleSearchResults"
    :standalone="true"
  />
</template>
```

### CardDisplay 組件

```vue
<template>
  <CardDisplay
    :cards="[
      { suit: 'HEARTS', rank: '7' },
      { suit: 'SPADES', rank: 'K' }
    ]"
    layout="horizontal"
    :show-total="true"
    :card-size="80"
  />
</template>
```

### SignalTimeline 組件

```vue
<template>
  <SignalTimeline
    :round-id="'B240920001'"
    :show-stats="true"
    @state-selected="handleStateSelected"
    @timeline-updated="handleTimelineUpdated"
  />
</template>
```

### GameResult 組件

```vue
<template>
  <GameResult
    :round-id="'B240920001'"
    :auto-load="true"
    @result-loaded="handleResultLoaded"
    @view-timeline="viewTimeline"
  />
</template>
```

### GameDetails 組件

```vue
<template>
  <GameDetails
    :initial-round-id="'B240920001'"
    :show-back-button="true"
    @game-changed="handleGameChanged"
    @back="handleBack"
  />
</template>
```

## 響應式設計

所有組件都支援響應式設計：

- **桌面端** (>768px): 完整功能顯示
- **移動端** (≤768px): 優化的觸摸界面

### 移動端優化

- 堆疊式佈局
- 觸摸友好的按鈕尺寸
- 滑動和觸摸手勢支援
- 優化的字體大小

## 主題和樣式

### Element Plus 主題

項目使用 Element Plus 默認主題，支援：

- 亮色主題
- 暗色主題（已準備）
- 自定義主題色彩

### 自定義樣式

- 撲克牌真實視覺效果
- 動畫和過渡效果
- 響應式斷點
- 可訪問性支援

## 開發指南

### 添加新組件

1. 在 `src/components/` 創建組件文件
2. 使用 Composition API
3. 遵循現有的樣式規範
4. 添加適當的 props 和 emits
5. 確保響應式支援

### 狀態管理

如需復雜狀態管理，可使用 Pinia：

```javascript
// stores/gameStore.js
import { defineStore } from 'pinia'

export const useGameStore = defineStore('game', {
  state: () => ({
    currentGame: null,
    searchResults: []
  }),
  actions: {
    setCurrentGame(game) {
      this.currentGame = game
    }
  }
})
```

### 錯誤處理

組件包含完整的錯誤處理：

- API 調用錯誤
- 驗證錯誤
- 網路連接錯誤
- 用戶友好的錯誤訊息

## 測試

### 組件測試

可以使用提供的測試頁面：`src/test-components.html`

### 單元測試

準備好集成測試框架：

```bash
npm install --save-dev @vue/test-utils vitest
```

## 部署

### 建置

```bash
npm run build
```

### 靜態部署

生成的 `dist/` 目錄可以部署到任何靜態文件服務器。

### 環境變量

創建 `.env` 文件：

```env
VITE_API_BASE_URL=http://localhost:3001
VITE_APP_TITLE=撲克信號顯示系統
```

## 瀏覽器支援

- Chrome/Edge 88+
- Firefox 85+
- Safari 14+
- 移動瀏覽器支援

## 貢獻指南

1. 遵循 Vue.js 3 最佳實踐
2. 使用 Element Plus 組件
3. 確保響應式設計
4. 添加適當的錯誤處理
5. 保持中文界面一致性

## 許可證

MIT License