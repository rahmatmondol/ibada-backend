const subscriptionService = require('../services/subscriptionService');
const { ApiError } = require('../utils/apiError');

/**
 * Subscription Controller
 * Handles all subscription-related HTTP requests
 */
class SubscriptionController {
  /**
   * Get all available subscription plans
   */
  async getSubscriptionPlans(req, res, next) {
    try {
      const plans = await subscriptionService.getSubscriptionPlans();

      res.json({
        success: true,
        message: 'Subscription plans retrieved successfully',
        data: {
          plans
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get current user subscription
   */
  async getCurrentSubscription(req, res, next) {
    try {
      const userId = req.user.id;
      const subscription = await subscriptionService.getCurrentSubscription(userId);

      res.json({
        success: true,
        message: 'Current subscription retrieved successfully',
        data: {
          subscription
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Subscribe to a plan
   */
  async subscribeToPlan(req, res, next) {
    try {
      const userId = req.user.id;
      const { planId, paymentMethod, paymentToken } = req.body;

      const subscription = await subscriptionService.subscribeToPlan(userId, {
        planId,
        paymentMethod,
        paymentToken
      });

      res.status(201).json({
        success: true,
        message: 'Subscription created successfully',
        data: {
          subscription
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cancel current subscription
   */
  async cancelSubscription(req, res, next) {
    try {
      const userId = req.user.id;
      const { reason } = req.body;

      const subscription = await subscriptionService.cancelSubscription(userId, reason);

      res.json({
        success: true,
        message: 'Subscription cancelled successfully',
        data: {
          subscription
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reactivate cancelled subscription
   */
  async reactivateSubscription(req, res, next) {
    try {
      const userId = req.user.id;
      const subscription = await subscriptionService.reactivateSubscription(userId);

      res.json({
        success: true,
        message: 'Subscription reactivated successfully',
        data: {
          subscription
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create a new subscription plan (Admin)
   */
  async createPlan(req, res, next) {
    try {
      const plan = await subscriptionService.createPlan(req.body);
      res.status(201).json({
        success: true,
        message: 'Plan created successfully',
        data: plan
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update a subscription plan (Admin)
   */
  async updatePlan(req, res, next) {
    try {
      const { planId } = req.params;
      const plan = await subscriptionService.updatePlan(planId, req.body);
      res.json({
        success: true,
        message: 'Plan updated successfully',
        data: plan
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete a subscription plan (Admin)
   */
  async deletePlan(req, res, next) {
    try {
      const { planId } = req.params;
      await subscriptionService.deletePlan(planId);
      res.json({
        success: true,
        message: 'Plan deleted or deactivated successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all transactions (Admin)
   */
  async getAllTransactions(req, res, next) {
    try {
      const { page, limit, status } = req.query;
      const result = await subscriptionService.getAllTransactions({
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 20,
        status
      });
      res.json({
        success: true,
        message: 'Transactions retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get subscription history
   */
  async getSubscriptionHistory(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 10 } = req.query;

      const history = await subscriptionService.getSubscriptionHistory(userId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });

      res.json({
        success: true,
        message: 'Subscription history retrieved successfully',
        data: history
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all subscriptions (admin)
   */
  async getAllSubscriptions(req, res, next) {
    try {
      if (req.user.accountType !== 'ADMIN') {
        throw new ApiError(403, 'Admin access required');
      }

      const { page, limit, status, planId, userId, sortBy, sortOrder } = req.query;

      const result = await subscriptionService.getAllSubscriptions({
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 20,
        status,
        planId,
        userId,
        sortBy,
        sortOrder
      });

      res.json({
        success: true,
        message: 'Subscriptions retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Process payment for subscription
   */
  async processPayment(req, res, next) {
    try {
      const userId = req.user.id;
      const { amount, currency, paymentMethod, paymentToken, subscriptionId } = req.body;

      const transaction = await subscriptionService.processPayment(userId, {
        amount,
        currency,
        paymentMethod,
        paymentToken,
        subscriptionId
      });

      res.json({
        success: true,
        message: 'Payment processed successfully',
        data: {
          transaction
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get payment transaction history
   */
  async getPaymentHistory(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 10, status } = req.query;

      const history = await subscriptionService.getPaymentHistory(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        status
      });

      res.json({
        success: true,
        message: 'Payment history retrieved successfully',
        data: history
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handle Stripe webhook events
   */
  async handleStripeWebhook(req, res, next) {
    try {
      const signature = req.headers['stripe-signature'];
      const payload = req.body;

      await subscriptionService.handleStripeWebhook(payload, signature);

      res.json({
        success: true,
        message: 'Webhook processed successfully'
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SubscriptionController();