# Ibadah API Documentation

## Overview
The Ibadah API provides comprehensive Islamic application services including:
- **User Management**: Profile management, parent-child accounts, settings
- **Authentication**: JWT-based secure authentication system
- **Prayer Services**: Prayer times, logging, Qibla direction
- **Community Features**: Posts, comments, social interactions
- **Islamic Tools**: Tasbih (digital prayer beads), duas (supplications)
- **Notifications**: Prayer reminders, community updates
- **Family Features**: Parent oversight of children's Islamic activities

## Base URL
```
http://localhost:3000/api/v1
```

## Authentication
Most endpoints require JWT authentication. Include the token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Account Types
The API supports different account types with specific permissions:

- **INDIVIDUAL**: Standard user account with full personal features
- **PARENTS**: Can create and manage child accounts, family oversight
- **CHILD**: Limited account managed by parent, age-restricted features
- **ADMIN**: Administrative access to all system features

## Rate Limiting
- **Standard endpoints**: 20 requests per 15 minutes
- **Authentication endpoints**: 5 requests per 15 minutes
- **Sensitive operations**: 3-5 requests per 15 minutes

## Error Handling
All endpoints return consistent error responses:
```json
{
  "error": {
    "message": "Error description",
    "code": "ERROR_CODE",
    "timestamp": "2024-01-15T10:30:00Z",
    "path": "/api/v1/endpoint",
    "method": "POST",
    "correlationId": "unique-request-id"
  }
}
```

---

# REST API Endpoints

## User Management Endpoints

### GET /users/profile
Get current user profile.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "user_id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "profilePicture": "https://example.com/avatar.jpg",
    "isVerified": true,
    "accountType": "INDIVIDUAL",
    "preferences": {
      "language": "en",
      "timezone": "America/New_York"
    },
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

### PUT /users/profile
Update user profile.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "profilePicture": "https://example.com/new-avatar.jpg",
  "preferences": {
    "language": "en",
    "timezone": "America/New_York"
  }
}
```

### POST /users/change-password
Change user password.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "currentPassword": "currentPassword123",
  "newPassword": "newSecurePassword123"
}
```

### DELETE /users/account
Delete user account.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "password": "userPassword123",
  "confirmDeletion": true
}
```

### GET /users/search
Search for users.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `query` (required): Search query
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response:**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "user_id",
        "firstName": "John",
        "lastName": "Doe",
        "profilePicture": "https://example.com/avatar.jpg",
        "isVerified": true
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 50,
      "totalPages": 3
    }
  }
}
```

### POST /users/profile/picture
Upload user profile picture.

**Headers:** `Authorization: Bearer <token>`

**Request:** Multipart form data with `profilePicture` file field

**File Requirements:**
- **Formats:** JPEG, PNG, GIF, WebP
- **Size:** Maximum 5MB
- **Field Name:** `profilePicture`

