---
name: poker-signal-display
status: in-progress
created: 2025-09-18T04:50:49Z
progress: 37%
prd: .claude/prds/poker-signal-display.md
github: https://github.com/gn974110/poker-signal-display/issues/1
last_sync: 2025-09-19T02:59:14Z---

# Epic: poker-signal-display

## Overview
實作一個簡潔的單頁面應用（SPA），使用Vue.js前端直接連接MySQL資料庫，提供牌局信號查詢、歷史瀏覽和基本統計功能。採用最小化架構設計，避免過度工程化，專注於核心功能實現。

## Architecture Decisions

### 技術棧選擇
- **前端框架**: Vue.js 3 + Element Plus UI組件庫 (中文友好，快速開發)
- **後端架構**: Node.js + Express (輕量，JavaScript一致性)
- **資料庫**: MySQL (已確定，直接連接)
- **狀態管理**: Pinia (Vue 3官方推薦)
- **部署方式**: Docker容器化 (簡化部署和環境管理)

### 設計原則
- **簡化優先**: 單一資料庫查詢，避免複雜的微服務架構
- **功能聚合**: 將相關功能組合到最少的API端點
- **資料直讀**: 前端直接透過API查詢MySQL，無需快取層
- **響應式設計**: 支援桌面為主，平板其次

## Technical Approach

### Frontend Components
**核心頁面結構 (基於scanner schema):**
- **主要布局**: `Layout.vue` (頂部導航 + 側邊欄 + 內容區)
- **回合搜尋**: `RoundSearch.vue` (round_id搜尋框 + 快速過濾)
- **回合詳情**: `RoundDetail.vue` (狀態序列 + 百家樂結果 + API監控)
- **歷史列表**: `RoundHistory.vue` (分頁表格 + 多維度過濾器)
- **統計面板**: `StatsPanel.vue` (基本統計 + 圖表分析)

**專業組件:**
- **StateTimeline.vue**: 狀態序列時間軸 (S->P->D->I->G)
- **BaccaratResult.vue**: 百家樂結果顯示 (牌面 + 點數)
- **ApiMonitor.vue**: API交互監控面板

**狀態管理策略:**
- **全域狀態**: 篩選條件、商戶賭廳選項、使用者偏好
- **區域狀態**: 各組件內部的表單狀態和UI狀態
- **快取策略**: 統計數據短期快取(5分鐘)、商戶賭廳列表快取

### Backend Services
**API端點設計 (基於scanner tables):**
```
GET /api/rounds/:roundId        # 取得特定回合詳情
GET /api/rounds                 # 取得回合列表 (支援多維度篩選)
GET /api/rounds/:roundId/states # 取得狀態歷程
GET /api/rounds/:roundId/monitor # 取得API監控數據
GET /api/stats                  # 取得統計概覽
GET /api/result-types          # 取得結果類型 (Banker Win/Player Win/Tie)
```

**資料模型 (對應scanner tables):**
- **Round**: round_id、時間、結果類型、異常狀態 (scanner_game_log)
- **State**: 狀態序列、推送狀態 (scanner_game_state_history)
- **Result**: 百家樂牌面、點數 (scanner_game_result)
- **Monitor**: API交互、延遲、錯誤 (scanner_api_monitor)
- **Shoe**: 牌靴統計 (scanner_card_shoe)

### Infrastructure
**部署架構:**
- **容器化**: Docker Compose (前端 + 後端 + MySQL)
- **網路配置**: 內部網路，僅開放必要端口
- **檔案結構**: 前端靜態檔案由Express託管
- **環境配置**: .env檔案管理資料庫連線和應用設定

## Implementation Strategy

### 開發階段
**階段一 (核心功能 - 2週):**
- Scanner資料庫連接和基本API
- Round ID搜尋和詳情顯示
- 狀態歷程和百家樂結果展示
- 簡單的歷史列表

