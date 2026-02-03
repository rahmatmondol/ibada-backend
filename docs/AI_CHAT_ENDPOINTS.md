# AI Chat API Documentation

## Overview
The AI Chat API provides Islamic guidance through AI-powered conversations using Google's Gemini AI. It supports both REST API endpoints and real-time Socket.IO communication.

## Base URL
```
http://localhost:3000/api/v1/ai-chat
```

## Authentication
All endpoints require authentication via JWT token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

## Rate Limiting
- **General endpoints**: 100 requests per 15 minutes
- **Message sending**: 30 requests per minute  
- **Conversation creation**: 10 requests per hour

---

## REST API Endpoints

### 1. Create Conversation
**POST** `/conversations`

Creates a new AI chat conversation.

#### Request Body
```json
{
  "title": "Prayer Questions",
  "category": "prayer",
  "language": "en"
}
```

#### Parameters
- `title` (string, required): Conversation title (3-100 characters)
- `category` (string, required): One of: `prayer`, `quran`, `hadith`, `fiqh`, `general`
- `language` (string, optional): `en` or `ar` (default: `en`)

#### Response
```json
{
  "success": true,
  "data": {
    "conversation": {
      "id": "uuid",
      "title": "Prayer Questions",
      "category": "prayer",
      "language": "en",
      "userId": "user_uuid",
      "createdAt": "2025-01-20T10:00:00Z",
      "updatedAt": "2025-01-20T10:00:00Z",
      "messageCount": 0,
      "lastMessageAt": null
    }
  }
}
```

#### Error Responses
- `400`: Invalid input data
- `401`: Unauthorized
- `429`: Rate limit exceeded

---

### 2. Get User Conversations
**GET** `/conversations`

Retrieves user's conversations with pagination.

#### Query Parameters
- `page` (number, optional): Page number (default: 1)
- `limit` (number, optional): Items per page (1-50, default: 20)
- `category` (string, optional): Filter by category
- `search` (string, optional): Search in titles

#### Response
```json
{
  "success": true,
  "data": {
    "conversations": [
      {
        "id": "uuid",
        "title": "Prayer Questions",
        "category": "prayer",
        "language": "en",
        "messageCount": 5,
        "lastMessageAt": "2025-01-20T10:30:00Z",
        "createdAt": "2025-01-20T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "pages": 1
    }
  }
}
```

---

### 3. Get Conversation Details
**GET** `/conversations/:id`

Retrieves a specific conversation with its details.

#### Parameters
- `id` (string, required): Conversation UUID

#### Response
```json
{
  "success": true,
  "data": {
    "conversation": {
      "id": "uuid",
      "title": "Prayer Questions",
      "category": "prayer",
      "language": "en",
      "userId": "user_uuid",
      "messageCount": 5,
      "lastMessageAt": "2025-01-20T10:30:00Z",
      "createdAt": "2025-01-20T10:00:00Z",
      "updatedAt": "2025-01-20T10:30:00Z"
    }
  }
}
```

---

### 4. Update Conversation
**PUT** `/conversations/:id`

Updates conversation title or category.

#### Request Body
```json
{
  "title": "Updated Prayer Questions",
  "category": "fiqh"
}
```

#### Response
```json
{
  "success": true,
  "data": {
    "conversation": {
      "id": "uuid",
      "title": "Updated Prayer Questions",
      "category": "fiqh",
      "language": "en",
      "updatedAt": "2025-01-20T11:00:00Z"
    }
  }
}
```

---

### 5. Delete Conversation
**DELETE** `/conversations/:id`

Deletes a conversation and all its messages.

#### Response
```json
{
  "success": true,
  "message": "Conversation deleted successfully"
}
```

---

### 6. Send Message
**POST** `/conversations/:id/messages`

Sends a message to the AI and receives a response.

#### Request Body
```json
{
  "content": "What are the conditions for valid prayer?",
  "streaming": false
}
```

#### Parameters
- `content` (string, required): Message content (1-2000 characters)
- `streaming` (boolean, optional): Enable streaming response (default: false)

#### Response (Non-streaming)
```json
{
  "success": true,
  "data": {
    "userMessage": {
      "id": "uuid",
      "content": "What are the conditions for valid prayer?",
      "role": "user",
      "conversationId": "conv_uuid",
      "createdAt": "2025-01-20T10:15:00Z"
    },
    "aiMessage": {
      "id": "uuid",
      "content": "The conditions for valid prayer include...",
      "role": "assistant",
      "conversationId": "conv_uuid",
      "sources": ["Quran 2:238", "Sahih Bukhari 507"],
      "confidence": 0.95,
      "createdAt": "2025-01-20T10:15:30Z"
    }
  }
}
```

#### Response (Streaming)
```json
{
  "success": true,
  "data": {
    "userMessage": {
      "id": "uuid",
      "content": "What are the conditions for valid prayer?",
      "role": "user",
      "conversationId": "conv_uuid",
      "createdAt": "2025-01-20T10:15:00Z"
    },
    "streamingMessageId": "ai_msg_uuid"
  }
}
```