**Response:**
```json
{
  "success": true,
  "message": "Profile picture uploaded successfully",
  "data": {
    "profilePicture": "http://localhost:3000/uploads/profile-pictures/user123_1642234567890.jpg",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Error Responses:**
```json
{
  "error": {
    "message": "File size too large. Maximum size is 5MB",
    "code": "VALIDATION_ERROR"
  }
}
```

```json
{
  "error": {
    "message": "Only JPEG, PNG, GIF, and WebP images are allowed",
    "code": "VALIDATION_ERROR"
  }
}
```

## Parent-Child Management Endpoints

### GET /users/children/list
Get list of child accounts (Parents only).

**Headers:** `Authorization: Bearer <token>`
**Required:** Parent account type

**Response:**
```json
{
  "success": true,
  "message": "Children retrieved successfully",
  "data": {
    "children": [
      {
        "id": "child_id",
        "firstName": "Alice",
        "lastName": "Doe",
        "email": "alice@example.com",
        "dateOfBirth": "2010-05-15",
        "gender": "FEMALE",
        "isVerified": true,
        "isActive": true,
        "createdAt": "2024-01-15T10:30:00Z"
      }
    ],
    "count": 1
  }
}
```

### POST /users/children
Create a new child account (Parents only).

**Headers:** `Authorization: Bearer <token>`
**Required:** Parent account type

**Request Body:**
```json
{
  "firstName": "Alice",
  "lastName": "Doe",
  "email": "alice@example.com",
  "phone": "+1234567890",
  "dateOfBirth": "2010-05-15",
  "gender": "FEMALE"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Child account created successfully",
  "data": {
    "child": {
      "id": "child_id",
      "firstName": "Alice",
      "lastName": "Doe",
      "email": "alice@example.com",
      "accountType": "CHILD",
      "isVerified": true,
      "parentId": "parent_id",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    "defaultPassword": "temp123",
    "note": "Please share the default password with your child and ask them to change it on first login"
  }
}
```

### PUT /users/children/:childId
Update child account information (Parents only).

**Headers:** `Authorization: Bearer <token>`
**Required:** Parent account type

**Request Body:**
```json
{
  "firstName": "Alice",
  "lastName": "Smith",
  "email": "alice.smith@example.com",
  "dateOfBirth": "2010-05-15",
  "gender": "FEMALE"
}
```

### DELETE /users/children/:childId
Deactivate child account (Parents only).

**Headers:** `Authorization: Bearer <token>`
**Required:** Parent account type

**Response:**
```json
{
  "success": true,
  "message": "Child account deactivated successfully"
}
```

### GET /users/family/overview
Get family overview with parent and children information (Parents only).

**Headers:** `Authorization: Bearer <token>`
**Required:** Parent account type

**Response:**
```json
{
  "success": true,
  "message": "Family overview retrieved successfully",
  "data": {
    "parent": {
      "id": "parent_id",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "createdAt": "2024-01-01T10:30:00Z"
    },
    "children": [
      {
        "id": "child_id",
        "firstName": "Alice",
        "lastName": "Doe",
        "email": "alice@example.com",
        "dateOfBirth": "2010-05-15",
        "isActive": true
      }
    ],
    "familySize": 2,
    "activeChildren": 1
  }
}
```

---

## User Settings Endpoints

### GET /users/settings
Get user notification and app settings.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Settings retrieved successfully",
  "data": {
    "settings": {
      "prayerReminders": true,
      "communityNotifications": true,
      "systemNotifications": true,
      "pushNotifications": true,
      "emailNotifications": false,
      "reminderMinutesBefore": 10
    }
  }
}
```

### PUT /users/settings
Update user settings.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "prayerReminders": true,
  "communityNotifications": false,
  "systemNotifications": true,
  "pushNotifications": true,
  "emailNotifications": true,
  "reminderMinutesBefore": 15
}
```

**Response:**
```json
{
  "success": true,
  "message": "Settings updated successfully",
  "data": {
    "settings": {
      "prayerReminders": true,
      "communityNotifications": false,
      "systemNotifications": true,
      "pushNotifications": true,
      "emailNotifications": true,
      "reminderMinutesBefore": 15
    }
  }
}
```

---

## Islamic Tools Endpoints

### GET /islamic-tools/tasbih/sessions
Get user's tasbih sessions.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)
- `status` (optional): Filter by status

**Response:**
```json
{
  "success": true,
  "message": "Tasbih sessions retrieved successfully",
  "data": {
    "sessions": [
      {
        "id": "session_id",
        "tasbihName": "SubhanAllah",
        "targetCount": 33,
        "currentCount": 15,
        "isCompleted": false,
        "sessionDate": "2024-01-15",
        "createdAt": "2024-01-15T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 5,
      "pages": 1
    }
  }
}
```

### POST /islamic-tools/tasbih/sessions
Create new tasbih session.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "tasbihName": "SubhanAllah",
  "targetCount": 33
}
```

### GET /islamic-tools/duas
Get duas collection.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (optional): Page number
- `limit` (optional): Items per page
- `category` (optional): Filter by category
- `search` (optional): Search term

**Response:**
```json
{
  "success": true,
  "message": "Duas retrieved successfully",
  "data": {
    "duas": [
      {
        "id": "dua_id",
        "title": "Morning Dua",
        "arabicText": "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ",
        "transliteration": "Asbahna wa asbahal mulku lillah",
        "translation": "We have reached the morning and at this very time...",
        "category": "Morning",
        "isFavorite": false
      }
    ]
  }
}
```

### POST /islamic-tools/duas/:id/favorite
Toggle dua favorite status.

**Headers:** `Authorization: Bearer <token>`

---

## Community Endpoints

### GET /community/posts
Get community posts.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (optional): Page number
- `limit` (optional): Items per page
- `type` (optional): Filter by post type

**Response:**
```json
{
  "success": true,
  "message": "Community posts retrieved successfully",
  "data": {
    "posts": [
      {
        "id": "post_id",
        "title": "Islamic Reminder",
        "content": "Remember Allah in all your affairs",
        "postType": "TEXT",
        "likesCount": 15,
        "commentsCount": 3,
        "createdAt": "2024-01-15T10:30:00Z",
        "user": {
          "id": "user_id",
          "firstName": "Ahmad",
          "lastName": "Ali"
        }
      }
    ]
  }
}
```

### POST /community/posts
Create new community post.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "title": "Islamic Reminder",
  "content": "Remember Allah in all your affairs",
  "postType": "TEXT",
  "isPublic": true
}
```

### POST /community/posts/:id/like
Like/unlike a community post.

**Headers:** `Authorization: Bearer <token>`

### GET /community/posts/:id/comments
Get post comments.

**Headers:** `Authorization: Bearer <token>`

### POST /community/posts/:id/comments
Add comment to post.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "content": "MashaAllah, beautiful reminder!",
  "parentCommentId": "optional_parent_comment_id"
}
```

