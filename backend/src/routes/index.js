// API 路由模組 - 主要路由處理器
// 處理所有 /api/* 請求

const express = require('express');
const router = express.Router();

// API 版本資訊
router.get('/', (req, res) => {
    res.json({
        success: true,
        message: '德州撲克信號顯示系統 API',
        version: 'v1.0.0',
        endpoints: {
            health: '/api/health',
            players: '/api/players (待實作)',
            signals: '/api/signals (待實作)',
            games: '/api/games (待實作)'
        },
        documentation: '請參考 API 文檔瞭解詳細使用方法'
    });
});

// API 健康檢查
router.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'API 服務正常',
        timestamp: new Date().toISOString(),
        database: {
            connected: false, // Task #3 實作後會連接資料庫
            message: '資料庫連接將在 Task #3 中實作'
        }
    });
});

// 測試端點 - 驗證 CORS 和基本功能
router.get('/test', (req, res) => {
    res.json({
        success: true,
        message: '測試端點回應成功',
        data: {
            method: req.method,
            path: req.path,
            query: req.query,
            timestamp: new Date().toISOString(),
            userAgent: req.get('User-Agent')
        }
    });
});

// POST 測試端點
router.post('/test', (req, res) => {
    res.json({
        success: true,
        message: 'POST 請求測試成功',
        receivedData: req.body,
        timestamp: new Date().toISOString()
    });
});

// 預留的 API 路由結構 (將在後續任務中實作)

// 玩家相關路由 (Task #4 中實作)
router.use('/players', (req, res) => {
    res.status(501).json({
        success: false,
        message: '玩家相關 API 將在 Task #4 中實作',
        available_soon: true
    });
});

// 信號相關路由 (Task #5 中實作)
router.use('/signals', (req, res) => {
    res.status(501).json({
        success: false,
        message: '信號相關 API 將在 Task #5 中實作',
        available_soon: true
    });
});

// 遊戲相關路由 (Task #6 中實作)
router.use('/games', (req, res) => {
    res.status(501).json({
        success: false,
        message: '遊戲相關 API 將在 Task #6 中實作',
        available_soon: true
    });
});

module.exports = router;