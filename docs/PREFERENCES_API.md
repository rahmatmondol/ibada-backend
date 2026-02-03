# Preferences API Documentation

This document describes the API endpoints for managing user preferences, learning schedules, screen time settings, and reminder preferences.

## Base URL
```
/api/v1/preferences
```

## Authentication
All endpoints require authentication via Bearer token in the Authorization header.

## Endpoints

### User Preferences

#### Get User Preferences
```http
GET /api/v1/preferences
```

**Response:**
```json
{
  "success": true,
  "message": "Preferences retrieved successfully",
  "data": {
    "preferences": {
      "learningFocus": ["quran", "salah"],
      "appNotification": true,
      "filtering": true,
      "generalSetting": true
    }
  }
}
```

#### Update User Preferences
```http
PUT /api/v1/preferences
```

**Request Body:**
```json
{
  "learningFocus": ["quran", "shortSurahs", "salah", "duas"],
  "appNotification": true,
  "filtering": false,
  "generalSetting": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Preferences updated successfully",
  "data": {
    "preferences": {
      "learningFocus": ["quran", "shortSurahs", "salah", "duas"],
      "appNotification": true,
      "filtering": false,
      "generalSetting": true
    }
  }
}
```

### Learning Schedules

#### Get Learning Schedules
```http
GET /api/v1/preferences/learning-schedules
```

**Response:**
```json
{
  "success": true,
  "message": "Learning schedules retrieved successfully",
  "data": {
    "schedules": [
      {
        "id": "clx1234567890",
        "scheduleType": "daily",
        "startTime": "4:00 PM",
        "endTime": "6:00 PM",
        "dayOfWeek": null,
        "isActive": true,
        "createdAt": "2024-01-15T10:00:00.000Z",
        "updatedAt": "2024-01-15T10:00:00.000Z"
      }
    ]
  }
}
```

#### Create Learning Schedule
```http
POST /api/v1/preferences/learning-schedules
```

**Request Body:**
```json
{
  "scheduleType": "daily",
  "startTime": "4:00 PM",
  "endTime": "6:00 PM"
}
```

**For Weekly Schedule:**
```json
{
  "scheduleType": "weekly",
  "startTime": "4:00 PM",
  "endTime": "6:00 PM",
  "dayOfWeek": 1
}
```

**Response:**
```json
{
  "success": true,
  "message": "Learning schedule created successfully",
  "data": {
    "schedule": {
      "id": "clx1234567890",
      "scheduleType": "daily",
      "startTime": "4:00 PM",
      "endTime": "6:00 PM",
      "dayOfWeek": null,
      "isActive": true,
      "createdAt": "2024-01-15T10:00:00.000Z",
      "updatedAt": "2024-01-15T10:00:00.000Z"
    }
  }
}
```

#### Update Learning Schedule
```http
PUT /api/v1/preferences/learning-schedules/:scheduleId
```

**Request Body:**
```json
{
  "startTime": "5:00 PM",
  "endTime": "7:00 PM"
}
```

#### Delete Learning Schedule
```http
DELETE /api/v1/preferences/learning-schedules/:scheduleId
```

**Response:**
```json
{
  "success": true,
  "message": "Learning schedule deleted successfully"
}
```

### Screen Time Settings

#### Get Screen Time Settings
```http
GET /api/v1/preferences/screen-time
```

**Response:**
```json
{
  "success": true,
  "message": "Screen time settings retrieved successfully",
  "data": {
    "settings": {
      "screenTimeEnabled": true,
      "dailyLimitMinutes": 120,
      "reminderEnabled": true
    }
  }
}
```

#### Update Screen Time Settings
```http
PUT /api/v1/preferences/screen-time
```

**Request Body:**
```json
{
  "screenTimeEnabled": true,
  "dailyLimitMinutes": 90,
  "reminderEnabled": false
}
```

### Reminder Preferences

#### Get Reminder Preferences
```http
GET /api/v1/preferences/reminders
```

**Response:**
```json
{
  "success": true,
  "message": "Reminder preferences retrieved successfully",
  "data": {
    "preferences": {
      "prayerTimes": true,
      "dailyAmal": true,
      "learningActivities": false
    }
  }
}
```

#### Update Reminder Preferences
```http
PUT /api/v1/preferences/reminders
```

**Request Body:**
```json
{
  "prayerTimes": true,
  "dailyAmal": false,
  "learningActivities": true
}
```

## Data Types

### Learning Focus Options
- `quran` - Quran study
- `shortSurahs` - Short Surahs memorization
- `salah` - Prayer learning
- `duas` - Duas memorization

### Schedule Types
- `daily` - Daily recurring schedule
- `weekly` - Weekly recurring schedule

### Day of Week (for weekly schedules)
- `0` - Sunday
- `1` - Monday
- `2` - Tuesday
- `3` - Wednesday
- `4` - Thursday
- `5` - Friday
- `6` - Saturday

### Time Format
Time should be provided in 12-hour format: `"HH:MM AM/PM"`
Examples: `"4:00 PM"`, `"9:30 AM"`

## Error Responses

### Validation Error
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": {
      "errors": [
        "Learning focus must be an array",
        "Start time must be in format 'HH:MM AM/PM'"
      ]
    }
  }
}
```

### Not Found Error
```json
{
  "success": false,
  "error": {
    "message": "Learning schedule not found",
    "code": "NOT_FOUND"
  }
}
```

### Rate Limit Error
```json
{
  "success": false,
  "error": {
    "message": "Too many preferences requests, please try again later.",
    "code": "PREFERENCES_RATE_LIMIT_EXCEEDED"
  }
}
```

## Rate Limiting

- **Window**: 15 minutes
- **Limit**: 30 requests per IP
- **Scope**: All preferences endpoints

## Notes

1. All preferences have default values if not set by the user
2. Learning schedules support both daily and weekly recurring patterns
3. Screen time limits are specified in minutes (1-1440 for 1 minute to 24 hours)
4. Soft delete is used for learning schedules (sets `isActive` to false)
5. All timestamps are in ISO 8601 format (UTC)