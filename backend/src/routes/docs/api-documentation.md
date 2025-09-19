# API Documentation - Poker Signal Display System

This document provides comprehensive documentation for the Poker Signal Display API routes and endpoints.

## Table of Contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [Error Handling](#error-handling)
4. [Rate Limiting](#rate-limiting)
5. [Games API](#games-api)
6. [Monitoring API](#monitoring-api)
7. [Health Check API](#health-check-api)
8. [Data Models](#data-models)
9. [Examples](#examples)

## Overview

The Poker Signal Display API provides access to poker game data, monitoring information, and system health status. All endpoints return JSON responses with a consistent structure.

### Base URL
```
http://localhost:3000/api
```

### Response Format
All API responses follow this standard format:
```json
{
  "success": true|false,
  "data": {},
  "message": "Optional message",
  "error": "Error description (if success is false)",
  "meta": {}
}
```

## Authentication

Currently, the API does not require authentication. All endpoints are publicly accessible.

## Error Handling

The API uses standard HTTP status codes and returns detailed error information:

- `200` - Success
- `400` - Bad Request (validation errors)
- `404` - Not Found
- `500` - Internal Server Error
- `503` - Service Unavailable

### Error Response Format
```json
{
  "success": false,
  "error": "Error Type",
  "message": "Detailed error description",
  "meta": {
    "timestamp": "2024-01-01T00:00:00.000Z",
    "path": "/api/endpoint",
    "method": "GET"
  }
}
```

## Rate Limiting

Rate limiting is implemented to prevent abuse:
- Maximum 60 requests per minute per IP address
- Rate limit headers are included in responses
- Exceeded limits return HTTP 429

## Games API

### GET /api/games

Get a paginated list of games with filtering options.

#### Parameters
- `merchant_code` (string, optional) - Filter by merchant code
- `hall` (string, optional) - Filter by hall
- `table_no` (string, optional) - Filter by table number
- `result` (string, optional) - Filter by game result (`Banker Win`, `Player Win`, `Tie`)
- `has_error` (boolean, optional) - Filter by error status
- `startDate` (string, optional) - Start date (ISO 8601 format)
- `endDate` (string, optional) - End date (ISO 8601 format)
- `page` (number, optional, default: 1) - Page number
- `limit` (number, optional, default: 20, max: 100) - Items per page
- `sortBy` (string, optional, default: 'start_time') - Sort field
- `sortOrder` (string, optional, default: 'desc') - Sort order ('asc' or 'desc')

#### Response
```json
{
  "success": true,
  "data": [
    {
      "round_id": "ROUND123",
      "merchant_code": "MERCHANT1",
      "hall": "VIP",
      "table_no": "T001",
      "start_time": "2024-01-01T12:00:00.000Z",
      "end_time": "2024-01-01T12:02:30.000Z",
      "duration": 150,
      "has_error": false,
      "state_sequence": "S->P->D->I->G"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "stats": {
      "totalGames": 150,
      "avgDuration": 145,
      "errorRate": "2.67",
      "errorCount": 4
    }
  }
}
```

### GET /api/games/:roundId

Get complete game information by round ID.

#### Parameters
- `roundId` (string, required) - Game round ID

#### Response
```json
{
  "success": true,
  "data": {
    "gameLog": {
      "round_id": "ROUND123",
      "shoe_id": "SHOE001",
      "merchant_code": "MERCHANT1",
      "hall": "VIP",
      "table_no": "T001",
      "state_sequence": "S->P->D->I->G",
      "start_time": "2024-01-01T12:00:00.000Z",
      "end_time": "2024-01-01T12:02:30.000Z",
      "duration": 150,
      "has_error": false
    },
    "gameResult": {
      "round_id": "ROUND123",
      "result": "Banker Win",
      "banker_cards": ["7H", "2S"],
      "player_cards": ["6C", "AS"],
      "banker_points": 9,
      "player_points": 7
    },
    "stateHistory": [],
    "apiMonitorData": [],
    "performance": {
      "totalStates": 5,
      "totalApiCalls": 3,
      "avgApiLatency": 45,
      "hasErrors": false
    }
  }
}
```

### GET /api/games/:roundId/states

Get game state history for a specific round.

#### Parameters
- `roundId` (string, required) - Game round ID

#### Response
```json
{
  "success": true,
  "data": {
    "states": [
      {
        "round_id": "ROUND123",
        "sequence_no": 1,
        "status": "S",
        "status_message": "Game Started",
        "card_info": null,
        "push_attempted": false,
        "push_success": false,
        "created_at": "2024-01-01T12:00:00.000Z"
      }
    ],
    "analysis": {
      "transitions": [],
      "longestTransition": {},
      "stateDistribution": {},
      "anomalies": []
    },
    "summary": {
      "totalStates": 5,
      "duration": 150000,
      "stateSequence": "S->P->D->I->G",
      "hasErrors": false,
      "pushSuccessRate": "100.00"
    }
  }
}
```

### GET /api/games/stats

Get game statistics for dashboard and reporting.

#### Parameters
- `startDate` (string, optional) - Start date for statistics
- `endDate` (string, optional) - End date for statistics

#### Response
```json
{
  "success": true,
  "data": {
    "period": {
      "startDate": "2024-01-01T00:00:00.000Z",
      "endDate": "2024-01-08T00:00:00.000Z",
      "days": 7
    },
    "games": {
      "totalGames": 1450,
      "avgDuration": 142,
      "errorRate": "2.5",
      "avgLatency": 85
    },
    "results": {
      "bankerWins": 658,
      "playerWins": 643,
      "ties": 149
    },
    "shoes": {
      "totalShoes": 48,
      "avgGamesPerShoe": 30.2
    },
    "performance": {
      "avgGameDuration": 142,
      "errorRate": "2.5",
      "avgLatency": 85,
      "completionRate": "97.5"
    }
  }
}
```

### GET /api/games/results/types

Get all result types with statistics.

#### Parameters
- `merchant_code` (string, optional) - Filter by merchant code
- `hall` (string, optional) - Filter by hall
- `startDate` (string, optional) - Start date filter
- `endDate` (string, optional) - End date filter

#### Response
```json
{
  "success": true,
  "data": [
    {
      "result": "Banker Win",
      "count": 658,
      "percentage": "45.38",
      "expectedPercentage": 45.8
    },
    {
      "result": "Player Win",
      "count": 643,
      "percentage": "44.34",
      "expectedPercentage": 44.6
    },
    {
      "result": "Tie",
      "count": 149,
      "percentage": "10.28",
      "expectedPercentage": 9.6
    }
  ]
}
```

### GET /api/games/recent

Get recent game activity.

#### Parameters
- `limit` (number, optional, default: 10, max: 50) - Number of recent games

#### Response
```json
{
  "success": true,
  "data": [
    {
      "round_id": "ROUND123",
      "merchant_code": "MERCHANT1",
      "hall": "VIP",
      "table_no": "T001",
      "start_time": "2024-01-01T12:00:00.000Z",
      "end_time": "2024-01-01T12:02:30.000Z",
      "duration": 150,
      "has_error": false,
      "status": "completed",
      "isRecent": true,
      "durationCategory": "normal"
    }
  ]
}
```

### GET /api/games/search

Search games by various criteria.

#### Parameters
- `query` (string, required) - Search query
- `type` (string, optional, default: 'round_id') - Search type ('round_id', 'merchant_code', 'table')
- `merchant_code` (string, optional) - Filter by merchant code
- `hall` (string, optional) - Filter by hall
- `page` (number, optional, default: 1) - Page number
- `limit` (number, optional, default: 20, max: 100) - Items per page

#### Response
```json
{
  "success": true,
  "data": [
    {
      "round_id": "ROUND123",
      "merchant_code": "MERCHANT1",
      "hall": "VIP",
      "table_no": "T001",
      "start_time": "2024-01-01T12:00:00.000Z"
    }
  ],
  "meta": {
    "query": "ROUND123",
    "type": "round_id",
    "resultCount": 1,
    "searchFilters": {}
  }
}
```

## Monitoring API

### GET /api/monitor

Get API monitoring overview and available endpoints.

#### Response
```json
{
  "success": true,
  "message": "API Monitoring Service",
  "version": "1.0.0",
  "endpoints": {
    "apiMonitor": "/api/monitor/:roundId",
    "realTimeMetrics": "/api/monitor/realtime",
    "performanceTrends": "/api/monitor/trends",
    "systemHealth": "/api/monitor/health",
    "errorAnalysis": "/api/monitor/errors",
    "performanceComparison": "/api/monitor/comparison"
  }
}
```

### GET /api/monitor/:roundId

Get API monitoring data for a specific round.

#### Parameters
- `roundId` (string, required) - Game round ID

#### Response
```json
{
  "success": true,
  "data": {
    "data": [
      {
        "round_id": "ROUND123",
        "api_type": "game_start",
        "url": "https://api.example.com/game/start",
        "response_status": 200,
        "latency": 45,
        "is_success": true,
        "latencyCategory": "fast",
        "statusCategory": "success"
      }
    ],
    "analysis": {
      "totalCalls": 3,
      "successfulCalls": 3,
      "failedCalls": 0,
      "successRate": "100.00",
      "errorRate": "0.00",
      "avgLatency": 45
    },
    "alerts": []
  }
}
```

### GET /api/monitor/realtime

Get real-time API performance metrics.

#### Parameters
- `startTime` (string, optional) - Start time (ISO 8601, defaults to 1 hour ago)
- `endTime` (string, optional) - End time (ISO 8601, defaults to now)

#### Response
```json
{
  "success": true,
  "data": {
    "timestamp": "2024-01-01T12:00:00.000Z",
    "period": {
      "start": "2024-01-01T11:00:00.000Z",
      "end": "2024-01-01T12:00:00.000Z"
    },
    "metrics": {
      "totalCalls": 342,
      "avgLatency": 67,
      "errorRate": "2.34",
      "successRate": "97.66",
      "callsPerMinute": "5.7",
      "healthScore": 95
    },
    "breakdown": {
      "byApiType": {},
      "byStatus": {},
      "byLatency": {}
    },
    "trends": [],
    "alerts": []
  }
}
```

### GET /api/monitor/health

Get system health status.

#### Parameters
- `includeDetails` (boolean, optional, default: false) - Include detailed health information

#### Response
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "healthScore": 95,
    "timestamp": "2024-01-01T12:00:00.000Z",
    "components": {
      "api": {
        "status": "healthy",
        "score": 96
      },
      "games": {
        "status": "healthy",
        "score": 94
      }
    },
    "alerts": []
  }
}
```

### GET /api/monitor/errors

Get API error analysis.

#### Parameters
- `startTime` (string, optional) - Start time for analysis
- `endTime` (string, optional) - End time for analysis

#### Response
```json
{
  "success": true,
  "data": {
    "errors": [
      {
        "round_id": "ROUND123",
        "api_type": "game_result",
        "response_status": 500,
        "error_type": "server_error",
        "severity": "high",
        "category": "server_error"
      }
    ],
    "analysis": {
      "totalErrors": 8,
      "errorTypes": {},
      "errorPatterns": {},
      "affectedApis": [],
      "severity": "medium"
    },
    "recommendations": []
  }
}
```

## Health Check API

### GET /health

Basic health check endpoint.

#### Response
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-01T12:00:00.000Z",
    "uptime": 86400,
    "version": "1.0.0",
    "responseTime": "5ms"
  }
}
```

### GET /health/detailed

Detailed health check with component status.

#### Response
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "healthScore": 95,
    "timestamp": "2024-01-01T12:00:00.000Z",
    "components": {
      "api": {
        "status": "healthy",
        "score": 96
      },
      "games": {
        "status": "healthy",
        "score": 94
      }
    },
    "system": {
      "uptime": 86400,
      "memory": {},
      "cpu": {}
    },
    "environment": {
      "nodeEnv": "production",
      "port": 3000
    }
  }
}
```

### GET /health/ready

Readiness probe for deployment systems.

#### Response
```json
{
  "success": true,
  "status": "ready",
  "checks": {
    "services": true,
    "database": true,
    "dependencies": true
  }
}
```

### GET /health/live

Liveness probe for deployment systems.

#### Response
```json
{
  "success": true,
  "status": "alive",
  "uptime": 86400,
  "memory": {}
}
```

### GET /health/ping

Simple ping endpoint for monitoring tools.

#### Response
```json
{
  "success": true,
  "message": "pong",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

## Data Models

### Game Log
```typescript
interface GameLog {
  round_id: string;
  shoe_id: string;
  merchant_code: string;
  hall: string;
  table_no: string;
  state_sequence: string;
  start_time: string;
  end_time: string;
  duration: number;
  push_domain: string;
  has_error: boolean;
}
```

### Game Result
```typescript
interface GameResult {
  round_id: string;
  result: string; // "Banker Win" | "Player Win" | "Tie"
  banker_cards: string[];
  player_cards: string[];
  banker_points: number;
  player_points: number;
}
```

### API Monitor
```typescript
interface ApiMonitor {
  round_id: string;
  api_type: string;
  url: string;
  response_status: number;
  latency: number;
  is_success: boolean;
  error_type?: string;
}
```

## Examples

### Get Recent Games
```bash
curl -X GET "http://localhost:3000/api/games/recent?limit=5"
```

### Search for Specific Round
```bash
curl -X GET "http://localhost:3000/api/games/search?query=ROUND123&type=round_id"
```

### Get Game Statistics for Last Week
```bash
curl -X GET "http://localhost:3000/api/games/stats?startDate=2024-01-01T00:00:00.000Z&endDate=2024-01-08T00:00:00.000Z"
```

### Check System Health
```bash
curl -X GET "http://localhost:3000/health/detailed"
```

### Get Real-time Monitoring Metrics
```bash
curl -X GET "http://localhost:3000/api/monitor/realtime"
```

## Error Codes

| Code | Description |
|------|-------------|
| 400 | Bad Request - Invalid parameters or validation errors |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource not found |
| 408 | Request Timeout - Request took too long |
| 409 | Conflict - Duplicate entry |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error - Unexpected server error |
| 503 | Service Unavailable - Service temporarily unavailable |

## Best Practices

1. **Pagination**: Always use pagination for list endpoints to avoid large responses
2. **Filtering**: Use specific filters to reduce response size and improve performance
3. **Caching**: Responses are cached for optimal performance
4. **Error Handling**: Always check the `success` field in responses
5. **Rate Limiting**: Respect rate limits to avoid being blocked
6. **Date Formats**: Use ISO 8601 format for all date parameters
7. **Validation**: All input parameters are validated before processing