---

## Authentication Endpoints

### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123",
  "firstName": "John",
  "lastName": "Doe",
  "accountType": "INDIVIDUAL"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "isVerified": false
    },
    "tokens": {
      "accessToken": "jwt_access_token",
      "refreshToken": "jwt_refresh_token"
    }
  }
}
```

### POST /auth/login
Authenticate user and get access tokens.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "isVerified": true
    },
    "tokens": {
      "accessToken": "jwt_access_token",
      "refreshToken": "jwt_refresh_token"
    }
  }
}
```

### POST /auth/logout
Logout user and invalidate tokens.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

### POST /auth/refresh
Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "jwt_refresh_token"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "new_jwt_access_token",
    "refreshToken": "new_jwt_refresh_token"
  }
}
```

### POST /auth/verify-email
Verify email address with OTP.

**Request Body:**
```json
{
  "email": "user@example.com",
  "otpCode": "123456"
}
```

### POST /auth/forgot-password
Request password reset OTP.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

### POST /auth/reset-password
Reset password with OTP.

**Request Body:**
```json
{
  "email": "user@example.com",
  "otpCode": "123456",
  "newPassword": "newSecurePassword123"
}
```

---

## Prayer Endpoints

### GET /prayers/times
Get prayer times for a location.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `latitude` (required): Latitude coordinate
- `longitude` (required): Longitude coordinate
- `date` (optional): Date in YYYY-MM-DD format (defaults to today)
- `timezone` (optional): Timezone (defaults to UTC)

**Response:**
```json
{
  "success": true,
  "data": {
    "date": "2024-01-15",
    "location": {
      "latitude": 40.7128,
      "longitude": -74.0060,
      "timezone": "America/New_York"
    },
    "prayers": {
      "fajr": "05:30",
      "dhuhr": "12:15",
      "asr": "15:45",
      "maghrib": "18:20",
      "isha": "19:45"
    },
    "qibla": {
      "direction": 58.5,
      "distance": 11015.2
    }
  }
}
```

### POST /prayers/log
Log a completed prayer.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "prayerName": "FAJR",
  "prayerDate": "2024-01-15",
  "notes": "Prayed at mosque"
}
```

### GET /prayers/history
Get prayer history for user.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `startDate` (optional): Start date filter
- `endDate` (optional): End date filter
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

### GET /prayers/statistics
Get prayer statistics for user.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `startDate` (optional): Start date for statistics
- `endDate` (optional): End date for statistics

---

## Notification Endpoints

### GET /notifications
Get user notifications.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)
- `isRead` (optional): Filter by read status
- `type` (optional): Filter by notification type

### PUT /notifications/:id/read
Mark notification as read.

**Headers:** `Authorization: Bearer <token>`

### PUT /notifications/read-all
Mark all notifications as read.

**Headers:** `Authorization: Bearer <token>`

### DELETE /notifications/:id
Delete a notification.

**Headers:** `Authorization: Bearer <token>`

### GET /notifications/settings
Get notification preferences.

**Headers:** `Authorization: Bearer <token>`