---

### 7. Get Conversation Messages
**GET** `/conversations/:id/messages`

Retrieves messages from a conversation.

#### Query Parameters
- `page` (number, optional): Page number (default: 1)
- `limit` (number, optional): Items per page (1-100, default: 50)
- `before` (string, optional): Get messages before this message ID
- `after` (string, optional): Get messages after this message ID

#### Response
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": "uuid",
        "content": "What are the conditions for valid prayer?",
        "role": "user",
        "conversationId": "conv_uuid",
        "createdAt": "2025-01-20T10:15:00Z"
      },
      {
        "id": "uuid",
        "content": "The conditions for valid prayer include...",
        "role": "assistant",
        "conversationId": "conv_uuid",
        "sources": ["Quran 2:238"],
        "confidence": 0.95,
        "createdAt": "2025-01-20T10:15:30Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 2,
      "pages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  }
}
```

---

### 8. Edit Message
**PUT** `/messages/:id`

Edits a user message (only user messages can be edited).

#### Request Body
```json
{
  "content": "What are the detailed conditions for valid prayer?"
}
```

#### Response
```json
{
  "success": true,
  "data": {
    "message": {
      "id": "uuid",
      "content": "What are the detailed conditions for valid prayer?",
      "role": "user",
      "conversationId": "conv_uuid",
      "editedAt": "2025-01-20T10:20:00Z",
      "updatedAt": "2025-01-20T10:20:00Z"
    }
  }
}
```

---

### 9. Delete Message
**DELETE** `/messages/:id`

Deletes a message (only user messages can be deleted).

#### Response
```json
{
  "success": true,
  "message": "Message deleted successfully"
}
```

---

### 10. Submit Feedback
**POST** `/feedback`

Submits feedback for an AI response.

#### Request Body
```json
{
  "messageId": "ai_message_uuid",
  "rating": 5,
  "type": "helpful",
  "comment": "Very accurate and detailed response"
}
```

#### Parameters
- `messageId` (string, required): AI message UUID
- `rating` (number, required): Rating 1-5
- `type` (string, required): One of: `helpful`, `accurate`, `inappropriate`, `incorrect`
- `comment` (string, optional): Feedback comment (max 500 characters)

#### Response
```json
{
  "success": true,
  "data": {
    "feedback": {
      "id": "uuid",
      "messageId": "ai_message_uuid",
      "userId": "user_uuid",
      "rating": 5,
      "type": "helpful",
      "comment": "Very accurate and detailed response",
      "createdAt": "2025-01-20T10:25:00Z"
    }
  }
}
```

---

### 11. Get Conversation Suggestions
**GET** `/suggestions`

Gets AI-generated conversation starter suggestions.

#### Query Parameters
- `category` (string, optional): Filter by category
- `language` (string, optional): Response language (`en` or `ar`)

#### Response
```json
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "title": "Prayer Times",
        "description": "Learn about prayer timing and calculations",
        "category": "prayer",
        "prompt": "Can you explain how prayer times are calculated?"
      },
      {
        "title": "Quran Recitation",
        "description": "Guidelines for proper Quran recitation",
        "category": "quran",
        "prompt": "What are the rules for proper Quran recitation?"
      }
    ]
  }
}
```

---

### 12. Get Analytics
**GET** `/analytics`

Gets conversation analytics for the user.

#### Query Parameters
- `period` (string, optional): `day`, `week`, `month` (default: `week`)

#### Response
```json
{
  "success": true,
  "data": {
    "analytics": {
      "totalConversations": 15,
      "totalMessages": 120,
      "averageMessagesPerConversation": 8,
      "categoriesBreakdown": {
        "prayer": 5,
        "quran": 4,
        "hadith": 3,
        "fiqh": 2,
        "general": 1
      },
      "period": "week",
      "periodStart": "2025-01-13T00:00:00Z",
      "periodEnd": "2025-01-20T23:59:59Z"
    }
  }
}
```

---

## Socket.IO Events

### Connection
Connect to the Socket.IO server with authentication:

```javascript
const socket = io('http://localhost:3000', {
  auth: {
    token: 'your_jwt_token'
  }
});
```

### Client Events (Emit)

#### 1. join_conversation
Join a conversation room for real-time updates.

```javascript
socket.emit('join_conversation', {
  conversationId: 'conversation_uuid'
});
```

**Response:**
```javascript
socket.on('conversation_joined', {
  conversationId: 'conversation_uuid',
  message: 'Joined conversation successfully'
});
```

---

#### 2. leave_conversation
Leave a conversation room.

```javascript
socket.emit('leave_conversation', {
  conversationId: 'conversation_uuid'
});
```

**Response:**
```javascript
socket.on('conversation_left', {
  conversationId: 'conversation_uuid',
  message: 'Left conversation successfully'
});
```

---

#### 3. send_message
Send a message in real-time.

```javascript
socket.emit('send_message', {
  conversationId: 'conversation_uuid',
  content: 'What are the pillars of Islam?',
  streaming: true
});
```

**Response:**
```javascript
socket.on('message_sent', {
  userMessage: {
    id: 'uuid',
    content: 'What are the pillars of Islam?',
    role: 'user',
    conversationId: 'conversation_uuid',
    createdAt: '2025-01-20T10:15:00Z'
  }
});
```

---

#### 4. send_streaming_message
Send a message with streaming AI response.

```javascript
socket.emit('send_streaming_message', {
  conversationId: 'conversation_uuid',
  content: 'Explain the importance of Hajj'
});
```

**Responses:**
```javascript
// Initial response
socket.on('streaming_started', {
  messageId: 'ai_message_uuid',
  conversationId: 'conversation_uuid'
});

