const { getPrismaClient } = require('../config/database');
const aiChatService = require('../services/aiChatService');
const { ApiError } = require('../utils/apiError');

const prisma = getPrismaClient();

class AIChatController {

  /**
   * Create a new conversation
   */
  async createConversation(req, res, next) {
    try {
      const { title, category = 'GENERAL', initialMessage } = req.body;
      const userId = req.user.id;

      // Validate input
      if (!title || !initialMessage) {
        throw new ApiError(400, 'Title and initial message are required');
      }

      // Validate user input
      const inputValidation = aiChatService.validateUserInput(initialMessage);
      if (!inputValidation.isValid) {
        throw new ApiError(400, inputValidation.reason);
      }

      // Create conversation
      const conversation = await prisma.conversation.create({
        data: {
          userId,
          title,
          category,
          messageCount: 1,
          lastMessageAt: new Date(),
          metadata: JSON.stringify({
            language: req.body.language || 'en',
            userLocation: req.body.userLocation,
            deviceType: req.body.deviceType
          })
        }
      });

      // Create initial user message
      const userMessage = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          userId,
          content: initialMessage,
          messageType: 'TEXT',
          isFromUser: true
        }
      });

      // Generate AI response
      const aiResponse = await aiChatService.generateIslamicResponse(
        initialMessage,
        [],
        req.body.language || 'en'
      );

      // Create AI response message
      const aiMessage = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          userId,
          content: aiResponse.content,
          messageType: 'TEXT',
          isFromUser: false,
          aiModel: aiResponse.aiModel,
          sources: aiResponse.sources ? JSON.stringify(aiResponse.sources) : null,
          metadata: JSON.stringify(aiResponse.metadata)
        }
      });

      // Update conversation message count
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { messageCount: 2 }
      });

      res.status(201).json({
        success: true,
        data: {
          conversation,
          userMessage,
          aiMessage: {
            ...aiMessage,
            sources: aiResponse.sources,
            metadata: aiResponse.metadata
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user conversations with pagination and filtering
   */
  async getConversations(req, res, next) {
    try {
      const userId = req.user.id;
      const {
        page = 1,
        limit = 20,
        category,
        search,
        sortBy = 'lastMessageAt',
        sortOrder = 'desc'
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);
      const take = Math.min(parseInt(limit), 50); // Max 50 items per page

      // Build where clause
      const where = {
        userId,
        isActive: true
      };

      if (category) {
        where.category = category;
      }

      if (search) {
        where.title = {
          contains: search,
          mode: 'insensitive'
        };
      }

      // Build orderBy clause
      const orderBy = {};
      orderBy[sortBy] = sortOrder;

      // Get conversations with pagination
      const [conversations, total] = await Promise.all([
        prisma.conversation.findMany({
          where,
          skip,
          take,
          orderBy,
          include: {
            messages: {
              take: 1,
              orderBy: { createdAt: 'desc' },
              select: {
                content: true,
                isFromUser: true,
                createdAt: true
              }
            }
          }
        }),
        prisma.conversation.count({ where })
      ]);

      // Format response
      const formattedConversations = conversations.map(conv => ({
        id: conv.id,
        title: conv.title,
        category: conv.category,
        messageCount: conv.messageCount,
        lastMessageAt: conv.lastMessageAt,
        lastMessage: conv.messages[0] || null,
        createdAt: conv.createdAt
      }));

      res.json({
        success: true,
        data: {
          conversations: formattedConversations,
          pagination: {
            page: parseInt(page),
            limit: take,
            total,
            pages: Math.ceil(total / take)
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get specific conversation details
   */
  async getConversation(req, res, next) {
    try {
      const { conversationId } = req.params;
      const userId = req.user.id;

      const conversation = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
          isActive: true
        },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!conversation) {
        throw new ApiError(404, 'Conversation not found');
      }

      res.json({
        success: true,
        data: { conversation }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update conversation
   */
  async updateConversation(req, res, next) {
    try {
      const { conversationId } = req.params;
      const userId = req.user.id;
      const { title, category } = req.body;

      // Check if conversation exists and belongs to user
      const existingConversation = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
          isActive: true
        }
      });

      if (!existingConversation) {
        throw new ApiError(404, 'Conversation not found');
      }

      // Update conversation
      const updatedConversation = await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          ...(title && { title }),
          ...(category && { category })
        }
      });

      res.json({
        success: true,
        data: { conversation: updatedConversation }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete conversation (soft delete)
   */
  async deleteConversation(req, res, next) {
    try {
      const { conversationId } = req.params;
      const userId = req.user.id;

      // Check if conversation exists and belongs to user
      const conversation = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
          isActive: true
        }
      });

      if (!conversation) {
        throw new ApiError(404, 'Conversation not found');
      }

      // Soft delete conversation
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { isActive: false }
      });

      res.json({
        success: true,
        message: 'Conversation deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Send message in conversation
   */
  async sendMessage(req, res, next) {
    try {
      const { conversationId } = req.params;
      const userId = req.user.id;
      const { content, messageType = 'TEXT', language = 'en' } = req.body;

      if (!content) {
        throw new ApiError(400, 'Message content is required');
      }

      // Validate user input
      const inputValidation = aiChatService.validateUserInput(content);
      if (!inputValidation.isValid) {
        throw new ApiError(400, inputValidation.reason);
      }

      // Check if conversation exists and belongs to user
      const conversation = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
          isActive: true
        }
      });

      if (!conversation) {
        throw new ApiError(404, 'Conversation not found');
      }

      // Get conversation history for context
      const conversationHistory = await prisma.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: 'asc' },
        take: 10 // Last 10 messages for context
      });

      // Create user message
      const userMessage = await prisma.message.create({
        data: {
          conversationId,
          userId,
          content,
          messageType,
          isFromUser: true
        }
      });

      // Generate AI response
      const aiResponse = await aiChatService.generateIslamicResponse(
        content,
        conversationHistory,
        language
      );

      // Create AI response message
      const aiMessage = await prisma.message.create({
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
      await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          messageCount: { increment: 2 },
          lastMessageAt: new Date()
        }
      });

      res.json({
        success: true,
        data: {
          message: userMessage,
          aiResponse: {
            ...aiMessage,
            sources: aiResponse.sources,
            metadata: aiResponse.metadata
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get conversation messages with pagination
   */
  async getMessages(req, res, next) {
    try {
      const { conversationId } = req.params;
      const userId = req.user.id;
      const { page = 1, limit = 50 } = req.query;

      // Check if conversation exists and belongs to user
      const conversation = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
          isActive: true
        }
      });

      if (!conversation) {
        throw new ApiError(404, 'Conversation not found');
      }

      const skip = (parseInt(page) - 1) * parseInt(limit);
      const take = Math.min(parseInt(limit), 100); // Max 100 messages per page

      // Get messages with pagination
      const [messages, total] = await Promise.all([
        prisma.message.findMany({
          where: { conversationId },
          skip,
          take,
          orderBy: { createdAt: 'asc' }
        }),
        prisma.message.count({
          where: { conversationId }
        })
      ]);

      // Parse JSON fields
      const formattedMessages = messages.map(msg => ({
        ...msg,
        sources: msg.sources ? JSON.parse(msg.sources) : null,
        metadata: msg.metadata ? JSON.parse(msg.metadata) : null
      }));

      res.json({
        success: true,
        data: {
          messages: formattedMessages,
          pagination: {
            page: parseInt(page),
            limit: take,
            total,
            pages: Math.ceil(total / take)
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Edit message (only user messages)
   */
  async editMessage(req, res, next) {
    try {
      const { conversationId, messageId } = req.params;
      const userId = req.user.id;
      const { content } = req.body;

      if (!content) {
        throw new ApiError(400, 'Message content is required');
      }

      // Check if message exists and belongs to user
      const message = await prisma.message.findFirst({
        where: {
          id: messageId,
          conversationId,
          userId,
          isFromUser: true
        }
      });

      if (!message) {
        throw new ApiError(404, 'Message not found or cannot be edited');
      }

      // Store edit history
      const editHistory = message.editHistory ? JSON.parse(message.editHistory) : [];
      editHistory.push({
        previousContent: message.content,
        editedAt: new Date()
      });

      // Update message
      const updatedMessage = await prisma.message.update({
        where: { id: messageId },
        data: {
          content,
          isEdited: true,
          editHistory: JSON.stringify(editHistory)
        }
      });

      res.json({
        success: true,
        data: { message: updatedMessage }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete message
   */
  async deleteMessage(req, res, next) {
    try {
      const { conversationId, messageId } = req.params;
      const userId = req.user.id;

      // Check if message exists and belongs to user
      const message = await prisma.message.findFirst({
        where: {
          id: messageId,
          conversationId,
          userId
        }
      });

      if (!message) {
        throw new ApiError(404, 'Message not found');
      }

      // Delete message
      await prisma.message.delete({
        where: { id: messageId }
      });

      // Update conversation message count
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { messageCount: { decrement: 1 } }
      });

      res.json({
        success: true,
        message: 'Message deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Submit feedback for AI response
   */
  async submitFeedback(req, res, next) {
    try {
      const userId = req.user.id;
      const {
        messageId,
        conversationId,
        rating,
        feedbackType,
        comment,
        categories
      } = req.body;

      if (!messageId || !conversationId || !feedbackType) {
        throw new ApiError(400, 'Message ID, conversation ID, and feedback type are required');
      }

      // Check if message exists
      const message = await prisma.message.findFirst({
        where: {
          id: messageId,
          conversationId,
          isFromUser: false // Only AI messages can receive feedback
        }
      });

      if (!message) {
        throw new ApiError(404, 'AI message not found');
      }

      // Create feedback
      const feedback = await prisma.feedback.create({
        data: {
          userId,
          messageId,
          conversationId,
          rating,
          feedbackType,
          comment,
          categories: categories ? JSON.stringify(categories) : null
        }
      });

      res.status(201).json({
        success: true,
        data: { feedback }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get conversation suggestions
   */
  async getSuggestions(req, res, next) {
    try {
      const { category = 'GENERAL', language = 'en' } = req.query;

      const suggestions = aiChatService.getConversationSuggestions(category, language);

      res.json({
        success: true,
        data: { suggestions }
      });
    } catch (error) {
      next(error);
    }
  }

  async getDailyQuote(req, res, next) {
    try {
      const language = req.query.language || 'en';
      const userId = req.user.id;
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { timezone: true }
      });
      const timeZone = user?.timezone || 'UTC';
      const dateParts = aiChatService.getDateTimeParts(new Date(), timeZone);
      const timeBucket = aiChatService.getTimeBucket(dateParts.hour);
      const hijriDate = aiChatService.getHijriDate(dateParts);
      const occasion = aiChatService.getIslamicOccasion(hijriDate);

      const existingQuote = await prisma.dailyQuote.findFirst({
        where: {
          dateKey: dateParts.dateKey,
          timeBucket,
          language
        }
      });

      if (existingQuote) {
        return res.json({
          success: true,
          data: {
            quote: existingQuote.quote,
            reference: existingQuote.reference,
            occasion: existingQuote.occasion || '',
            hijriDate: existingQuote.hijriDate || '',
            dateKey: existingQuote.dateKey,
            timeBucket,
            timeZone
          }
        });
      }

      const generated = await aiChatService.generateDailyQuote({
        date: new Date(),
        timeZone,
        language
      });

      const savedQuote = await prisma.dailyQuote.create({
        data: {
          dateKey: generated.dateKey,
          timeBucket: generated.timeBucket,
          language,
          quote: generated.quote,
          reference: generated.reference,
          occasion: generated.occasion || (occasion ? occasion.name : null),
          hijriDate: generated.hijriDate,
          aiModel: generated.aiModel
        }
      });

      res.json({
        success: true,
        data: {
          quote: savedQuote.quote,
          reference: savedQuote.reference,
          occasion: savedQuote.occasion || '',
          hijriDate: savedQuote.hijriDate || '',
          dateKey: savedQuote.dateKey,
          timeBucket: savedQuote.timeBucket,
          timeZone
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get conversation analytics
   */
  async getAnalytics(req, res, next) {
    try {
      const userId = req.user.id;

      const [
        totalConversations,
        totalMessages,
        categoryStats
      ] = await Promise.all([
        prisma.conversation.count({
          where: { userId, isActive: true }
        }),
        prisma.message.count({
          where: { userId }
        }),
        prisma.conversation.groupBy({
          by: ['category'],
          where: { userId, isActive: true },
          _count: { category: true }
        })
      ]);

      const averageMessagesPerConversation = totalConversations > 0 
        ? Math.round(totalMessages / totalConversations) 
        : 0;

      const topCategories = categoryStats.map(stat => ({
        category: stat.category,
        count: stat._count.category
      }));

      res.json({
        success: true,
        data: {
          totalConversations,
          totalMessages,
          averageMessagesPerConversation,
          topCategories
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AIChatController();
