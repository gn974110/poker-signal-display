# API Documentation

This document provides comprehensive documentation for the Poker Signal Display API.

## Base Information

- **Base URL:** `http://localhost:8000`
- **API Version:** v1
- **Content Type:** `application/json`
- **Authentication:** None (currently)

## Health Check

### Check API Health
```http
GET /health
```

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-09-19T00:00:00.000Z",
  "version": "1.0.0",
  "environment": "development"
}
```

## Poker Signals API

### Get All Signals

Retrieve a list of all poker signals.

```http
GET /api/signals
```

**Query Parameters:**
- `limit` (optional): Number of results to return (default: 100)
- `offset` (optional): Number of results to skip (default: 0)
- `status` (optional): Filter by status (`active` or `inactive`)

**Example Request:**
```bash
curl -X GET "http://localhost:8000/api/signals?limit=10&status=active"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Bluff Signal",
      "description": "Used to indicate a bluff situation",
      "status": "active",
      "created_at": "2024-09-19T00:00:00.000Z",
      "updated_at": "2024-09-19T00:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "limit": 10,
    "offset": 0,
    "has_more": false
  }
}
```

### Get Signal by ID

Retrieve a specific signal by its ID.

```http
GET /api/signals/:id
```

**Path Parameters:**
- `id` (required): Signal ID

**Example Request:**
```bash
curl -X GET "http://localhost:8000/api/signals/1"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Bluff Signal",
    "description": "Used to indicate a bluff situation",
    "status": "active",
    "created_at": "2024-09-19T00:00:00.000Z",
    "updated_at": "2024-09-19T00:00:00.000Z"
  }
}
```

### Create New Signal

Create a new poker signal.

```http
POST /api/signals
```

**Request Body:**
```json
{
  "name": "New Signal",
  "description": "Description of the new signal",
  "status": "active"
}
```

**Validation Rules:**
- `name`: Required, string, 1-255 characters
- `description`: Optional, string, max 1000 characters
- `status`: Optional, enum (`active`, `inactive`), defaults to `active`

**Example Request:**
```bash
curl -X POST "http://localhost:8000/api/signals" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Fold Signal",
    "description": "Indicates intention to fold",
    "status": "active"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 2,
    "name": "Fold Signal",
    "description": "Indicates intention to fold",
    "status": "active",
    "created_at": "2024-09-19T01:00:00.000Z",
    "updated_at": "2024-09-19T01:00:00.000Z"
  }
}
```

### Update Signal

Update an existing signal.

```http
PUT /api/signals/:id
```

**Path Parameters:**
- `id` (required): Signal ID

**Request Body:**
```json
{
  "name": "Updated Signal Name",
  "description": "Updated description",
  "status": "inactive"
}
```

**Example Request:**
```bash
curl -X PUT "http://localhost:8000/api/signals/1" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Bluff Signal",
    "description": "Updated description for bluff signal"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Updated Bluff Signal",
    "description": "Updated description for bluff signal",
    "status": "active",
    "created_at": "2024-09-19T00:00:00.000Z",
    "updated_at": "2024-09-19T02:00:00.000Z"
  }
}
```

### Delete Signal

Delete a signal.

```http
DELETE /api/signals/:id
```

**Path Parameters:**
- `id` (required): Signal ID

**Example Request:**
```bash
curl -X DELETE "http://localhost:8000/api/signals/1"
```

**Response:**
```json
{
  "success": true,
  "message": "Signal deleted successfully"
}
```

## Error Responses

All error responses follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": "Additional error details (optional)"
  }
}
```

### Common Error Codes

| Status Code | Error Code | Description |
|-------------|------------|-------------|
| 400 | `VALIDATION_ERROR` | Request validation failed |
| 404 | `NOT_FOUND` | Resource not found |
| 500 | `INTERNAL_ERROR` | Internal server error |

### Example Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "name": "Name is required",
      "description": "Description must be less than 1000 characters"
    }
  }
}
```

## Rate Limiting

Currently, no rate limiting is implemented. This may be added in future versions.

## Pagination

For endpoints that return lists, pagination is supported through query parameters:

- `limit`: Maximum number of items to return (default: 100, max: 1000)
- `offset`: Number of items to skip (default: 0)

Pagination information is included in the response:

```json
{
  "pagination": {
    "total": 150,
    "limit": 10,
    "offset": 20,
    "has_more": true
  }
}
```

## Testing the API

### Using curl

All examples in this documentation use curl. Make sure the API server is running on `http://localhost:8000`.

### Using Postman

1. Import the API collection (if available)
2. Set the base URL to `http://localhost:8000`
3. Set Content-Type to `application/json` for POST/PUT requests

### Using the Frontend Application

The Vue.js frontend application provides a user interface for all API operations and can be used for manual testing.

## API Client Libraries

Currently, no official client libraries are provided. The API follows standard REST conventions and can be used with any HTTP client library.

## Future Enhancements

Planned API improvements:

- Authentication and authorization
- Real-time updates via WebSocket
- Bulk operations
- Advanced filtering and sorting
- API versioning
- Rate limiting
- Caching headers

---

**Last Updated:** September 2024