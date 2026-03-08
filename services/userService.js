const { getPrismaClient } = require('../config/database');
const { redisUtils, cacheKeys } = require('../config/redis');
const { ApiError } = require('../utils/apiError');
const bcrypt = require('bcryptjs');
const notificationService = require('./notificationService');

const prisma = getPrismaClient();

/**
 * User Service
 * Handles all user-related business logic
 */
class UserService {
  /**
   * Get user profile by ID
   */
  async getUserProfile(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          phone: true,
          accountType: true,
          firstName: true,
          lastName: true,
          dateOfBirth: true,
          gender: true,
          locationCity: true,
          locationCountry: true,
          timezone: true,
          profilePicture: true,
          isVerified: true,
          isActive: true,
          parentId: true,
          createdAt: true,
          updatedAt: true,
          totalPoints: true,
          parent: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          children: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              dateOfBirth: true,
              isActive: true,
              createdAt: true
            }
          }
        }
      });

      if (!user) {
        throw new ApiError(404, 'User not found');
      }

      return user;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[USER] Error getting user profile:', error);
      throw new ApiError(500, 'Failed to get user profile');
    }
  }

  /**
   * Update user profile
   */
  async updateUserProfile(userId, updateData) {
    try {
      // Validate that user exists and is active
      const existingUser = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!existingUser) {
        throw new ApiError(404, 'User not found');
      }

      if (!existingUser.isActive) {
        throw new ApiError(403, 'Account is deactivated');
      }

      // Prepare update data (exclude sensitive fields)
      const allowedFields = [
        'firstName',
        'lastName',
        'dateOfBirth',
        'gender',
        'locationCity',
        'locationCountry',
        'timezone',
        'profilePicture'
      ];

      const filteredData = {};
      for (const field of allowedFields) {
        if (updateData[field] !== undefined) {
          if (field === 'dateOfBirth') {
            const date = new Date(updateData[field]);
            if (isNaN(date.getTime())) {
              throw new ApiError(400, 'Invalid date format for dateOfBirth. Expected ISO-8601 DateTime or valid date string.');
            }
            filteredData[field] = date;
          } else {
            filteredData[field] = updateData[field];
          }
        }
      }

      // Update user
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          ...filteredData,
          updatedAt: new Date()
        },
        select: {
          id: true,
          email: true,
          phone: true,
          accountType: true,
          firstName: true,
          lastName: true,
          dateOfBirth: true,
          gender: true,
          locationCity: true,
          locationCountry: true,
          timezone: true,
          profilePicture: true,
          isVerified: true,
          isActive: true,
          parentId: true,
          updatedAt: true
        }
      });

      // Clear user cache
      await redisUtils.delete(cacheKeys.user(userId));

      console.log(`[USER] Profile updated: ${userId}`);
      return updatedUser;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[USER] Error updating user profile:', error);
      throw new ApiError(500, 'Failed to update user profile');
    }
  }

  /**
   * Update user profile picture
   */
  async updateProfilePicture(userId, profilePictureUrl) {
    try {
      // Validate that user exists and is active
      const existingUser = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!existingUser) {
        throw new ApiError(404, 'User not found');
      }

      if (!existingUser.isActive) {
        throw new ApiError(403, 'Account is deactivated');
      }

      // Update profile picture
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          profilePicture: profilePictureUrl,
          updatedAt: new Date()
        },
        select: {
          id: true,
          profilePicture: true,
          updatedAt: true
        }
      });

      // Clear user cache
      await redisUtils.delete(cacheKeys.user(userId));

      console.log(`[USER] Profile picture updated: ${userId}`);
      return updatedUser;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[USER] Error updating profile picture:', error);
      throw new ApiError(500, 'Failed to update profile picture');
    }
  }

  /**
   * Get user total points
   */
  async getTotalPoints(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { totalPoints: true }
      });

      if (!user) {
        throw new ApiError(404, 'User not found');
      }

      return { balance: user.totalPoints };
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[USER] Error getting user points:', error);
      throw new ApiError(500, 'Failed to get user points');
    }
  }

  /**
   * Purchase item with points
   */
  async purchaseItem(userId, itemData) {
    try {
      const { itemName, cost } = itemData;

      if (!itemName || !cost || cost <= 0) {
        throw new ApiError(400, 'Invalid item name or cost');
      }

      // Start a transaction to ensure atomicity
      return await prisma.$transaction(async (tx) => {
        // 1. Get user and check balance
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { totalPoints: true }
        });

        if (!user) {
          throw new ApiError(404, 'User not found');
        }

        if (user.totalPoints < cost) {
          throw new ApiError(400, 'Insufficient points');
        }

        // 2. Deduct points
        const updatedUser = await tx.user.update({
          where: { id: userId },
          data: {
            totalPoints: {
              decrement: cost
            }
          },
          select: { totalPoints: true }
        });

        // 3. Record transaction
        const transaction = await tx.paymentTransaction.create({
          data: {
            userId,
            amount: cost,
            currency: 'POINTS',
            paymentMethod: 'POINT_REDEMPTION',
            transactionId: `txn_pts_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            status: 'COMPLETED',
            metadata: JSON.stringify({ itemName })
          }
        });

        console.log(`[USER] Purchase successful: ${userId} bought ${itemName} for ${cost}`);

        return {
          success: true,
          balance: updatedUser.totalPoints,
          transaction: {
            id: transaction.id,
            item: itemName,
            cost: cost,
            date: transaction.createdAt
          }
        };
      });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[USER] Error processing purchase:', error);
      throw new ApiError(500, 'Failed to process purchase');
    }
  }

  /**
   * Get user point transactions
   */
  async getUserTransactions(userId, options = {}) {
    try {
      const { page = 1, limit = 20 } = options;
      const skip = (page - 1) * limit;

      const [transactions, total] = await Promise.all([
        prisma.paymentTransaction.findMany({
          where: {
            userId,
            currency: 'POINTS'
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        prisma.paymentTransaction.count({
          where: {
            userId,
            currency: 'POINTS'
          }
        })
      ]);

      // Format transactions
      const formattedTransactions = transactions.map(t => {
        let itemName = 'Point Transaction';
        try {
          const meta = JSON.parse(t.metadata || '{}');
          if (meta.itemName) itemName = meta.itemName;
        } catch (e) {}

        return {
          id: t.id,
          amount: t.amount,
          type: t.paymentMethod === 'POINT_REDEMPTION' ? 'SPENT' : 'EARNED', // Currently only SPENT is implemented via this table for points
          description: itemName,
          date: t.createdAt,
          status: t.status
        };
      });

      return {
        transactions: formattedTransactions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[USER] Error getting transactions:', error);
      throw new ApiError(500, 'Failed to get transactions');
    }
  }

  /**
   * Get user's children (for parent accounts)
   */
  async getUserChildren(parentId) {
    try {
      const parent = await prisma.user.findUnique({
        where: { id: parentId }
      });

      if (!parent) {
        throw new ApiError(404, 'Parent user not found');
      }

      if (parent.accountType !== 'PARENTS') {
        throw new ApiError(403, 'Only parent accounts can access children');
      }

      const children = await prisma.user.findMany({
        where: {
          parentId: parentId,
          isActive: true
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          dateOfBirth: true,
          gender: true,
          isVerified: true,
          profilePicture: true,
          isActive: true,
          createdAt: true,
          updatedAt: true
        },
        orderBy: {
          createdAt: 'asc'
        }
      });

      return children;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[USER] Error getting user children:', error);
      throw new ApiError(500, 'Failed to get children');
    }
  }

  /**
   * Create child account
   */
  async createChildAccount(parentId, childData) {
    try {
      // Validate parent
      const parent = await prisma.user.findUnique({
        where: { id: parentId }
      });

      if (!parent) {
        throw new ApiError(404, 'Parent user not found');
      }

      if (parent.accountType !== 'PARENTS') {
        throw new ApiError(403, 'Only parent accounts can create children');
      }

      // Check if email already exists (if provided)
      if (childData.email) {
        const existingUser = await prisma.user.findUnique({
          where: { email: childData.email }
        });

        if (existingUser) {
          throw new ApiError(409, 'Email already exists');
        }
      }

      // Generate a default password for child (parent can change later)
      const defaultPassword = Math.random().toString(36).slice(-8);
      const hashedPassword = await bcrypt.hash(defaultPassword, 12);

      // Create child account
      const child = await prisma.user.create({
        data: {
          email: childData.email || null,
          phone: childData.phone || null,
          passwordHash: hashedPassword,
          accountType: 'CHILD',
          firstName: childData.firstName,
          lastName: childData.lastName,
          dateOfBirth: childData.dateOfBirth ? new Date(childData.dateOfBirth) : null,
          gender: childData.gender || 'MALE',
          locationCity: parent.locationCity,
          locationCountry: parent.locationCountry,
          timezone: parent.timezone,
          isVerified: true, // Child accounts are auto-verified
          isActive: true,
          parentId: parentId
        },
        select: {
          id: true,
          email: true,
          phone: true,
          accountType: true,
          firstName: true,
          lastName: true,
          dateOfBirth: true,
          gender: true,
          isVerified: true,
          isActive: true,
          parentId: true,
          createdAt: true
        }
      });

      console.log(`[USER] Child account created: ${child.id} by parent: ${parentId}`);

      return {
        child,
        defaultPassword // Return this so parent can share with child
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[USER] Error creating child account:', error);
      throw new ApiError(500, 'Failed to create child account');
    }
  }

  /**
   * Update child account (by parent)
   */
  async updateChildAccount(parentId, childId, updateData) {
    try {
      // Verify parent-child relationship
      const child = await prisma.user.findUnique({
        where: { id: childId },
        include: {
          parent: true
        }
      });

      if (!child) {
        throw new ApiError(404, 'Child not found');
      }

      if (child.parentId !== parentId) {
        throw new ApiError(403, 'You can only update your own children');
      }

      // Prepare update data
      const allowedFields = [
        'firstName',
        'lastName',
        'dateOfBirth',
        'gender',
        'email',
        'phone'
      ];

      const filteredData = {};
      for (const field of allowedFields) {
        if (updateData[field] !== undefined) {
          filteredData[field] = updateData[field];
        }
      }

      // Check email uniqueness if updating email
      if (filteredData.email && filteredData.email !== child.email) {
        const existingUser = await prisma.user.findUnique({
          where: { email: filteredData.email }
        });

        if (existingUser) {
          throw new ApiError(409, 'Email already exists');
        }
      }

      // Update child
      const updatedChild = await prisma.user.update({
        where: { id: childId },
        data: {
          ...filteredData,
          updatedAt: new Date()
        },
        select: {
          id: true,
          email: true,
          phone: true,
          firstName: true,
          lastName: true,
          dateOfBirth: true,
          gender: true,
          isVerified: true,
          isActive: true,
          updatedAt: true
        }
      });

      console.log(`[USER] Child account updated: ${childId} by parent: ${parentId}`);
      return updatedChild;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[USER] Error updating child account:', error);
      throw new ApiError(500, 'Failed to update child account');
    }
  }

  /**
   * Deactivate child account
   */
  async deactivateChildAccount(parentId, childId) {
    try {
      // Verify parent-child relationship
      const child = await prisma.user.findUnique({
        where: { id: childId }
      });

      if (!child) {
        throw new ApiError(404, 'Child not found');
      }

      if (child.parentId !== parentId) {
        throw new ApiError(403, 'You can only deactivate your own children');
      }

      // Deactivate child account
      await prisma.user.update({
        where: { id: childId },
        data: {
          isActive: false,
          updatedAt: new Date()
        }
      });

      // Deactivate all child's sessions
      await prisma.userSession.updateMany({
        where: { userId: childId },
        data: { isActive: false }
      });

      console.log(`[USER] Child account deactivated: ${childId} by parent: ${parentId}`);
      return { message: 'Child account deactivated successfully' };
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[USER] Error deactivating child account:', error);
      throw new ApiError(500, 'Failed to deactivate child account');
    }
  }

  /**
   * Get user settings
   */
  async getUserSettings(userId) {
    try {
      const settings = await prisma.userNotificationSettings.findUnique({
        where: { userId: userId }
      });

      // Return default settings if none exist
      if (!settings) {
        return {
          prayerReminders: true,
          communityNotifications: true,
          systemNotifications: true,
          pushNotifications: true,
          emailNotifications: false,
          reminderMinutesBefore: 10
        };
      }

      return {
        prayerReminders: settings.prayerReminders,
        communityNotifications: settings.communityNotifications,
        systemNotifications: settings.systemNotifications,
        pushNotifications: settings.pushNotifications,
        emailNotifications: settings.emailNotifications,
        reminderMinutesBefore: settings.reminderMinutesBefore
      };
    } catch (error) {
      console.error('[USER] Error getting user settings:', error);
      throw new ApiError(500, 'Failed to get user settings');
    }
  }

  /**
   * Update user settings
   */
  async updateUserSettings(userId, settingsData) {
    try {
      const updatedSettings = await prisma.userNotificationSettings.upsert({
        where: { userId: userId },
        update: {
          ...settingsData,
          updatedAt: new Date()
        },
        create: {
          userId: userId,
          ...settingsData
        }
      });

      console.log(`[USER] Settings updated: ${userId}`);
      return {
        prayerReminders: updatedSettings.prayerReminders,
        communityNotifications: updatedSettings.communityNotifications,
        systemNotifications: updatedSettings.systemNotifications,
        pushNotifications: updatedSettings.pushNotifications,
        emailNotifications: updatedSettings.emailNotifications,
        reminderMinutesBefore: updatedSettings.reminderMinutesBefore
      };
    } catch (error) {
      console.error('[USER] Error updating user settings:', error);
      throw new ApiError(500, 'Failed to update user settings');
    }
  }

  /**
   * Get all users (admin)
   */
  async getAllUsers(options = {}) {
    try {
      const { page = 1, limit = 20, accountType, sortBy = 'createdAt', sortOrder = 'desc', search } = options;
      const skip = (page - 1) * limit;

      const where = {};

      if (accountType) {
        where.accountType = accountType;
      }

      if (search) {
        where.OR = [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } }
        ];
      }

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            accountType: true,
            isVerified: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
            profilePicture: true,
            totalPoints: true
          },
          skip,
          take: limit,
          orderBy: {
            [sortBy]: sortOrder
          }
        }),
        prisma.user.count({ where })
      ]);

      return {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[USER] Error getting all users:', error);
      throw new ApiError(500, 'Failed to get users');
    }
  }

  /**
   * Get user statistics
   */
  async getUserStats() {
    try {
      const [
        totalUsers,
        activeUsers,
        parentAccounts,
        childAccounts,
        verifiedUsers,
        newUsersThisMonth
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { isActive: true } }),
        prisma.user.count({ where: { accountType: 'PARENTS' } }),
        prisma.user.count({ where: { accountType: 'CHILD' } }),
        prisma.user.count({ where: { isVerified: true } }),
        prisma.user.count({
          where: {
            createdAt: {
              gte: new Date(new Date().setDate(1)) // 1st of current month
            }
          }
        })
      ]);

      return {
        totalUsers,
        activeUsers,
        parentAccounts,
        childAccounts,
        verifiedUsers,
        newUsersThisMonth
      };
    } catch (error) {
      console.error('[USER] Error getting user stats:', error);
      throw new ApiError(500, 'Failed to get user stats');
    }
  }

  /**
   * Change account type
   */
  async changeAccountType(userId, accountType) {
    try {
      const user = await prisma.user.update({
        where: { id: userId },
        data: { accountType },
        select: { id: true, accountType: true }
      });
      return user;
    } catch (error) {
      console.error('[USER] Error changing account type:', error);
      throw new ApiError(500, 'Failed to change account type');
    }
  }

  /**
   * Search users (for admin or community features)
   */
  async searchUsers(query, options = {}) {
    try {
      const { page = 1, limit = 20, accountType } = options;
      const skip = (page - 1) * limit;

      const where = {
        isActive: true,
        OR: [
          { firstName: { contains: query, mode: 'insensitive' } },
          { lastName: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } }
        ]
      };

      if (accountType) {
        where.accountType = accountType;
      }

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            profilePicture: true,
            accountType: true,
            isVerified: true,
            createdAt: true
          },
          skip,
          take: limit,
          orderBy: {
            createdAt: 'desc'
          }
        }),
        prisma.user.count({ where })
      ]);

      return {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[USER] Error searching users:', error);
      throw new ApiError(500, 'Failed to search users');
    }
  }
  /**
   * Bulk search users by contact list
   */
  async bulkSearchUsers(contacts) {
    try {
      // Extract emails and phones from contacts list
      // Assuming contacts is array of { email?, phone? }
      const emails = contacts.filter(c => c.email).map(c => c.email);
      const phones = contacts.filter(c => c.phone).map(c => c.phone);

      const users = await prisma.user.findMany({
        where: {
          OR: [
            { email: { in: emails } },
            { phone: { in: phones } }
          ],
          isActive: true
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          profilePicture: true,
          email: true,
          phone: true
        }
      });

      return users;
    } catch (error) {
      console.error('[USER] Error bulk searching users:', error);
      throw new ApiError(500, 'Failed to bulk search users');
    }
  }

  /**
   * Assign Amol task to child
   */
  async assignAmolToChild(parentId, childId, taskData) {
    try {
      const { amolId, date, note } = taskData;

      // Verify parent-child relationship
      const child = await prisma.user.findUnique({
        where: { id: childId },
        select: { parentId: true }
      });

      if (!child) {
        throw new ApiError(404, 'Child not found');
      }

      if (child.parentId !== parentId) {
        throw new ApiError(403, 'You can only assign tasks to your own children');
      }

      // Verify Amol exists
      const amol = await prisma.amol.findUnique({
        where: { id: amolId }
      });

      if (!amol) {
        throw new ApiError(404, 'Amol not found');
      }

      // Create UserTask
      const task = await prisma.userTask.create({
        data: {
          userId: childId,
          adminId: parentId, // Parent is the admin/creator of the task
          amolId: amolId,
          title: amol.title,
          description: note,
          dueDate: new Date(date),
          status: 'PENDING',
          priority: 'MEDIUM'
        }
      });

      await notificationService.createNotification(childId, {
        title: 'New Task Assigned',
        message: `Your parent assigned you: ${amol.title}`,
        notificationType: 'TASK_ASSIGNED',
        data: {
          taskId: task.id,
          amolId: amol.id,
          dueDate: task.dueDate,
          parentId
        }
      });

      return {
        id: task.id,
        childId: task.userId,
        amolId: task.amolId,
        status: task.status,
        dueDate: task.dueDate,
        note: task.description
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[USER] Error assigning task to child:', error);
      throw new ApiError(500, 'Failed to assign task');
    }
  }

  /**
   * Get child statistics
   */
  async getChildStatistics(parentId, childId) {
    try {
      // Verify parent-child relationship
      const child = await prisma.user.findUnique({
        where: { id: childId },
        select: { parentId: true, totalPoints: true }
      });

      if (!child) {
        throw new ApiError(404, 'Child not found');
      }

      if (child.parentId !== parentId) {
        throw new ApiError(403, 'You can only view stats for your own children');
      }

      const [streakResult, completedTasks] = await Promise.all([
        prisma.userAmol.aggregate({
          where: { userId: childId },
          _max: { streakCount: true }
        }),
        prisma.userTask.count({
          where: {
            userId: childId,
            status: 'COMPLETED'
          }
        })
      ]);

      const maxStreak = streakResult._max.streakCount || 0;

      return {
        total_points: child.totalPoints,
        streak_days: maxStreak,
        badges_earned: 0,
        tasks_completed: completedTasks
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[USER] Error getting child stats:', error);
      throw new ApiError(500, 'Failed to get child stats');
    }
  }

  /**
   * Get child recent activities
   */
  async getChildActivities(parentId, childId, options = {}) {
    try {
      const { limit = 10 } = options;
      const takeLimit = parseInt(limit);

      // Verify parent-child relationship
      const child = await prisma.user.findUnique({
        where: { id: childId },
        select: { parentId: true }
      });

      if (!child) {
        throw new ApiError(404, 'Child not found');
      }

      if (child.parentId !== parentId) {
        throw new ApiError(403, 'You can only view activities for your own children');
      }

      const [tasks, userAmols, prayerLogs, tasbihSessions, purchases] = await Promise.all([
        prisma.userTask.findMany({
          where: { userId: childId },
          orderBy: { updatedAt: 'desc' },
          take: takeLimit,
          include: { amol: { include: { category: true } } }
        }),
        prisma.userAmol.findMany({
          where: {
            userId: childId,
            isCompleted: true
          },
          orderBy: { updatedAt: 'desc' },
          take: takeLimit,
          include: { amol: { include: { category: true } } }
        }),
        prisma.prayerLog.findMany({
          where: { userId: childId },
          orderBy: { createdAt: 'desc' },
          take: takeLimit
        }),
        prisma.tasbihSession.findMany({
          where: { userId: childId, isCompleted: true },
          orderBy: { updatedAt: 'desc' },
          take: takeLimit
        }),
        prisma.paymentTransaction.findMany({
          where: {
            userId: childId,
            currency: 'POINTS'
          },
          orderBy: { createdAt: 'desc' },
          take: takeLimit
        })
      ]);

      // Normalize and combine
      const activities = [
        ...tasks.map(t => ({
          id: t.id,
          type: 'TASK',
          title: t.title,
          points: t.amol?.rewardPoints || 0,
          timestamp: t.updatedAt,
          details: { status: t.status }
        })),
        ...userAmols.map(ua => ({
          id: ua.id,
          type: ua.amol?.category?.name?.toUpperCase() || 'AMOL',
          title: ua.amol.title,
          points: ua.pointsEarned,
          timestamp: ua.updatedAt || ua.createdAt,
          details: { streak: ua.streakCount }
        })),
        ...prayerLogs.map(pl => ({
          id: pl.id,
          type: 'PRAYER',
          title: pl.prayerName,
          points: 0,
          timestamp: pl.createdAt,
          details: { time: pl.prayerTime }
        })),
        ...tasbihSessions.map(ts => ({
          id: ts.id,
          type: 'TASBIH',
          title: ts.tasbihName || 'Tasbih',
          points: ts.pointsEarned,
          timestamp: ts.updatedAt || ts.completedAt,
          details: { count: ts.currentCount }
        })),
        ...purchases.map(p => {
          let itemName = 'Item Purchase';
          try {
            const meta = JSON.parse(p.metadata || '{}');
            if (meta.itemName) itemName = meta.itemName;
          } catch (e) {}
          
          return {
            id: p.id,
            type: 'PURCHASE',
            title: itemName,
            points: -p.amount,
            timestamp: p.createdAt,
            details: { cost: p.amount }
          };
        })
      ];

      // Sort by timestamp desc and take top N
      return activities
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, takeLimit);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[USER] Error getting child activities:', error);
      throw new ApiError(500, 'Failed to get child activities');
    }
  }
}

module.exports = new UserService();
