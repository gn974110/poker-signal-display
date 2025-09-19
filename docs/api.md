# API 文檔 (API Documentation)

## 概述 (Overview)

德州撲克信號顯示系統的 RESTful API 文檔。本 API 提供撲克信號的 CRUD 操作功能。

Base URL: `http://localhost:8000`

## 認證 (Authentication)

目前版本不需要認證。未來版本將支援 JWT Token 認證。

## 回應格式 (Response Format)

所有 API 回應都使用 JSON 格式：

### 成功回應 (Success Response)
```json
{
  "success": true,
  "data": {
    // 實際數據
  },
  "message": "操作成功"
}
```

### 錯誤回應 (Error Response)
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "錯誤描述",
    "details": "詳細錯誤信息"
  }
}
```

## 端點 (Endpoints)

### 健康檢查 (Health Check)

#### GET /health
檢查服務健康狀態

**回應範例:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 3600,
  "version": "1.0.0"
}
```

### 撲克信號 (Poker Signals)

#### GET /api/signals
獲取所有撲克信號列表

**查詢參數:**
- `page` (可選): 頁碼，預設為 1
- `limit` (可選): 每頁數量，預設為 10
- `status` (可選): 篩選狀態 (`active` | `inactive`)

**回應範例:**
```json
{
  "success": true,
  "data": {
    "signals": [
      {
        "id": 1,
        "name": "強勢下注",
        "description": "手牌強度很高時的下注信號",
        "status": "active",
        "created_at": "2024-01-01T00:00:00.000Z",
        "updated_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 5,
      "total_count": 50,
      "limit": 10
    }
  }
}
```

#### GET /api/signals/:id
根據 ID 獲取特定撲克信號

**路徑參數:**
- `id`: 信號 ID (整數)

**回應範例:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "強勢下注",
    "description": "手牌強度很高時的下注信號",
    "status": "active",
    "created_at": "2024-01-01T00:00:00.000Z",
    "updated_at": "2024-01-01T00:00:00.000Z"
  }
}
```

#### POST /api/signals
創建新的撲克信號

**請求體:**
```json
{
  "name": "信號名稱",
  "description": "信號描述",
  "status": "active"
}
```

**驗證規則:**
- `name`: 必填，1-255 字符
- `description`: 可選，最多 1000 字符
- `status`: 可選，預設為 `active`，可選值: `active` | `inactive`

**回應範例:**
```json
{
  "success": true,
  "data": {
    "id": 2,
    "name": "信號名稱",
    "description": "信號描述",
    "status": "active",
    "created_at": "2024-01-01T00:00:00.000Z",
    "updated_at": "2024-01-01T00:00:00.000Z"
  },
  "message": "信號創建成功"
}
```

#### PUT /api/signals/:id
更新撲克信號

**路徑參數:**
- `id`: 信號 ID (整數)

**請求體:**
```json
{
  "name": "更新的信號名稱",
  "description": "更新的信號描述",
  "status": "inactive"
}
```

**驗證規則:**
- `name`: 可選，1-255 字符
- `description`: 可選，最多 1000 字符
- `status`: 可選，可選值: `active` | `inactive`

**回應範例:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "更新的信號名稱",
    "description": "更新的信號描述",
    "status": "inactive",
    "created_at": "2024-01-01T00:00:00.000Z",
    "updated_at": "2024-01-01T01:00:00.000Z"
  },
  "message": "信號更新成功"
}
```

#### DELETE /api/signals/:id
刪除撲克信號

**路徑參數:**
- `id`: 信號 ID (整數)

**回應範例:**
```json
{
  "success": true,
  "message": "信號刪除成功"
}
```

## 錯誤代碼 (Error Codes)

| 代碼 | HTTP 狀態 | 描述 |
|------|-----------|------|
| `VALIDATION_ERROR` | 400 | 請求數據驗證失敗 |
| `NOT_FOUND` | 404 | 找不到請求的資源 |
| `DUPLICATE_ENTRY` | 409 | 數據重複衝突 |
| `INTERNAL_ERROR` | 500 | 服務器內部錯誤 |
| `DATABASE_ERROR` | 500 | 數據庫操作錯誤 |

## 狀態代碼 (Status Codes)

- `200`: 成功
- `201`: 創建成功
- `400`: 請求錯誤
- `404`: 找不到資源
- `409`: 數據衝突
- `500`: 服務器錯誤

## 限制 (Rate Limiting)

目前沒有限制，未來版本將實施：
- 每個 IP 每分鐘最多 100 個請求
- 每個 IP 每小時最多 1000 個請求

## 範例使用 (Example Usage)

### 使用 curl

```bash
# 獲取所有信號
curl -X GET http://localhost:8000/api/signals

# 獲取特定信號
curl -X GET http://localhost:8000/api/signals/1

# 創建新信號
curl -X POST http://localhost:8000/api/signals \
  -H "Content-Type: application/json" \
  -d '{"name":"新信號","description":"描述"}'

# 更新信號
curl -X PUT http://localhost:8000/api/signals/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"更新的信號"}'

# 刪除信號
curl -X DELETE http://localhost:8000/api/signals/1
```

### 使用 JavaScript (Axios)

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000'
});

// 獲取所有信號
const signals = await api.get('/api/signals');

// 創建新信號
const newSignal = await api.post('/api/signals', {
  name: '新信號',
  description: '信號描述'
});

// 更新信號
const updatedSignal = await api.put('/api/signals/1', {
  name: '更新的信號'
});

// 刪除信號
await api.delete('/api/signals/1');
```

## 版本歷史 (Version History)

### v1.0.0 (目前版本)
- 基本的 CRUD 操作
- 信號狀態管理
- 健康檢查端點

### 未來計劃 (Future Plans)
- v1.1.0: JWT 認證
- v1.2.0: 分類管理
- v1.3.0: 實時更新 (WebSocket)
- v2.0.0: 用戶管理系統