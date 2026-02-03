const { getPrismaClient } = require('../config/database');
const { ApiError } = require('../utils/apiError');

const prisma = getPrismaClient();

/**
 * Subscription Service
 * Handles all subscription-related business logic
 */
class SubscriptionService {
  /**
   * Initialize default subscription plans
   */
  async initializeDefaultPlans() {
    try {
      const existingPlans = await prisma.subscriptionPlan.count();

      if (existingPlans === 0) {
        const defaultPlans = [
          {
            planId: 'free',
            name: 'Free',
            description: 'Free with limited features',
            price: null,
            period: null,
            features: JSON.stringify([
              'Basic prayer times',
              'Limited duas',
              'Basic tasbih counter'
            ])
          },
          {
            planId: 'monthly',
            name: 'Monthly',
            description: '$3.99 / month',
            price: 3.99,
            period: 'month',
            features: JSON.stringify([
              'All prayer features',
              'Complete duas collection',
              'Advanced tasbih counter',
              'Community features',
              'Prayer analytics'
            ])
          },
          {
            planId: 'yearly',
            name: '1 Yearly',
            description: '$49.99 / year',
            price: 49.99,
            period: 'year',
            features: JSON.stringify([
              'All monthly features',
              'Priority support',
              'Advanced analytics',
              'Family sharing',
              'Offline mode'
            ])
          },
          {
            planId: 'lifetime',
            name: 'Lifetime',
            description: '$149.99 / single purchase',
            price: 149.99,
            period: 'lifetime',
            features: JSON.stringify([
              'All features forever',
              'Priority support',
              'Early access to new features',
              'Advanced customization',
              'No recurring payments'
            ])
          }
        ];

        await prisma.subscriptionPlan.createMany({
          data: defaultPlans
        });

        console.log('[SUBSCRIPTION] Default plans initialized');
      }
    } catch (error) {
      console.error('[SUBSCRIPTION] Error initializing default plans:', error);
    }
  }

  /**
   * Get all available subscription plans
   */
  async getSubscriptionPlans() {
    try {
      const plans = await prisma.subscriptionPlan.findMany({
        where: { isActive: true },
        orderBy: { price: 'asc' },
        select: {
          planId: true,
          name: true,
          description: true,
          price: true,
          period: true,
          features: true
        }
      });

      return plans.map(plan => ({
        ...plan,
        features: plan.features ? JSON.parse(plan.features) : []
      }));
    } catch (error) {
      console.error('[SUBSCRIPTION] Error getting subscription plans:', error);
      throw new ApiError(500, 'Failed to get subscription plans');
    }
  }

