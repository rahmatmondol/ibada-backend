# Child Tasks & Activities - App Integration Guide

This guide details how to integrate the new Parent-Child task management features into the mobile application.

## Overview

Parents can now:
1. View detailed statistics for each of their children.
2. See a chronological feed of their child's recent activities (Prayers, Tasks, Amols, etc.).
3. Assign specific "Amol" tasks to their children with a due date and notes.

---

## 1. Child Details Screen

### A. Header Statistics
**Endpoint:** `GET /api/v1/users/children/:childId/stats`

**Usage:**
Call this endpoint when the Child Details screen loads to populate the top summary cards.

**UI Elements to Bind:**
- **Total Points:** Display `data.total_points`.
- **Streak:** Display `data.streak_days` (Current streak).
- **Tasks Completed:** Display `data.tasks_completed`.
- **Badges:** Display `data.badges_earned` (Currently returns 0, placeholder for future).

**Example Response:**
```json
{
  "success": true,
  "data": {
    "total_points": 1250,
    "streak_days": 5,
    "badges_earned": 0,
    "tasks_completed": 42
  }
}
```

### B. Recent Activity Feed
**Endpoint:** `GET /api/v1/users/children/:childId/activities`

**Usage:**
- Call this to populate the list/scroll view below the header.
- Supports pagination via `?limit=20&page=1` (default limit is 10).

**Data Handling:**
The API returns a mixed list of activities. You should render different list item icons/styles based on the `type` field.

**Activity Types:**
- `TASK`: A task assigned by the parent.
- `AMOL` / `CUSTOM_AMOL`: A self-initiated Amol completion.
- `PRAYER`: A prayer log entry.
- `TASBIH`: A Tasbih session.

**UI Binding:**
- **Title:** `item.title`
- **Subtitle/Details:** 
  - For `TASK`: Show Status (`item.details.status`)
  - For `PRAYER`: Show Time (`item.details.time`)
  - For `TASBIH`: Show Count (`item.details.count`)
- **Right Side:** Display points earned (`+10 pts`) if `item.points > 0`.
- **Timestamp:** Format `item.timestamp` (ISO string) to local relative time (e.g., "2 hours ago").

**Example Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "type": "TASK",
      "title": "Read Surah Kahf",
      "points": 50,
      "timestamp": "2024-03-15T10:00:00Z",
      "details": { "status": "COMPLETED" }
    },
    {
      "id": "...",
      "type": "PRAYER",
      "title": "Fajr",
      "points": 0,
      "timestamp": "2024-03-15T05:30:00Z",
      "details": { "time": "05:30" }
    }
  ]
}
```

---

## 2. Assign Task Screen (Modal/Sheet)

**Trigger:** 
A "Assign Task" or "+" button on the Child Details screen.

**Endpoint:** `POST /api/v1/users/children/:childId/assign-amol`

**Required Form Fields:**
1.  **Select Amol:** Dropdown/Search to pick an existing Amol ID. 
    *   *Note: You may need to fetch the list of available Amols using `GET /api/v1/amols` first.*
2.  **Date:** Date picker (Send as ISO 8601 string, e.g., `2024-03-20`).
3.  **Note:** Text area (Optional, max 500 chars).

**Action:**
On submit, send the payload:
```json
{
  "amolId": "c_uuid_of_selected_amol",
  "date": "2024-03-20",
  "note": "Please focus on tajweed."
}
```

**Success Handling:**
- Show a success toast "Task assigned!".
- Refresh the **Activity Feed** on the previous screen to show the newly assigned (PENDING) task at the top.

**Error Handling:**
- **404 Child/Amol not found:** Show error alert.
- **403 Forbidden:** Ensure the user is logged in as the parent of this child.

---

## 3. Notifications Integration

### A. Notification Center
**Endpoint:** `GET /api/v1/notifications`

**Usage:**
- Fetch this list to display the notification center/inbox.
- Supports pagination: `?page=1&limit=20`.
- Supports filtering: `?type=SYSTEM` or `?isRead=false`.

**Response:**
```json
{
  "success": true,
  "message": "Notifications retrieved successfully",
  "data": {
    "notifications": [
      {
        "id": "uuid",
        "title": "New Task Assigned",
        "message": "Your parent assigned you: Read Surah Kahf",
        "type": "TASK_ASSIGNED",
        "isRead": false,
        "data": { "taskId": "...", "amolId": "..." },
        "createdAt": "2024-03-20T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 5,
      "pages": 1
    },
    "unreadCount": 3
  }
}
```

### B. Badge Counter
**Endpoint:** `GET /api/v1/notifications/unread-count`

**Usage:**
- Call periodically (e.g., every 5 minutes) or on app resume to update the red badge on the bell icon.

**Response:**
```json
{
  "success": true,
  "data": {
    "unreadCount": 3
  }
}
```

### C. Marking as Read
**Single:** `PUT /api/v1/notifications/:id/read`
- Call when a user taps a notification item.

**Mark All:** `PUT /api/v1/notifications/read-all`
- Call when user taps "Mark all as read" in the UI header.

### D. Push Token Registration
**Endpoint:** `POST /api/v1/notifications/push-token`

**Usage:**
- Call this immediately after login (and on token refresh) if you have an FCM token.
- **Payload:**
```json
{
  "deviceToken": "fcm_token_string_here",
  "deviceType": "android" 
}
```
*Note: `deviceType` can be 'android', 'ios', or 'web'.*

### E. Settings
**Endpoint:** `GET /api/v1/notifications/settings`
**Endpoint:** `PUT /api/v1/notifications/settings`

**Usage:**
- Allow users to toggle specific notification types (e.g., Prayer Reminders, System Updates).

**Settings Object:**
```json
{
  "prayerReminders": true,
  "communityNotifications": true,
  "systemNotifications": true,
  "pushNotifications": true,
  "emailNotifications": false
}
```
