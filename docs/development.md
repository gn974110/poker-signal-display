# 開發指南 (Development Guide)

## 概述 (Overview)

本文檔提供德州撲克信號顯示系統的完整開發指南，包括環境設置、開發流程、架構說明和最佳實踐。

## 技術架構 (Technical Architecture)

### 整體架構 (Overall Architecture)

```
┌─────────────────────────────────────────────────────────────┐
│                    前端層 (Frontend Layer)                   │
│                     Vue.js 3 + Vite                        │
│                      Port: 3000                            │
└─────────────────────┬───────────────────────────────────────┘
                      │ HTTP/HTTPS
                      │ RESTful API
┌─────────────────────▼───────────────────────────────────────┐
│                    後端層 (Backend Layer)                    │
│                   Node.js + Express                        │
│                      Port: 8000                            │
└─────────────────────┬───────────────────────────────────────┘
                      │ MySQL Protocol
                      │ TCP/IP
┌─────────────────────▼───────────────────────────────────────┐
│                   數據層 (Data Layer)                       │
│                     MySQL 8.0                              │
│                      Port: 3306                            │
└─────────────────────────────────────────────────────────────┘
```

### 技術選型 (Technology Stack)

#### 前端 (Frontend)
- **Vue.js 3.4+**: 使用 Composition API 進行組件開發
- **Vite**: 快速的建構工具和開發服務器
- **Element Plus**: 企業級 UI 組件庫
- **Pinia**: 輕量級狀態管理
- **Vue Router**: 前端路由管理
- **Axios**: HTTP 客戶端

#### 後端 (Backend)
- **Node.js 18+**: JavaScript 運行環境
- **Express.js**: Web 應用框架
- **MySQL 8.0**: 關係型數據庫
- **Joi**: 數據驗證
- **Helmet**: 安全中間件
- **Morgan**: 日誌中間件
- **CORS**: 跨域資源共享

#### 開發工具 (Development Tools)
- **Docker**: 容器化部署
- **Docker Compose**: 多容器編排
- **ESLint**: 代碼檢查
- **Prettier**: 代碼格式化
- **Jest**: 測試框架

## 環境設置 (Environment Setup)

### 系統要求 (System Requirements)

- **Node.js**: >= 18.0.0
- **npm**: >= 9.0.0
- **Docker**: >= 20.0.0
- **Docker Compose**: >= 2.0.0
- **MySQL**: >= 8.0 (如果本地開發)

### 本地開發環境 (Local Development)

#### 1. 克隆代碼庫
```bash
git clone https://github.com/gn974110/poker-signal-display.git
cd poker-signal-display
```

#### 2. 安裝依賴
```bash
# 安裝工作區依賴
npm install

# 安裝所有服務依賴
npm run install:all
```

#### 3. 環境變數配置
```bash
# 複製環境變數模板
cp .env.example .env
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env

# 編輯環境變數文件
vim .env
```

#### 4. 啟動開發服務

**方式一：使用 Docker (推薦)**
```bash
# 啟動所有服務
npm run docker:up

# 帶重新建構
npm run docker:up:build
```

**方式二：本地開發**
```bash
# 啟動數據庫
docker-compose up mysql

# 啟動前後端服務
npm run dev
```

### Docker 開發環境 (Docker Development)

#### 服務配置
- **frontend**: Vue.js 開發服務器 (port 3000)
- **backend**: Node.js Express 服務器 (port 8000)
- **mysql**: MySQL 數據庫服務器 (port 3306)

#### 常用命令
```bash
# 啟動服務
docker-compose up

# 後台運行
docker-compose up -d

# 重新建構並啟動
docker-compose up --build

# 停止服務
docker-compose down

# 檢視日誌
docker-compose logs -f [service_name]

# 進入容器
docker-compose exec [service_name] bash
```

## 項目結構 (Project Structure)

```
poker-signal-display/
├── frontend/                   # Vue.js 前端應用
│   ├── src/
│   │   ├── components/        # Vue 組件
│   │   ├── views/            # 頁面組件
│   │   ├── router/           # 路由配置
│   │   ├── stores/           # Pinia 狀態管理
│   │   ├── utils/            # 工具函數
│   │   ├── assets/           # 靜態資源
│   │   └── main.js           # 應用入口
│   ├── public/               # 公共文件
│   ├── Dockerfile            # 前端容器配置
│   └── package.json          # 前端依賴
├── backend/                   # Node.js 後端應用
│   ├── src/
│   │   ├── controllers/      # 控制器
│   │   ├── models/           # 數據模型
│   │   ├── routes/           # 路由定義
│   │   ├── middleware/       # 中間件
│   │   ├── config/           # 配置文件
│   │   ├── utils/            # 工具函數
│   │   └── app.js            # 應用入口
│   ├── tests/                # 測試文件
│   ├── Dockerfile            # 後端容器配置
│   └── package.json          # 後端依賴
├── docs/                     # 項目文檔
│   ├── api.md               # API 文檔
│   └── development.md       # 開發指南
├── docker/                   # Docker 配置
│   └── mysql/               # MySQL 配置
├── .claude/                  # Claude 配置
├── docker-compose.yml        # 容器編排配置
├── package.json             # 工作區配置
├── .env.example             # 環境變數模板
├── .gitignore               # Git 忽略文件
└── README.md                # 項目說明
```