// Streaming chunks
socket.on('streaming_chunk', {
  messageId: 'ai_message_uuid',
  chunk: 'Hajj is one of the five pillars...',
  isComplete: false
});

// Final response
socket.on('streaming_complete', {
  messageId: 'ai_message_uuid',
  fullContent: 'Complete AI response...',
  sources: ['Quran 3:97'],
  confidence: 0.92
});
```

---

#### 5. typing_start
Indicate user is typing.

```javascript
socket.emit('typing_start', {
  conversationId: 'conversation_uuid'
});
```

---

#### 6. typing_stop
Indicate user stopped typing.

```javascript
socket.emit('typing_stop', {
  conversationId: 'conversation_uuid'
});
```

---

#### 7. message_reaction
React to a message.

```javascript
socket.emit('message_reaction', {
  messageId: 'message_uuid',
  reaction: 'helpful' // 'helpful', 'like', 'dislike'
});
```

**Response:**
```javascript
socket.on('reaction_added', {
  messageId: 'message_uuid',
  reaction: 'helpful',
  userId: 'user_uuid'
});
```

---

#### 8. conversation_status
Update conversation status.

```javascript
socket.emit('conversation_status', {
  conversationId: 'conversation_uuid',
  status: 'active' // 'active', 'archived'
});
```

### Server Events (Listen)

#### 1. new_message
Receive new messages in joined conversations.

```javascript
socket.on('new_message', (data) => {
  console.log('New message:', data.message);
  // data.message contains full message object
});
```

---

#### 2. user_typing
Receive typing indicators from other users.

```javascript
socket.on('user_typing', (data) => {
  console.log(`User ${data.userId} is typing in conversation ${data.conversationId}`);
});
```

---

#### 3. user_stopped_typing
Receive when user stops typing.

```javascript
socket.on('user_stopped_typing', (data) => {
  console.log(`User ${data.userId} stopped typing`);
});
```

---

#### 4. conversation_updated
Receive conversation updates.

```javascript
socket.on('conversation_updated', (data) => {
  console.log('Conversation updated:', data.conversation);
});
```

---

#### 5. error
Receive error messages.

```javascript
socket.on('error', (error) => {
  console.error('Socket error:', error.message);
});
```

---

## Error Codes

| Code | Description |
|------|-------------|
| 400 | Bad Request - Invalid input data |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Access denied |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Resource already exists |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |

## Content Guidelines

### Supported Categories
- **prayer**: Prayer-related questions and guidance
- **quran**: Quran interpretation and understanding
- **hadith**: Hadith explanations and authenticity
- **fiqh**: Islamic jurisprudence and rulings
- **general**: General Islamic knowledge and guidance

### Content Filtering
The AI automatically filters content to ensure:
- Islamic appropriateness
- Respectful language
- Authentic religious guidance
- No controversial or divisive topics

### Language Support
- **English (en)**: Full support
- **Arabic (ar)**: Full support with proper RTL formatting

## Rate Limits

| Endpoint | Limit |
|----------|-------|
| General API | 100 requests / 15 minutes |
| Send Message | 30 requests / minute |
| Create Conversation | 10 requests / hour |
| Socket.IO Events | 60 events / minute |

## Examples

### Complete Conversation Flow

```javascript
// 1. Create conversation
const conversation = await fetch('/api/v1/ai-chat/conversations', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    title: 'Prayer Questions',
    category: 'prayer',
    language: 'en'
  })
});

// 2. Join via Socket.IO
socket.emit('join_conversation', {
  conversationId: conversation.data.conversation.id
});

// 3. Send message
socket.emit('send_streaming_message', {
  conversationId: conversation.data.conversation.id,
  content: 'What are the conditions for valid prayer?'
});

// 4. Listen for streaming response
socket.on('streaming_chunk', (data) => {
  console.log('AI Response chunk:', data.chunk);
});

// 5. Submit feedback
await fetch('/api/v1/ai-chat/feedback', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    messageId: aiMessageId,
    rating: 5,
    type: 'helpful',
    comment: 'Very detailed and accurate'
  })
});
```

---

*Last updated: January 2025*