### PUT /notifications/settings
Update notification preferences.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "prayerReminders": true,
  "communityNotifications": true,
  "systemNotifications": true,
  "pushNotifications": true,
  "emailNotifications": false,
  "reminderMinutesBefore": 10
}
```

---

# Socket.IO Events Documentation

## Connection
Connect to Socket.IO server with authentication:

```javascript
const socket = io('http://localhost:3000', {
  auth: {
    token: 'your_jwt_token'
  }
});
```

---

## General Events

### Client → Server Events

#### `ping`
Test connection health.

**Data:** None

**Response:** `pong` event with timestamp

#### `update_status`
Update user online status.

**Data:**
```json
{
  "status": "online" | "away" | "busy"
}
```

#### `join_room`
Join a specific room.

**Data:**
```json
{
  "room": "room_name"
}
```

#### `leave_room`
Leave a specific room.

**Data:**
```json
{
  "room": "room_name"
}
```

### Server → Client Events

#### `connected`
Connection established successfully.

**Data:**
```json
{
  "success": true,
  "message": "Connected successfully",
  "userId": "user_id",
  "socketId": "socket_id"
}
```

#### `pong`
Response to ping.

**Data:**
```json
{
  "timestamp": 1642234567890
}
```

#### `user_status_changed`
User status update broadcast.

**Data:**
```json
{
  "userId": "user_id",
  "status": "online",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Prayer Events

### Client → Server Events

#### `get_prayer_times`
Request prayer times for location.

**Data:**
```json
{
  "latitude": 40.7128,
  "longitude": -74.0060,
  "date": "2024-01-15",
  "timezone": "America/New_York"
}
```

#### `subscribe_prayer_reminders`
Subscribe to prayer reminders.

**Data:**
```json
{
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060,
    "timezone": "America/New_York"
  },
  "reminderMinutes": 10,
  "prayerNames": ["FAJR", "DHUHR", "ASR", "MAGHRIB", "ISHA"]
}
```

#### `log_prayer`
Log a completed prayer.

**Data:**
```json
{
  "prayerName": "FAJR",
  "prayerDate": "2024-01-15",
  "notes": "Prayed at mosque"
}
```

#### `start_prayer_session`
Start a prayer session.

**Data:**
```json
{
  "prayerName": "FAJR",
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060
  }
}
```

#### `end_prayer_session`
End a prayer session.

**Data:**
```json
{
  "sessionId": "session_id",
  "completed": true,
  "notes": "Completed successfully"
}
```

### Server → Client Events

#### `prayer_times_response`
Prayer times data.

**Data:**
```json
{
  "success": true,
  "data": {
    "date": "2024-01-15",
    "prayers": {
      "fajr": "05:30",
      "dhuhr": "12:15",
      "asr": "15:45",
      "maghrib": "18:20",
      "isha": "19:45"
    }
  }
}
```

#### `prayer_reminder`
Prayer time reminder.

**Data:**
```json
{
  "prayerName": "FAJR",
  "prayerTime": "05:30",
  "reminderMinutes": 10,
  "message": "FAJR prayer time is in 10 minutes (05:30)",
  "timestamp": "2024-01-15T05:20:00Z"
}
```

---

## Community Events

### Client → Server Events

#### `create_post`
Create a new community post.

**Data:**
```json
{
  "title": "Post Title",
  "content": "Post content",
  "postType": "TEXT",
  "mediaUrls": [],
  "tags": ["islam", "prayer"],
  "isPublic": true
}
```

#### `create_comment`
Create a comment on a post.

**Data:**
```json
{
  "postId": "post_id",
  "content": "Comment content",
  "parentCommentId": "parent_comment_id"
}
```

#### `like_post`
Like a post.

**Data:**
```json
{
  "postId": "post_id"
}
```

#### `join_post_room`
Join a post's real-time room.

**Data:**
```json
{
  "postId": "post_id"
}
```

### Server → Client Events

#### `new_post`
New post created.

**Data:**
```json
{
  "post": {
    "id": "post_id",
    "title": "Post Title",
    "content": "Post content",
    "author": {
      "id": "user_id",
      "name": "John Doe"
    }
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

#### `new_comment`
New comment on post.

**Data:**
```json
{
  "postId": "post_id",
  "comment": {
    "id": "comment_id",
    "content": "Comment content",
    "author": {
      "id": "user_id",
      "name": "Jane Doe"
    }
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Chat Events

### Client → Server Events

#### `create_chat_room`
Create a new chat room.

**Data:**
```json
{
  "name": "Room Name",
  "type": "group",
  "participants": ["user_id_1", "user_id_2"],
  "isPrivate": true,
  "description": "Room description"
}
```

#### `join_chat_room`
Join a chat room.

**Data:**
```json
{
  "roomId": "room_id"
}
```

#### `send_message`
Send a message to a room.

**Data:**
```json
{
  "roomId": "room_id",
  "content": "Message content",
  "messageType": "text",
  "replyToId": "message_id",
  "mediaUrl": "https://example.com/image.jpg"
}
```

#### `typing_start`
Start typing indicator.

**Data:**
```json
{
  "roomId": "room_id",
  "isTyping": true
}
```

### Server → Client Events

#### `new_message`
New message in room.

**Data:**
```json
{
  "message": {
    "id": "message_id",
    "roomId": "room_id",
    "senderId": "user_id",
    "senderName": "John Doe",
    "content": "Message content",
    "messageType": "text",
    "timestamp": "2024-01-15T10:30:00Z"
  },
  "roomId": "room_id"
}
```

#### `user_typing`
User typing indicator.

**Data:**
```json
{
  "roomId": "room_id",
  "userId": "user_id",
  "userName": "John Doe",
  "isTyping": true
}
```

---

## Tasbih Events

### Client → Server Events

#### `create_tasbih_session`
Create a new tasbih counting session.

**Data:**
```json
{
  "tasbihName": "SubhanAllah",
  "targetCount": 33,
  "sessionDate": "2024-01-15"
}
```

#### `increment_tasbih`
Increment tasbih count.

**Data:**
```json
{
  "sessionId": "session_id",
  "increment": 1
}
```

#### `create_tasbih_group`
Create a group tasbih session.

**Data:**
```json
{
  "tasbihName": "SubhanAllah",
  "targetCount": 100,
  "isPublic": true
}
```

### Server → Client Events

#### `tasbih_session_created`
Tasbih session created successfully.

**Data:**
```json
{
  "success": true,
  "data": {
    "id": "session_id",
    "tasbihName": "SubhanAllah",
    "targetCount": 33,
    "currentCount": 0
  }
}
```

#### `tasbih_incremented`
Tasbih count updated.

**Data:**
```json
{
  "success": true,
  "sessionId": "session_id",
  "currentCount": 15,
  "targetCount": 33,
  "isCompleted": false,
  "increment": 1
}
```

---

## Duas Events

### Client → Server Events

#### `get_all_duas`
Get all duas with pagination.

**Data:**
```json
{
  "page": 1,
  "limit": 20
}
```

#### `get_duas_by_category`
Get duas by category.

**Data:**
```json
{
  "category": "morning",
  "page": 1,
  "limit": 20
}
```

#### `add_dua_favorite`
Add dua to favorites.

**Data:**
```json
{
  "duaId": "dua_id"
}
```

#### `share_dua`
Share a dua with other users.

**Data:**
```json
{
  "duaId": "dua_id",
  "targetUsers": ["user_id_1", "user_id_2"],
  "message": "Sharing this beautiful dua"
}
```

### Server → Client Events

#### `duas_response`
Duas data response.

**Data:**
```json
{
  "success": true,
  "data": {
    "duas": [
      {
        "id": "dua_id",
        "title": "Morning Dua",
        "arabicText": "اللهم أعني على ذكرك وشكرك وحسن عبادتك",
        "transliteration": "Allahumma a'inni 'ala dhikrika wa shukrika wa husni 'ibadatika",
        "translation": "O Allah, help me to remember You, thank You, and worship You in the best manner",
        "category": "morning"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150
    }
  }
}
```

#### `dua_shared`
Dua shared notification.

**Data:**
```json
{
  "duaId": "dua_id",
  "dua": {
    "title": "Morning Dua",
    "arabicText": "اللهم أعني على ذكرك وشكرك وحسن عبادتك"
  },
  "sharedBy": {
    "id": "user_id",
    "name": "John Doe"
  },
  "message": "Sharing this beautiful dua",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Notification Events

### Client → Server Events

#### `register_push_token`
Register device for push notifications.

**Data:**
```json
{
  "deviceToken": "fcm_device_token",
  "deviceType": "ANDROID"
}
```

#### `test_notification`
Send test notification.

**Data:**
```json
{
  "title": "Test Notification",
  "message": "This is a test notification"
}
```

#### `subscribe_topic`
Subscribe to notification topic.

**Data:**
```json
{
  "topic": "prayer_reminders"
}
```

### Server → Client Events

#### `real_time_notification`
Real-time notification.

**Data:**
```json
{
  "title": "Prayer Reminder",
  "message": "It's time for Maghrib prayer",
  "type": "info",
  "data": {
    "prayerName": "MAGHRIB",
    "prayerTime": "18:20"
  },
  "timestamp": "2024-01-15T18:20:00Z"
}
```

---

## Error Handling

All events can return error responses in this format:

```json
{
  "success": false,
  "message": "Error description",
  "code": "ERROR_CODE"
}
```

## Rate Limiting

- API endpoints: 100 requests per 15 minutes per IP
- Socket events: No specific rate limiting (handled by connection limits)

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error