## 開發流程 (Development Workflow)

### 功能開發流程

#### 1. 創建功能分支
```bash
git checkout -b feature/功能名稱
```

#### 2. 開發步驟
1. **後端開發**:
   - 創建數據模型 (`backend/src/models/`)
   - 實現控制器邏輯 (`backend/src/controllers/`)
   - 定義路由 (`backend/src/routes/`)
   - 編寫測試 (`backend/tests/`)

2. **前端開發**:
   - 創建頁面組件 (`frontend/src/views/`)
   - 實現業務組件 (`frontend/src/components/`)
   - 配置路由 (`frontend/src/router/`)
   - 實現狀態管理 (`frontend/src/stores/`)

#### 3. 測試驗證
```bash
# 後端測試
npm run test:backend

# 前端測試
npm run test:frontend

# 端到端測試
npm run health
```

#### 4. 代碼檢查
```bash
# 代碼格式化
npm run format

# 代碼檢查
npm run lint
```

#### 5. 提交代碼
```bash
git add .
git commit -m "feat: 添加新功能"
git push origin feature/功能名稱
```

### Git 提交規範

採用 [Conventional Commits](https://www.conventionalcommits.org/) 規範：

```bash
<類型>[可選範圍]: <描述>

[可選正文]

[可選註腳]
```

**提交類型:**
- `feat`: 新功能
- `fix`: 錯誤修復
- `docs`: 文檔更新
- `style`: 代碼格式化
- `refactor`: 代碼重構
- `test`: 測試相關
- `chore`: 構建過程或輔助工具的變動

**範例:**
```bash
git commit -m "feat: 添加撲克信號顯示功能"
git commit -m "fix: 修復數據庫連接問題"
git commit -m "docs: 更新 API 文檔"
```

## 代碼規範 (Code Standards)

### JavaScript/TypeScript 規範

#### 命名規範
- **變數和函數**: camelCase (`userName`, `getUserData`)
- **常量**: UPPER_SNAKE_CASE (`API_BASE_URL`, `MAX_RETRY_COUNT`)
- **類**: PascalCase (`UserModel`, `SignalController`)
- **文件名**: kebab-case (`user-model.js`, `signal-controller.js`)

#### 代碼風格
```javascript
// 函數定義
const getUserSignals = async (userId) => {
  try {
    const signals = await Signal.findByUserId(userId);
    return signals;
  } catch (error) {
    logger.error('獲取用戶信號失敗:', error);
    throw error;
  }
};

// 對象解構
const { name, description, status } = signal;

// 箭頭函數
const isActive = (signal) => signal.status === 'active';

// Promise 處理
const signals = await Promise.all([
  getActiveSignals(),
  getInactiveSignals()
]);
```

### Vue.js 組件規範

#### 組件命名
- **組件文件**: PascalCase (`SignalDisplay.vue`, `UserProfile.vue`)
- **組件使用**: kebab-case (`<signal-display>`, `<user-profile>`)

#### 組件結構
```vue
<template>
  <div class="signal-display">
    <h1>{{ title }}</h1>
    <signal-list :signals="signals" @update="handleUpdate" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useSignalStore } from '@/stores/signal';
import SignalList from '@/components/SignalList.vue';

// Props
const props = defineProps({
  title: {
    type: String,
    required: true
  }
});

// State
const signalStore = useSignalStore();
const signals = computed(() => signalStore.signals);

// Methods
const handleUpdate = async () => {
  await signalStore.fetchSignals();
};

// Lifecycle
onMounted(() => {
  signalStore.fetchSignals();
});
</script>

<style scoped>
.signal-display {
  padding: 20px;
}
</style>
```

### API 設計規範

#### RESTful URL 設計
```
GET    /api/signals          # 獲取信號列表
GET    /api/signals/:id      # 獲取特定信號
POST   /api/signals          # 創建新信號
PUT    /api/signals/:id      # 更新信號
DELETE /api/signals/:id      # 刪除信號
```

#### 回應格式
```javascript
// 成功回應
{
  "success": true,
  "data": { /* 實際數據 */ },
  "message": "操作成功"
}

// 錯誤回應
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "參數驗證失敗",
    "details": { /* 詳細錯誤信息 */ }
  }
}
```

## 測試策略 (Testing Strategy)

### 測試層級

#### 單元測試 (Unit Tests)
- **後端**: 測試控制器、模型、工具函數
- **前端**: 測試組件、工具函數、狀態管理

#### 整合測試 (Integration Tests)
- **API 測試**: 測試 API 端點的完整流程
- **數據庫測試**: 測試數據庫操作

#### 端到端測試 (E2E Tests)
- **用戶流程**: 測試完整的用戶操作流程

### 測試實踐

#### 後端測試範例
```javascript
// backend/tests/controllers/signal.test.js
describe('Signal Controller', () => {
  test('應該成功獲取信號列表', async () => {
    const response = await request(app)
      .get('/api/signals')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data.signals)).toBe(true);
  });
});
```

#### 前端測試範例
```javascript
// frontend/tests/components/SignalDisplay.test.js
import { mount } from '@vue/test-utils';
import SignalDisplay from '@/components/SignalDisplay.vue';

describe('SignalDisplay', () => {
  test('應該正確渲染信號列表', () => {
    const wrapper = mount(SignalDisplay, {
      props: {
        signals: [
          { id: 1, name: '測試信號', status: 'active' }
        ]
      }
    });

    expect(wrapper.text()).toContain('測試信號');
  });
});
```

## 性能優化 (Performance Optimization)

### 前端優化

#### 代碼分割
```javascript
// 路由懶加載
const SignalDisplay = () => import('@/views/SignalDisplay.vue');

// 組件懶加載
const LazyComponent = defineAsyncComponent(() =>
  import('@/components/HeavyComponent.vue')
);
```

#### 緩存策略
```javascript
// HTTP 緩存
const api = axios.create({
  baseURL: process.env.VITE_API_BASE_URL,
  timeout: 10000,
  headers: {
    'Cache-Control': 'max-age=300'
  }
});

// 組件緩存
<keep-alive>
  <component :is="currentComponent" />
</keep-alive>
```

### 後端優化

#### 數據庫優化
```sql
-- 添加索引
CREATE INDEX idx_signals_status ON signals(status);
CREATE INDEX idx_signals_created_at ON signals(created_at);

-- 查詢優化
SELECT * FROM signals
WHERE status = 'active'
ORDER BY created_at DESC
LIMIT 10;
```

#### 緩存實現
```javascript
// Redis 緩存 (未來實現)
const redis = require('redis');
const client = redis.createClient();

const getSignalsWithCache = async () => {
  const cacheKey = 'signals:active';
  const cached = await client.get(cacheKey);

  if (cached) {
    return JSON.parse(cached);
  }

  const signals = await Signal.findActive();
  await client.setex(cacheKey, 300, JSON.stringify(signals));
  return signals;
};
```

## 部署指南 (Deployment Guide)

### 生產環境部署

#### Docker 部署
```bash
# 構建生產映像
docker-compose -f docker-compose.prod.yml build

# 啟動生產服務
docker-compose -f docker-compose.prod.yml up -d

# 檢查服務狀態
docker-compose ps
```

#### 環境變數配置
```bash
# 生產環境變數
NODE_ENV=production
DB_HOST=your-db-host
DB_PASSWORD=your-secure-password
API_BASE_URL=https://your-domain.com
```

### 監控和日誌

#### 健康檢查
```bash
# 檢查服務健康狀態
curl -f http://localhost:8000/health

# 監控腳本
npm run health
```

#### 日誌管理
```bash
# 查看所有日誌
docker-compose logs

# 查看特定服務日誌
docker-compose logs backend

# 實時日誌
docker-compose logs -f
```

## 故障排除 (Troubleshooting)

### 常見問題

#### 1. 端口衝突
```bash
# 檢查端口占用
lsof -i :3000
lsof -i :8000
lsof -i :3306

# 殺死進程
kill -9 PID
```

#### 2. 數據庫連接失敗
```bash
# 檢查 MySQL 服務
docker-compose ps mysql

# 重啟數據庫服務
docker-compose restart mysql

# 檢查數據庫日誌
docker-compose logs mysql
```

#### 3. 前端構建失敗
```bash
# 清理緩存
npm run clean:frontend

# 重新安裝依賴
cd frontend && rm -rf node_modules && npm install

# 檢查 Node.js 版本
node --version
```

#### 4. CORS 錯誤
檢查後端 CORS 配置:
```javascript
// backend/src/app.js
app.use(cors({
  origin: ['http://localhost:3000', 'https://your-domain.com'],
  credentials: true
}));
```

### 調試技巧

#### 後端調試
```bash
# 開啟調試模式
DEBUG=app:* npm run dev

# 使用 Node.js 調試器
node --inspect src/app.js
```

#### 前端調試
```bash
# Vue DevTools
# 安裝瀏覽器擴展

# 控制台調試
console.log('Debug info:', data);

# 網絡請求調試
// 在瀏覽器開發者工具的 Network 標籤中查看
```

## 貢獻指南 (Contributing)

### 開發流程
1. Fork 項目
2. 創建功能分支
3. 提交更改
4. 創建 Pull Request
5. 代碼審查
6. 合併到主分支

### 代碼審查標準
- 代碼符合規範
- 測試覆蓋率 > 80%
- 文檔更新完整
- 性能影響評估

---

**版本**: v1.0.0
**最後更新**: 2024年1月
**維護者**: Development Team