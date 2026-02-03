# Tasbih API Documentation

## Overview
The Tasbih API provides comprehensive functionality for Islamic dhikr (remembrance) counting. It includes session-based counting, list management, and progress tracking with automatic point rewards.

## Base URL
```
/api/v1/islamic-tools/tasbih
```

## Authentication
All endpoints require authentication via Bearer token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## Rate Limiting
- **Window**: 15 minutes
- **Limit**: 500 requests per IP
- **Headers**: Standard rate limit headers included

---

## 📊 Tasbih Counting

### POST /increment
Increment tasbih count for a specific list. Automatically manages sessions.

**Request Body:**
```json
{
  "tasbihListId": "string (required)",
  "count": "number (optional, default: 1)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Tasbih count incremented successfully",
  "data": {
    "session": {
      "id": "session-id",
      "currentCount": 15,
      "targetCount": 33,
      "pointsEarned": 15,
      "isCompleted": false,
      "tasbihName": "SubhanAllah"
    },
    "tasbihList": {
      "id": "list-id",
      "totalCount": 150,
      "pointsPerCount": 1
    },
    "user": {
      "totalPoints": 1250
    }
  }
}
```

**Flow:**
1. Validates tasbih list exists and user has access
2. Gets or creates active session for the list
3. Updates session current count and points
4. Updates tasbih list total count
5. Updates user's total points
6. Auto-completes session if target reached
7. Returns updated session and progress data

---

## 📋 Tasbih List Management

### GET /lists
Get user's tasbih lists (both system and custom).

**Query Parameters:**
- `includeSystem` (boolean, default: true) - Include system-provided lists

**Response:**
```json
{
  "success": true,
  "message": "Tasbih lists retrieved successfully",
  "data": [
    {
      "id": "list-id",
      "name": "SubhanAllah",
      "arabicText": "سبحان الله",
      "transliteration": "SubhanAllah",
      "meaning": "Glory be to Allah",
      "defaultCount": 33,
      "targetCount": null,
      "totalCount": 150,
      "pointsPerCount": 1,
      "isSystemList": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### POST /lists
Create a new custom tasbih list.

**Request Body:**
```json
{
  "name": "string (required)",
  "arabicText": "string (optional)",
  "transliteration": "string (optional)",
  "meaning": "string (optional)",
  "defaultCount": "number (optional, default: 33)",
  "targetCount": "number (optional)",
  "pointsPerCount": "number (optional, default: 1)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Tasbih list created successfully",
  "data": {
    "id": "new-list-id",
    "name": "Custom Dhikr",
    "defaultCount": 33,
    "targetCount": 100,
    "totalCount": 0,
    "pointsPerCount": 1,
    "isSystemList": false,
    "userId": "user-id"
  }
}
```

### GET /lists/:listId
Get specific tasbih list details.

**Response:**
```json
{
  "success": true,
  "message": "Tasbih list retrieved successfully",
  "data": {
    "id": "list-id",
    "name": "SubhanAllah",
    "arabicText": "سبحان الله",
    "defaultCount": 33,
    "totalCount": 150,
    "pointsPerCount": 1,
    "isSystemList": true
  }
}
```

### PUT /lists/:listId
Update custom tasbih list (system lists cannot be modified).

**Request Body:**
```json
{
  "name": "string (optional)",
  "arabicText": "string (optional)",
  "transliteration": "string (optional)",
  "meaning": "string (optional)",
  "defaultCount": "number (optional)",
  "targetCount": "number (optional)",
  "pointsPerCount": "number (optional)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Tasbih list updated successfully",
  "data": {
    "id": "list-id",
    "name": "Updated Custom Dhikr",
    "defaultCount": 50,
    "targetCount": 200,
    "pointsPerCount": 2
  }
}
```

### DELETE /lists/:listId
Soft delete custom tasbih list (system lists cannot be deleted).

**Response:**
```json
{
  "success": true,
  "message": "Tasbih list deleted successfully"
}
```

---

## 🎯 Session Management

### GET /sessions
Get user's tasbih session history with pagination and filtering.

**Query Parameters:**
- `limit` (number, default: 20) - Number of sessions to return
- `offset` (number, default: 0) - Number of sessions to skip
- `tasbihListId` (string, optional) - Filter by specific tasbih list

**Response:**
```json
{
  "success": true,
  "message": "Sessions retrieved successfully",
  "data": {
    "sessions": [
      {
        "id": "session-id",
        "tasbihName": "SubhanAllah",
        "targetCount": 33,
        "currentCount": 33,
        "pointsEarned": 33,
        "isCompleted": true,
        "createdAt": "2024-01-01T10:00:00.000Z",
        "completedAt": "2024-01-01T10:15:00.000Z",
        "tasbihList": {
          "id": "list-id",
          "name": "SubhanAllah"
        }
      }
    ],
    "pagination": {
      "total": 50,
      "limit": 20,
      "offset": 0,
      "hasMore": true
    }
  }
}
```

### GET /sessions/active/:tasbihListId
Get active session for a specific tasbih list.

**Response:**
```json
{
  "success": true,
  "message": "Active session retrieved successfully",
  "data": {
    "id": "session-id",
    "tasbihName": "SubhanAllah",
    "targetCount": 33,
    "currentCount": 15,
    "pointsEarned": 15,
    "isCompleted": false,
    "createdAt": "2024-01-01T10:00:00.000Z",
    "progress": {
      "percentage": 45.45,
      "remaining": 18
    }
  }
}
```

**Response (No Active Session):**
```json
{
  "success": true,
  "message": "No active session found",
  "data": null
}
```

### PUT /sessions/:sessionId/complete
Manually complete an active session.

**Response:**
```json
{
  "success": true,
  "message": "Session completed successfully",
  "data": {
    "id": "session-id",
    "isCompleted": true,
    "completedAt": "2024-01-01T10:30:00.000Z",
    "finalCount": 25,
    "pointsEarned": 25
  }
}
```

---

## 🔄 Complete Tasbih Flow

### 1. Starting a New Counting Session
```mermaid
sequenceDiagram
    participant User
    participant API
    participant DB
    
    User->>API: POST /increment {tasbihListId, count}
    API->>DB: Check if active session exists
    DB-->>API: No active session
    API->>DB: Create new session with target count
    API->>DB: Update session count & points
    API->>DB: Update tasbih list total count
    API->>DB: Update user total points
    API-->>User: Session data with progress
