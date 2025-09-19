// 德州撲克信號顯示系統 - 後端 API 服務
// 主要應用程式入口點

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

// 引入路由模組
const routes = require('./routes');

// 建立 Express 應用程式
const app = express();
const PORT = process.env.PORT || 8000;

// 安全性中間件
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS 設定 - 允許前端通訊
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// 請求日誌記錄
app.use(morgan('combined'));

// 解析 JSON 請求體
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 主要路由處理
app.use('/api', routes);

// 根路徑健康檢查
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: '德州撲克信號顯示系統 API 服務運行中',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// 健康檢查端點
app.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'healthy',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        memory: process.memoryUsage(),
        version: process.version
    });
});

// 404 錯誤處理
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: `找不到請求的路徑: ${req.originalUrl}`,
        error: 'Not Found'
    });
});

// 全域錯誤處理中間件
app.use((err, req, res, next) => {
    console.error('伺服器錯誤:', err.stack);

    res.status(err.status || 500).json({
        success: false,
        message: process.env.NODE_ENV === 'production'
            ? '伺服器內部錯誤'
            : err.message,
        error: process.env.NODE_ENV === 'production'
            ? 'Internal Server Error'
            : err.stack
    });
});

// 啟動伺服器
const server = app.listen(PORT, () => {
    console.log(`🚀 伺服器運行在 http://localhost:${PORT}`);
    console.log(`📝 環境: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 API 端點: http://localhost:${PORT}/api`);
    console.log(`❤️  健康檢查: http://localhost:${PORT}/health`);
});

// 優雅關閉處理
process.on('SIGTERM', () => {
    console.log('📥 收到 SIGTERM，開始優雅關閉...');
    server.close(() => {
        console.log('👋 伺服器已安全關閉');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('📥 收到 SIGINT，開始優雅關閉...');
    server.close(() => {
        console.log('👋 伺服器已安全關閉');
        process.exit(0);
    });
});

module.exports = app;