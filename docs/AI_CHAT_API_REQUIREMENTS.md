# AI Chat API Requirements Documentation

## Table of Contents
1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Authentication & Security](#authentication--security)
4. [API Endpoints](#api-endpoints)
5. [Data Models](#data-models)
6. [Real-time Features](#real-time-features)
7. [AI Integration](#ai-integration)
8. [Performance Requirements](#performance-requirements)
9. [Security & Compliance](#security--compliance)
10. [Implementation Guidelines](#implementation-guidelines)

## Overview

### Project Description
The AI Chat API provides intelligent Islamic guidance and conversation capabilities for the Ibadah app. It enables users to ask questions about Islam, get religious guidance, and engage in meaningful conversations about Islamic topics.

### Core Features
- **Islamic Knowledge Base**: AI trained on Quran, Hadith, and Islamic scholarship
- **Real-time Conversations**: Instant messaging with AI responses
- **Multi-language Support**: Arabic, English, and other languages
- **Source Citations**: References to authentic Islamic sources
- **Conversation Management**: Save, organize, and revisit conversations
- **Content Filtering**: Ensures responses align with Islamic principles

### API Architecture
- **Base URL**: `http://72.60.125.207/api/v1/ai-chat`
- **Protocol**: HTTP/HTTPS with WebSocket support
- **Data Format**: JSON
- **Authentication**: JWT Bearer tokens
- **Real-time**: WebSocket for streaming responses

## System Architecture

### Technical Stack Requirements
- **Backend**: Node.js 18+ with Express.js or FastAPI
- **AI Integration**: OpenAI GPT-4 or custom Islamic AI model
- **Database**: MongoDB for conversation storage
- **Cache**: Redis for response caching and session management
- **Real-time**: Socket.IO for WebSocket connections
- **Queue**: Bull/Agenda for background processing

### Infrastructure Requirements
- **Response Time**: < 500ms for cached responses, < 3s for AI generation
- **Throughput**: Support 500+ concurrent conversations
- **Availability**: 99.9% uptime
- **Scalability**: Auto-scaling based on conversation load

## Authentication & Security

### Authentication Requirements
- JWT Bearer token authentication for all endpoints
- User session validation for conversation access
- Rate limiting per user and IP address

### Security Measures
- Input sanitization and validation
- Content filtering for inappropriate queries
- Response validation for Islamic compliance
- Conversation privacy and data protection
- Audit logging for all AI interactions

### Rate Limiting
```
Conversation Creation: 10 per hour per user
Message Sending: 60 per hour per user
Conversation Retrieval: 100 per hour per user
Feedback Submission: 20 per hour per user
```

## API Endpoints

### Conversation Management

#### Create New Conversation
```http
POST /conversations
```

**Headers:**
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "Questions about Prayer",
  "category": "SALAH",
  "initialMessage": "What are the conditions for valid prayer?"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "conversation": {
      "id": "conv_123456789",
      "userId": "user_123",
      "title": "Questions about Prayer",
      "category": "SALAH",
      "isActive": true,
      "messageCount": 1,
      "lastMessageAt": "2024-01-15T10:30:00Z",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  }
}
```

#### Get User Conversations
```http
GET /conversations?page=1&limit=20&category=SALAH&search=prayer
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20, max: 50)
- `category` (optional): Filter by category
- `search` (optional): Search in conversation titles
- `sortBy` (optional): Sort by 'lastMessageAt' or 'createdAt'
- `sortOrder` (optional): 'asc' or 'desc' (default: 'desc')

**Response:**
```json
{
  "success": true,
  "data": {
    "conversations": [
      {
        "id": "conv_123456789",
        "title": "Questions about Prayer",
        "category": "SALAH",
        "messageCount": 15,
        "lastMessageAt": "2024-01-15T10:30:00Z",
        "lastMessage": {
          "content": "Thank you for the explanation about prayer times.",
          "isFromUser": true
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "pages": 3
    }
  }
}
```

#### Get Specific Conversation
```http
GET /conversations/{conversationId}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "conversation": {
      "id": "conv_123456789",
      "title": "Questions about Prayer",
      "category": "SALAH",
      "isActive": true,
      "messageCount": 15,
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T12:45:00Z"
    }
  }
}
```

#### Update Conversation
```http
PUT /conversations/{conversationId}
```

**Request Body:**
```json
{
  "title": "Updated Prayer Questions",
  "category": "SALAH"
}
```

#### Delete Conversation
```http
DELETE /conversations/{conversationId}
```

**Response:**
```json
{
  "success": true,
  "message": "Conversation deleted successfully"
}
```

### Message Management

#### Send Message
```http
POST /conversations/{conversationId}/messages
```

**Request Body:**
```json
{
  "content": "What are the pillars of Islam?",
  "messageType": "TEXT",
  "language": "en"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": {
      "id": "msg_123456789",
      "conversationId": "conv_123456789",
      "content": "What are the pillars of Islam?",
      "messageType": "TEXT",
      "isFromUser": true,
      "createdAt": "2024-01-15T10:30:00Z"
    },
    "aiResponse": {
      "id": "msg_987654321",
      "conversationId": "conv_123456789",
      "content": "The five pillars of Islam are: 1. Shahada (Declaration of Faith)...",
      "messageType": "TEXT",
      "isFromUser": false,
      "aiModel": "gpt-4-islamic",
      "sources": [
        {
          "type": "QURAN",
          "reference": "Quran 2:177",
          "text": "Righteousness is not that you turn your faces..."
        }
      ],
      "confidence": 0.95,
      "createdAt": "2024-01-15T10:30:03Z"
    }
  }
}
```

#### Get Conversation Messages
```http
GET /conversations/{conversationId}/messages?page=1&limit=50
```

**Response:**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": "msg_123456789",
        "content": "What are the pillars of Islam?",
        "messageType": "TEXT",
        "isFromUser": true,
        "createdAt": "2024-01-15T10:30:00Z"
      },
      {
        "id": "msg_987654321",
        "content": "The five pillars of Islam are...",
        "messageType": "TEXT",
        "isFromUser": false,
        "aiModel": "gpt-4-islamic",
        "sources": [...],
        "createdAt": "2024-01-15T10:30:03Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 30,
      "pages": 1
    }
  }
}
```

#### Edit Message
```http
PUT /conversations/{conversationId}/messages/{messageId}
```

**Request Body:**
```json
{
  "content": "What are the five pillars of Islam?"
}
```

#### Delete Message
```http
DELETE /conversations/{conversationId}/messages/{messageId}
```

### Feedback & Suggestions

#### Submit Feedback
```http
POST /feedback
```

**Request Body:**
```json
{
  "messageId": "msg_987654321",
  "conversationId": "conv_123456789",
  "rating": 5,
  "feedbackType": "HELPFUL",
  "comment": "Very informative and accurate response",
  "categories": ["ACCURACY", "COMPLETENESS"]
}
```

#### Get Conversation Starters
```http
GET /suggestions?category=GENERAL&language=en
```

**Response:**
```json
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "id": "sugg_1",
        "category": "SALAH",
        "title": "Prayer Times",
        "question": "How do I calculate prayer times for my location?",
        "tags": ["prayer", "times", "calculation"]
      },
      {
        "id": "sugg_2",
        "category": "QURAN",
        "title": "Quran Recitation",
        "question": "What are the rules for proper Quran recitation?",
        "tags": ["quran", "recitation", "tajweed"]
      }
    ]
  }
}
```

### Analytics & Insights

#### Get Conversation Analytics
```http
GET /analytics/conversations
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalConversations": 156,
    "totalMessages": 2340,
    "averageMessagesPerConversation": 15,
    "topCategories": [
      {"category": "SALAH", "count": 45},
      {"category": "QURAN", "count": 38}
    ],
    "responseTime": {
      "average": 2.3,
      "median": 1.8
    }
  }
}
```

## Data Models

### Conversation Model
```json
{
  "id": "string",
  "userId": "string",
  "title": "string",
  "category": "enum",
  "isActive": "boolean",
  "messageCount": "number",
  "lastMessageAt": "datetime",
  "metadata": {
    "language": "string",
    "userLocation": "string",
    "deviceType": "string"
  },
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### Message Model
```json
{
  "id": "string",
  "conversationId": "string",
  "userId": "string",
  "content": "string",
  "messageType": "enum",
  "isFromUser": "boolean",
  "aiModel": "string",
  "sources": [
    {
      "type": "enum",
      "reference": "string",
      "text": "string",
      "url": "string"
    }
  ],
  "metadata": {
    "language": "string",
    "confidence": "number",
    "processingTime": "number",
    "tokens": "number"
  },
  "feedback": {
    "rating": "number",
    "feedbackType": "enum",
    "comment": "string"
  },
  "isEdited": "boolean",
  "editHistory": "array",
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### Feedback Model
```json
{
  "id": "string",
  "userId": "string",
  "messageId": "string",
  "conversationId": "string",
  "rating": "number",
  "feedbackType": "enum",
  "comment": "string",
  "categories": "array",
  "isResolved": "boolean",
  "createdAt": "datetime"
}
```

## Real-time Features

### WebSocket Events

#### Client → Server Events

##### Join Conversation
```javascript
socket.emit('join_conversation', {
  conversationId: 'conv_123456789',
  userId: 'user_123'
});
```

##### Send Message
```javascript
socket.emit('send_message', {
  conversationId: 'conv_123456789',
  content: 'What is the meaning of Tawhid?',
  messageType: 'TEXT',
  language: 'en'
});
```

##### Typing Indicator
```javascript
socket.emit('typing_start', {
  conversationId: 'conv_123456789'
});

socket.emit('typing_stop', {
  conversationId: 'conv_123456789'
});
```

#### Server → Client Events

##### Message Received
```javascript
socket.on('message_received', (data) => {
  // User message confirmation
  console.log(data.message);
});
```

##### AI Response Stream
```javascript
socket.on('ai_response_stream', (data) => {
  // Streaming AI response
  console.log(data.chunk);
});
```

##### AI Response Complete
```javascript
socket.on('ai_response_complete', (data) => {
  // Complete AI response with metadata
  console.log(data.message);
});
```

##### Typing Indicator
```javascript
socket.on('user_typing', (data) => {
  // Another user is typing
  console.log(`${data.userId} is typing...`);
});
```

## AI Integration

### AI Model Requirements
- **Primary Model**: GPT-4 with Islamic knowledge fine-tuning
- **Fallback Model**: GPT-3.5-turbo for basic queries
- **Specialized Models**: Arabic language model for Arabic queries
- **Knowledge Base**: Quran, Hadith, Islamic jurisprudence

### Response Generation
1. **Input Processing**: Sanitize and validate user input
2. **Context Building**: Include conversation history and Islamic context
3. **AI Query**: Send to appropriate AI model with Islamic prompts
4. **Response Validation**: Check for Islamic compliance and accuracy
5. **Source Attribution**: Add relevant Quran/Hadith references
6. **Response Streaming**: Stream response in real-time to user

### Content Filtering
- **Input Filtering**: Block inappropriate or non-Islamic queries
- **Output Validation**: Ensure responses align with Islamic principles
- **Source Verification**: Validate Islamic source citations
- **Language Detection**: Detect and respond in appropriate language

### Prompt Engineering
```
System Prompt: "You are an Islamic AI assistant with deep knowledge of Quran, Hadith, and Islamic jurisprudence. Provide accurate, authentic responses based on Islamic sources. Always cite your sources and acknowledge when you're uncertain."

Context: "Previous conversation: [conversation_history]"

User Query: "[user_message]"

Instructions:
- Provide authentic Islamic guidance
- Cite Quran verses and Hadith when relevant
- Acknowledge different scholarly opinions when applicable
- Be respectful and humble in responses
- If unsure, recommend consulting a qualified Islamic scholar
```

## Performance Requirements

### Response Time Targets
- **Message Sending**: < 100ms
- **AI Response Generation**: < 3 seconds
- **Conversation Loading**: < 200ms
- **Message History**: < 300ms
- **Search**: < 500ms

### Caching Strategy
- **Conversation Cache**: 1 hour TTL
- **Message Cache**: 24 hours TTL
- **AI Response Cache**: 7 days TTL for common queries
- **User Session Cache**: 30 minutes TTL

### Optimization Techniques
- **Response Caching**: Cache common Islamic Q&A
- **Connection Pooling**: Efficient database connections
- **Message Pagination**: Load messages in chunks
- **Lazy Loading**: Load conversation details on demand

## Security & Compliance

### Data Protection
- **Encryption**: All data encrypted at rest and in transit
- **Privacy**: User conversations are private and secure
- **Retention**: Configurable message retention policies
- **Anonymization**: Option to anonymize conversation data

### Content Moderation
- **Automated Filtering**: AI-powered content filtering
- **Manual Review**: Human review for flagged content
- **Reporting System**: Users can report inappropriate responses
- **Audit Trail**: Complete audit log of all interactions

### Compliance Requirements
- **GDPR**: Full GDPR compliance for EU users
- **COPPA**: Child protection for users under 13
- **Islamic Guidelines**: Responses must align with Islamic principles
- **Data Sovereignty**: Respect local data protection laws

## Implementation Guidelines

### Development Phases

#### Phase 1: Core Functionality (4 weeks)
- Basic conversation management
- Simple AI integration
- Message sending/receiving
- User authentication

#### Phase 2: Enhanced Features (3 weeks)
- Real-time messaging with WebSocket
- Message editing and deletion
- Conversation categorization
- Basic feedback system

#### Phase 3: Advanced Features (3 weeks)
- AI response streaming
- Source citations
- Advanced search and filtering
- Analytics and insights

#### Phase 4: Optimization (2 weeks)
- Performance optimization
- Caching implementation
- Security hardening
- Load testing

### Testing Strategy
- **Unit Tests**: All API endpoints and functions
- **Integration Tests**: AI model integration
- **Load Tests**: Concurrent conversation handling
- **Security Tests**: Authentication and authorization
- **Islamic Content Tests**: Response accuracy validation

### Monitoring & Observability
- **API Metrics**: Response times, error rates, throughput
- **AI Metrics**: Response quality, accuracy, user satisfaction
- **Business Metrics**: Conversation engagement, user retention
- **Error Tracking**: Comprehensive error logging and alerting

### Deployment Requirements
- **Environment**: Docker containers with Kubernetes
- **Scaling**: Auto-scaling based on conversation load
- **Monitoring**: Prometheus and Grafana for metrics
- **Logging**: Centralized logging with ELK stack
- **Backup**: Automated database backups

---

*This document provides comprehensive requirements for implementing the AI Chat API for the Ibadah application, focusing on Islamic guidance and authentic religious conversations.*