```

### 2. Continuing an Existing Session
```mermaid
sequenceDiagram
    participant User
    participant API
    participant DB
    
    User->>API: POST /increment {tasbihListId, count}
    API->>DB: Get active session
    DB-->>API: Active session found
    API->>DB: Update session count & points
    API->>DB: Update tasbih list total count
    API->>DB: Update user total points
    API->>API: Check if target reached
    alt Target Reached
        API->>DB: Mark session as completed
    end
    API-->>User: Updated session data
```

### 3. Session Auto-Completion
When `currentCount >= targetCount`:
- Session is automatically marked as `isCompleted: true`
- `completedAt` timestamp is set
- Next increment call will create a new session

### 4. Manual Session Management
Users can:
- View session history with filtering
- Check active session status
- Manually complete sessions before reaching target
- Track progress across multiple sessions

---

## 📈 Progress Tracking

### Points System
- Each tasbih list has `pointsPerCount` (default: 1)
- Points are awarded per increment: `count * pointsPerCount`
- User's `totalPoints` accumulates across all tasbih activities
- Session tracks `pointsEarned` for that specific session

### Count Tracking
- **Session Count**: `currentCount` tracks progress toward session target
- **Total Count**: `totalCount` accumulates all-time count for each tasbih list
- **Target Count**: Can be set per tasbih list or uses `defaultCount`

### Session Lifecycle
1. **Created**: When user starts counting (auto-created)
2. **Active**: `isCompleted: false`, accepting increments
3. **Completed**: `isCompleted: true`, target reached or manually completed
4. **Historical**: Preserved for progress tracking and statistics

---

## 🚨 Error Responses

### Common Error Codes
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {}
}
```

**Error Codes:**
- `RECORD_NOT_FOUND` - Tasbih list or session not found
- `UNAUTHORIZED_ACCESS` - User doesn't own the resource
- `VALIDATION_ERROR` - Invalid request data
- `SYSTEM_LIST_MODIFICATION` - Attempt to modify system list
- `TOOLS_RATE_LIMIT_EXCEEDED` - Rate limit exceeded

### HTTP Status Codes
- `200` - Success
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (invalid token)
- `403` - Forbidden (access denied)
- `404` - Not Found
- `429` - Too Many Requests (rate limited)
- `500` - Internal Server Error

---

## 💡 Best Practices

### For Mobile Apps
1. **Batch Increments**: Send multiple counts in single request when possible
2. **Offline Support**: Cache increments and sync when online
3. **Progress Indicators**: Use session data to show completion progress
4. **Auto-Refresh**: Poll active session status for real-time updates

### For Web Apps
1. **Real-time Updates**: Consider WebSocket for live progress updates
2. **Session Management**: Check for active sessions on page load
3. **Error Handling**: Implement retry logic for network failures
4. **User Feedback**: Show immediate UI updates before API confirmation

### Performance Tips
1. **Pagination**: Use limit/offset for session history
2. **Filtering**: Filter sessions by tasbih list when needed
3. **Caching**: Cache tasbih lists (they change infrequently)
4. **Rate Limiting**: Respect rate limits, especially for rapid counting