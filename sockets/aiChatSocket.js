const jwt = require('jsonwebtoken');
const { getPrismaClient } = require('../config/database');
const aiChatService = require('../services/aiChatService');
const { ApiError } = require('../utils/apiError');

class AIChatSocket {
  constructor(io) {
    this.io = io;
    this.prisma = getPrismaClient();
    this.userSockets = new Map(); // Track user connections
    this.rateLimitMap = new Map(); // Rate limiting per user
    this.setupSocketHandlers();
  }

  setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`Socket connected: ${socket.id}`);
      
      // Authenticate socket connection
      this.authenticateSocket(socket, (user) => {
        if (user) {
          this.handleAuthenticatedConnection(socket, user);
        } else {
          socket.emit('error', { message: 'Authentication failed' });
          socket.disconnect();
        }
      });
    });
  }

  authenticateSocket(socket, callback) {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      console.log('No token provided for socket authentication');
      return callback(null);
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('Socket JWT decoded successfully:', {
        userId: decoded.userId,
        email: decoded.email
      });
      callback(decoded);
    } catch (error) {
      console.error('Socket authentication error:', error);
      callback(null);
    }
  }

  handleAuthenticatedConnection(socket, user) {
    const userId = user.userId;
    
    console.log('Handling authenticated connection:', {
      socketId: socket.id,
      userId: userId,
      userEmail: user.email
    });
    
    // Store user socket mapping
    this.userSockets.set(userId, socket.id);
    socket.userId = userId;
    
    console.log(`User ${userId} connected with socket ${socket.id}`);

    // Join user to their personal room
    socket.join(`user_${userId}`);

    // Send connection confirmation
    socket.emit('connected', {
      message: 'Connected to AI Chat',
      userId: userId,
      timestamp: new Date().toISOString()
    });

    // Handle joining conversation rooms
    socket.on('join_conversation', (data) => {
      this.handleJoinConversation(socket, userId, data);
    });

    // Handle leaving conversation rooms
    socket.on('leave_conversation', (data) => {
      this.handleLeaveConversation(socket, userId, data);
    });

    // Handle sending messages
    socket.on('send_message', (data) => {
      this.handleSendMessage(socket, userId, data);
    });

    // Handle streaming message requests
    socket.on('send_message_stream', (data) => {
      this.handleSendMessageStream(socket, userId, data);
    });

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      this.handleTypingStart(socket, userId, data);
    });

    socket.on('typing_stop', (data) => {
      this.handleTypingStop(socket, userId, data);
    });

    // Handle message reactions
    socket.on('message_reaction', (data) => {
      this.handleMessageReaction(socket, userId, data);
    });

    // Handle conversation status updates
    socket.on('conversation_status', (data) => {
      this.handleConversationStatus(socket, userId, data);
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      this.handleDisconnection(socket, userId);
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`Socket error for user ${userId}:`, error);
    });
  }

  async handleJoinConversation(socket, userId, data) {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        return socket.emit('error', { message: 'Conversation ID is required' });
      }

      // Verify user has access to conversation
      const conversation = await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId: userId,
          isActive: true
        }
      });

      if (!conversation) {
        return socket.emit('error', { message: 'Conversation not found or access denied' });
      }

      // Join conversation room
      socket.join(`conversation_${conversationId}`);
      
      socket.emit('conversation_joined', {
        conversationId,
        message: 'Joined conversation successfully',
        timestamp: new Date().toISOString()
      });

      console.log(`User ${userId} joined conversation ${conversationId}`);
    } catch (error) {
      console.error('Error joining conversation:', error);
      socket.emit('error', { message: 'Failed to join conversation' });
    }
  }

  handleLeaveConversation(socket, userId, data) {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        return socket.emit('error', { message: 'Conversation ID is required' });
      }

      // Leave conversation room
      socket.leave(`conversation_${conversationId}`);
      
      socket.emit('conversation_left', {
        conversationId,
        message: 'Left conversation successfully',
        timestamp: new Date().toISOString()
      });

      console.log(`User ${userId} left conversation ${conversationId}`);
    } catch (error) {
      console.error('Error leaving conversation:', error);
      socket.emit('error', { message: 'Failed to leave conversation' });
    }
  }

  async handleSendMessage(socket, userId, data) {
    try {
      const { conversationId, content, messageType = 'TEXT', language = 'en' } = data;

      // Additional validation for userId
      if (!userId) {
        console.error('UserId is undefined in handleSendMessage');
        return socket.emit('error', { 
          message: 'Authentication error: User ID not found',
          type: 'AUTH_ERROR'
        });
      }

      // Rate limiting check
      if (!this.checkRateLimit(userId, 'message')) {
        return socket.emit('error', { 
          message: 'Rate limit exceeded. Please slow down.',
          type: 'RATE_LIMIT'
        });
      }

      // Validate input
      if (!conversationId || !content) {
        return socket.emit('error', { message: 'Conversation ID and content are required' });
      }

      // Validate user input
      const inputValidation = aiChatService.validateUserInput(content);
      if (!inputValidation.isValid) {
        return socket.emit('error', { 
          message: inputValidation.reason,
          type: 'VALIDATION_ERROR'
        });
      }

      // Verify conversation access
      const conversation = await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId: userId,
          isActive: true
        }
      });

      if (!conversation) {
        return socket.emit('error', { message: 'Conversation not found or access denied' });
      }

      // Emit message received confirmation
      socket.emit('message_received', {
        conversationId,
        tempId: data.tempId,
        timestamp: new Date().toISOString()
      });

      // Get conversation history for context
      const conversationHistory = await this.prisma.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: 'asc' },
        take: 10
      });

      // Create user message
      const userMessage = await this.prisma.message.create({
        data: {
          conversationId,
          userId,
          content,
          messageType,
          isFromUser: true
        }
      });

      // Broadcast user message to conversation room
      this.io.to(`conversation_${conversationId}`).emit('new_message', {
        message: userMessage,
        conversationId,
        timestamp: new Date().toISOString()
      });

      // Show AI typing indicator
      this.io.to(`conversation_${conversationId}`).emit('ai_typing', {
        conversationId,
        isTyping: true
      });

      // Generate AI response
      const aiResponse = await aiChatService.generateIslamicResponse(
        content,
        conversationHistory,
        language
      );

      // Create AI response message
      const aiMessage = await this.prisma.message.create({
        data: {
          conversationId,
          userId,
          content: aiResponse.content,
          messageType: 'TEXT',
          isFromUser: false,
          aiModel: aiResponse.aiModel,
          sources: aiResponse.sources ? JSON.stringify(aiResponse.sources) : null,
          metadata: JSON.stringify(aiResponse.metadata)
        }
      });

      // Update conversation
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: {
          messageCount: { increment: 2 },
          lastMessageAt: new Date()
        }
      });

      // Hide AI typing indicator
      this.io.to(`conversation_${conversationId}`).emit('ai_typing', {
        conversationId,
        isTyping: false
      });

      // Broadcast AI response to conversation room
      this.io.to(`conversation_${conversationId}`).emit('new_message', {
        message: {
          ...aiMessage,
          sources: aiResponse.sources,
          metadata: aiResponse.metadata
        },
        conversationId,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { 
        message: 'Failed to send message',
        type: 'SERVER_ERROR'
      });
    }
  }

  async handleSendMessageStream(socket, userId, data) {
    try {
      const { conversationId, content, messageType = 'TEXT', language = 'en' } = data;
      console.log('handleSendMessageStream data:', data);
      // Rate limiting check
      if (!this.checkRateLimit(userId, 'stream')) {
        return socket.emit('error', { 
          message: 'Rate limit exceeded. Please slow down.',
          type: 'RATE_LIMIT'
        });
      }

      // Validate input
      if (!conversationId || !content) {
        return socket.emit('error', { message: 'Conversation ID and content are required' });
      }

      // Validate user input
      const inputValidation = aiChatService.validateUserInput(content);
      if (!inputValidation.isValid) {
        return socket.emit('error', { 
          message: inputValidation.reason,
          type: 'VALIDATION_ERROR'
        });
      }

      // Verify conversation access
      const conversation = await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId: userId,
          isActive: true
        }
      });

      if (!conversation) {
        return socket.emit('error', { message: 'Conversation not found or access denied' });
      }

      // Get conversation history
      const conversationHistory = await this.prisma.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: 'asc' },
        take: 10
      });

      // Create user message
      const userMessage = await this.prisma.message.create({
        data: {
          conversationId,
          userId,
          content,
          messageType,
          isFromUser: true
        }
      });

      // Broadcast user message
      this.io.to(`conversation_${conversationId}`).emit('new_message', {
        message: userMessage,
        conversationId,
        timestamp: new Date().toISOString()
      });

      // Start streaming response
      socket.emit('stream_start', {
        conversationId,
        messageId: `temp_${Date.now()}`,
        timestamp: new Date().toISOString()
      });

      // Generate streaming AI response with callback
      const streamCallback = (chunk) => {
        // Emit each chunk as it's generated
        socket.emit('stream_chunk', {
          conversationId,
          chunk: chunk,
          timestamp: new Date().toISOString()
        });
      };

      const streamResponse = await aiChatService.generateStreamingResponse(
        content,
        conversationHistory,
        language,
        streamCallback
      );

      // Create final AI message
      const aiMessage = await this.prisma.message.create({
        data: {
          conversationId,
          userId,
          content: streamResponse.content,
          messageType: 'TEXT',
          isFromUser: false,
          aiModel: streamResponse.aiModel,
          sources: streamResponse.sources ? JSON.stringify(streamResponse.sources) : null,
          metadata: JSON.stringify(streamResponse.metadata)
        }
      });

      // Update conversation
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: {
          messageCount: { increment: 2 },
          lastMessageAt: new Date()
        }
      });

      // End streaming
      socket.emit('stream_end', {
        conversationId,
        message: {
          ...aiMessage,
          sources: streamResponse.sources,
          metadata: streamResponse.metadata
        },
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in streaming message:', error);
      socket.emit('stream_error', { 
        message: 'Failed to generate streaming response',
        type: 'STREAM_ERROR'
      });
    }
  }

  handleTypingStart(socket, userId, data) {
    const { conversationId } = data;
    
    if (!conversationId) {
      return socket.emit('error', { message: 'Conversation ID is required' });
    }

    // Broadcast typing indicator to others in the conversation
    socket.to(`conversation_${conversationId}`).emit('user_typing', {
      conversationId,
      userId,
      isTyping: true,
      timestamp: new Date().toISOString()
    });
  }

  handleTypingStop(socket, userId, data) {
    const { conversationId } = data;
    
    if (!conversationId) {
      return socket.emit('error', { message: 'Conversation ID is required' });
    }

    // Broadcast typing stop to others in the conversation
    socket.to(`conversation_${conversationId}`).emit('user_typing', {
      conversationId,
      userId,
      isTyping: false,
      timestamp: new Date().toISOString()
    });
  }

  async handleMessageReaction(socket, userId, data) {
    try {
      const { messageId, conversationId, reaction } = data;

      if (!messageId || !conversationId || !reaction) {
        return socket.emit('error', { message: 'Message ID, conversation ID, and reaction are required' });
      }

      // Verify message exists and user has access
      const message = await this.prisma.message.findFirst({
        where: {
          id: messageId,
          conversationId: conversationId
        }
      });

      if (!message) {
        return socket.emit('error', { message: 'Message not found' });
      }

      // Broadcast reaction to conversation room
      this.io.to(`conversation_${conversationId}`).emit('message_reaction', {
        messageId,
        conversationId,
        userId,
        reaction,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error handling message reaction:', error);
      socket.emit('error', { message: 'Failed to process reaction' });
    }
  }

  handleConversationStatus(socket, userId, data) {
    const { conversationId, status } = data;
    
    if (!conversationId || !status) {
      return socket.emit('error', { message: 'Conversation ID and status are required' });
    }

    // Broadcast status update to conversation room
    socket.to(`conversation_${conversationId}`).emit('conversation_status_update', {
      conversationId,
      userId,
      status,
      timestamp: new Date().toISOString()
    });
  }

  handleDisconnection(socket, userId) {
    console.log(`User ${userId} disconnected from socket ${socket.id}`);
    
    // Remove user from socket mapping
    this.userSockets.delete(userId);
    
    // Clean up rate limiting data
    this.rateLimitMap.delete(userId);
  }

  checkRateLimit(userId, type) {
    const now = Date.now();
    const userLimits = this.rateLimitMap.get(userId) || {};
    
    const limits = {
      message: { window: 60000, max: 100 }, // 100 messages per minute (increased from 20)
      stream: { window: 300000, max: 25 }   // 25 streams per 5 minutes (increased from 5)
    };
    
    const limit = limits[type];
    if (!limit) return true;
    
    const typeKey = `${type}_requests`;
    const timeKey = `${type}_window_start`;
    
    if (!userLimits[timeKey] || now - userLimits[timeKey] > limit.window) {
      userLimits[timeKey] = now;
      userLimits[typeKey] = 1;
    } else {
      userLimits[typeKey] = (userLimits[typeKey] || 0) + 1;
    }
    
    this.rateLimitMap.set(userId, userLimits);
    
    return userLimits[typeKey] <= limit.max;
  }

  // Utility method to send message to specific user
  sendToUser(userId, event, data) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.io.to(socketId).emit(event, data);
    }
  }

  // Utility method to send message to conversation
  sendToConversation(conversationId, event, data) {
    this.io.to(`conversation_${conversationId}`).emit(event, data);
  }
}

module.exports = AIChatSocket;