  /**
   * Get current user subscription
   */
  async getCurrentSubscription(userId) {
    try {
      const subscription = await prisma.userSubscription.findFirst({
        where: {
          userId,
          status: { in: ['active', 'pending'] }
        },
        include: {
          plan: {
            select: {
              planId: true,
              name: true,
              description: true,
              price: true,
              period: true,
              features: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      if (!subscription) {
        // Return free plan as default
        const freePlan = await prisma.subscriptionPlan.findUnique({
          where: { planId: 'free' }
        });

        return {
          planId: 'free',
          status: 'active',
          plan: {
            ...freePlan,
            features: freePlan?.features ? JSON.parse(freePlan.features) : []
          }
        };
      }

      return {
        ...subscription,
        plan: {
          ...subscription.plan,
          features: subscription.plan.features ? JSON.parse(subscription.plan.features) : []
        }
      };
    } catch (error) {
      console.error('[SUBSCRIPTION] Error getting current subscription:', error);
      throw new ApiError(500, 'Failed to get current subscription');
    }
  }

  /**
   * Subscribe to a plan
   */
  async subscribeToPlan(userId, subscriptionData) {
    try {
      const { planId, paymentMethod, paymentToken } = subscriptionData;

      // Validate plan exists
      const plan = await prisma.subscriptionPlan.findUnique({
        where: { planId, isActive: true }
      });

      if (!plan) {
        throw new ApiError(404, 'Subscription plan not found');
      }

      // Cancel any existing active subscription
      await prisma.userSubscription.updateMany({
        where: {
          userId,
          status: 'active'
        },
        data: {
          status: 'cancelled',
          updatedAt: new Date()
        }
      });

      // Calculate end date based on plan period
      let endDate = null;
      if (plan.period === 'month') {
        endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 1);
      } else if (plan.period === 'year') {
        endDate = new Date();
        endDate.setFullYear(endDate.getFullYear() + 1);
      }
      // lifetime plans don't have end date

      // Create new subscription
      const subscription = await prisma.userSubscription.create({
        data: {
          userId,
          planId,
          status: planId === 'free' ? 'active' : 'pending',
          endDate,
          paymentMethod,
          autoRenew: planId !== 'lifetime' && planId !== 'free'
        },
        include: {
          plan: true
        }
      });

      // Process payment for paid plans
      if (plan.price && plan.price > 0) {
        const transaction = await this.processPayment(userId, {
          amount: plan.price,
          currency: 'USD',
          paymentMethod,
          paymentToken,
          subscriptionId: subscription.id
        });

        if (transaction.status === 'completed') {
          await prisma.userSubscription.update({
            where: { id: subscription.id },
            data: {
              status: 'active',
              transactionId: transaction.transactionId
            }
          });
        }
      }

      return subscription;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[SUBSCRIPTION] Error subscribing to plan:', error);
      throw new ApiError(500, 'Failed to subscribe to plan');
    }
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(userId, reason = null) {
    try {
      const subscription = await prisma.userSubscription.findFirst({
        where: {
          userId,
          status: 'active'
        }
      });

      if (!subscription) {
        throw new ApiError(404, 'No active subscription found');
      }

      const updatedSubscription = await prisma.userSubscription.update({
        where: { id: subscription.id },
        data: {
          status: 'cancelled',
          autoRenew: false,
          updatedAt: new Date()
        },
        include: {
          plan: true
        }
      });

      return updatedSubscription;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[SUBSCRIPTION] Error cancelling subscription:', error);
      throw new ApiError(500, 'Failed to cancel subscription');
    }
  }

  /**
   * Reactivate subscription
   */
  async reactivateSubscription(userId) {
    try {
      const subscription = await prisma.userSubscription.findFirst({
        where: {
          userId,
          status: 'cancelled'
        },
        orderBy: { createdAt: 'desc' }
      });

      if (!subscription) {
        throw new ApiError(404, 'No cancelled subscription found');
      }

      // Check if subscription is still valid (not expired)
      if (subscription.endDate && new Date() > subscription.endDate) {
        throw new ApiError(400, 'Subscription has expired and cannot be reactivated');
      }

      const updatedSubscription = await prisma.userSubscription.update({
        where: { id: subscription.id },
        data: {
          status: 'active',
          autoRenew: true,
          updatedAt: new Date()
        },
        include: {
          plan: true
        }
      });

      return updatedSubscription;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[SUBSCRIPTION] Error reactivating subscription:', error);
      throw new ApiError(500, 'Failed to reactivate subscription');
    }
  }

  /**
   * Create a new subscription plan (Admin)
   */
  async createPlan(data) {
    try {
      // Check if planId already exists
      const existingPlan = await prisma.subscriptionPlan.findUnique({
        where: { planId: data.planId }
      });

      if (existingPlan) {
        throw new ApiError(400, 'Plan ID already exists');
      }

      const plan = await prisma.subscriptionPlan.create({
        data: {
          planId: data.planId,
          name: data.name,
          description: data.description,
          price: data.price,
          period: data.period,
          features: typeof data.features === 'string' ? data.features : JSON.stringify(data.features || []),
          isActive: data.isActive !== undefined ? data.isActive : true
        }
      });

      return plan;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[SUBSCRIPTION] Error creating plan:', error);
      throw new ApiError(500, 'Failed to create plan');
    }
  }

  /**
   * Update a subscription plan (Admin)
   */
  async updatePlan(planId, data) {
    try {
      const plan = await prisma.subscriptionPlan.findUnique({
        where: { planId }
      });

      if (!plan) {
        throw new ApiError(404, 'Plan not found');
      }

      const updateData = { ...data };
      if (updateData.features && typeof updateData.features !== 'string') {
        updateData.features = JSON.stringify(updateData.features);
      }

      const updatedPlan = await prisma.subscriptionPlan.update({
        where: { planId },
        data: updateData
      });

      return updatedPlan;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[SUBSCRIPTION] Error updating plan:', error);
      throw new ApiError(500, 'Failed to update plan');
    }
  }

  /**
   * Delete a subscription plan (Admin)
   */
  async deletePlan(planId) {
    try {
      const plan = await prisma.subscriptionPlan.findUnique({
        where: { planId }
      });

      if (!plan) {
        throw new ApiError(404, 'Plan not found');
      }

      // Instead of deleting, we usually soft delete or check for existing subscriptions
      const hasSubscriptions = await prisma.userSubscription.findFirst({
        where: { planId }
      });

      if (hasSubscriptions) {
        // Soft delete if used
        return await prisma.subscriptionPlan.update({
          where: { planId },
          data: { isActive: false }
        });
      } else {
        // Hard delete if never used
        return await prisma.subscriptionPlan.delete({
          where: { planId }
        });
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[SUBSCRIPTION] Error deleting plan:', error);
      throw new ApiError(500, 'Failed to delete plan');
    }
  }

  /**
   * Get all transactions (Admin)
   */
  async getAllTransactions({ page = 1, limit = 20, status }) {
    try {
      const skip = (page - 1) * limit;
      const where = status ? { status } : {};

      const [transactions, total] = await Promise.all([
        prisma.paymentTransaction.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true
              }
            }
          }
        }),
        prisma.paymentTransaction.count({ where })
      ]);

      return {
        transactions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[SUBSCRIPTION] Error getting transactions:', error);
      throw new ApiError(500, 'Failed to retrieve transactions');
    }
  }

  /**
   * Get subscription history
   */
  async getSubscriptionHistory(userId, options = {}) {
    try {
      const { page = 1, limit = 10 } = options;
      const skip = (page - 1) * limit;

      const [subscriptions, total] = await Promise.all([
        prisma.userSubscription.findMany({
          where: { userId },
          include: {
            plan: {
              select: {
                planId: true,
                name: true,
                description: true,
                price: true,
                period: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        prisma.userSubscription.count({
          where: { userId }
        })
      ]);

      return {
        subscriptions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[SUBSCRIPTION] Error getting subscription history:', error);
      throw new ApiError(500, 'Failed to get subscription history');
    }
  }

  /**
   * Get all subscriptions (admin)
   */
  async getAllSubscriptions(options = {}) {
    try {
      const { page = 1, limit = 20, status, planId, userId, sortBy = 'createdAt', sortOrder = 'desc' } = options;
      const skip = (page - 1) * limit;

      const where = {};
      if (status) where.status = status;
      if (planId) where.planId = planId;
      if (userId) where.userId = userId;

      const [subscriptions, total] = await Promise.all([
        prisma.userSubscription.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            },
            plan: true
          },
          skip,
          take: limit,
          orderBy: {
            [sortBy]: sortOrder
          }
        }),
        prisma.userSubscription.count({ where })
      ]);

      return {
        subscriptions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[SUBSCRIPTION] Error getting all subscriptions:', error);
      throw new ApiError(500, 'Failed to get subscriptions');
    }
  }

  /**
   * Process payment
   */
  async processPayment(userId, paymentData) {
    try {
      const { amount, currency = 'USD', paymentMethod, paymentToken, subscriptionId } = paymentData;

      // Generate transaction ID (in real implementation, this would come from payment processor)
      const transactionId = `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create payment transaction record
      const transaction = await prisma.paymentTransaction.create({
        data: {
          userId,
          subscriptionId,
          amount,
          currency,
          paymentMethod,
          transactionId,
          status: 'pending',
          metadata: JSON.stringify({ paymentToken })
        }
      });

      // Simulate payment processing (in real implementation, integrate with Stripe, etc.)
      // For now, we'll mark all payments as completed
      const updatedTransaction = await prisma.paymentTransaction.update({
        where: { id: transaction.id },
        data: {
          status: 'completed',
          updatedAt: new Date()
        }
      });

      return updatedTransaction;
    } catch (error) {
      console.error('[SUBSCRIPTION] Error processing payment:', error);
      throw new ApiError(500, 'Failed to process payment');
    }
  }

  /**
   * Get payment history
   */
  async getPaymentHistory(userId, options = {}) {
    try {
      const { page = 1, limit = 10, status } = options;
      const skip = (page - 1) * limit;

      const where = { userId };
      if (status) {
        where.status = status;
      }

      const [transactions, total] = await Promise.all([
        prisma.paymentTransaction.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        prisma.paymentTransaction.count({ where })
      ]);

      return {
        transactions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[SUBSCRIPTION] Error getting payment history:', error);
      throw new ApiError(500, 'Failed to get payment history');
    }
  }

  /**
   * Handle Stripe webhook events
   */
  async handleStripeWebhook(payload, signature) {
    try {
      // In real implementation, verify Stripe signature
      // const event = stripe.webhooks.constructEvent(payload, signature, process.env.STRIPE_WEBHOOK_SECRET);

      // Handle different event types
      // switch (event.type) {
      //   case 'payment_intent.succeeded':
      //     // Handle successful payment
      //     break;
      //   case 'payment_intent.payment_failed':
      //     // Handle failed payment
      //     break;
      //   case 'customer.subscription.updated':
      //     // Handle subscription updates
      //     break;
      //   default:
      //     console.log(`Unhandled event type ${event.type}`);
      // }

      console.log('[SUBSCRIPTION] Webhook received:', payload);
      return true;
    } catch (error) {
      console.error('[SUBSCRIPTION] Error handling webhook:', error);
      throw new ApiError(500, 'Failed to handle webhook');
    }
  }
}

module.exports = new SubscriptionService();