**階段二 (進階功能 - 1週):**
- 多維度篩選 (時間、結果、商戶、異常狀態)
- API監控面板
- 統計圖表和視覺化
- 分頁和排序功能

**階段三 (優化完善 - 1週):**
- UI/UX優化
- 錯誤處理完善
- 效能調優和測試

### 風險緩解
- **資料庫Schema依賴**: 開發前先確認資料結構
- **效能考量**: 實作查詢優化和適當的索引
- **錯誤處理**: 完整的前後端錯誤處理機制

### 測試策略
- **API測試**: 使用Postman或Jest進行端點測試
- **前端測試**: Vue Test Utils進行組件測試
- **整合測試**: 端到端功能驗證

## Task Breakdown
實作任務分為8個具體任務，著重於最小可行產品:

- [ ] **[PSS-001](PSS-001.md)**: 專案環境設置和Docker配置 (8小時)
- [ ] **[PSS-002](PSS-002.md)**: MySQL資料庫集成和資料模型 (12小時)
- [ ] **[PSS-003](PSS-003.md)**: 核心後端API端點實作 (16小時)
- [ ] **[PSS-004](PSS-004.md)**: Vue.js前端基礎架構建置 (10小時)
- [ ] **[PSS-005](PSS-005.md)**: 核心UI組件開發 (20小時)
- [ ] **[PSS-006](PSS-006.md)**: 過濾和統計功能實作 (14小時)
- [ ] **[PSS-007](PSS-007.md)**: 前後端整合和系統優化 (12小時)
- [ ] **[PSS-008](PSS-008.md)**: 部署配置和文檔完善 (8小時)

**總預估時間**: 100小時 (約2.5週全職開發)

## Dependencies

### 外部依賴
- **MySQL資料庫**: 需要確認資料庫schema和存取權限
- **部署環境**: 需要Docker支援的伺服器環境
- **網路環境**: 內部網路連通性

### 技術依賴
- **Node.js環境**: v16+版本支援
- **MySQL驅動**: mysql2套件用於資料庫連接
- **前端建置工具**: Vite用於快速開發和建置

### 內部依賴
- **資料格式確認**: 牌局信號和結果的資料結構
- **業務規則**: 結果類型分類和統計邏輯
- **UI設計規範**: 內部風格指南(如有)

## Success Criteria (Technical)

### 效能指標
- **API回應時間**: < 500ms (單局查詢), < 1s (列表查詢)
- **頁面載入時間**: 首次載入 < 3s, 後續操作 < 1s
- **資料庫查詢**: 優化索引，查詢時間 < 100ms
- **並發支援**: 2個使用者同時操作無效能降級

### 品質標準
- **程式碼覆蓋率**: API端點100%測試覆蓋
- **錯誤處理**: 所有API端點有適當的錯誤回應
- **資料驗證**: 輸入參數完整驗證和清理
- **響應式設計**: 桌面和平板裝置正常顯示

### 功能驗收
- **搜尋功能**: 局號精確匹配，錯誤輸入友好提示
- **過濾功能**: 日期和結果類型組合過濾正常運作
- **統計準確性**: 統計數據與資料庫100%一致
- **分頁效能**: 大量資料分頁載入順暢

## Estimated Effort

### 整體時程
- **總開發時間**: 2.5週 (100小時) - 已優化任務分解
- **關鍵路徑**: PSS-001 → PSS-002 → PSS-003 → PSS-005 → PSS-007
- **並行開發**: PSS-004可與PSS-002、PSS-003同步進行

### 資源需求
- **開發人員**: 1名全端開發者
- **設計資源**: 基本UI設計 (可使用Element Plus預設樣式)
- **測試資源**: 開發者自測 + 使用者驗收測試

### 風險預估
- **高風險項目**: 資料庫schema變更 (+1週)
- **中風險項目**: 效能優化需求 (+3天)
- **低風險項目**: UI調整和小功能變更 (+1-2天)

---

*此Epic專注於快速交付可用的MVP版本，避免過度設計，後續可根據使用回饋進行迭代改進。*
