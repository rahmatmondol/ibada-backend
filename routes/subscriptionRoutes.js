const express = require('express');
const rateLimit = require('express-rate-limit');
const subscriptionController = require('../controllers/subscriptionController');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateSubscription, validatePayment } = require('../utils/validation');

const router = express.Router();

// Rate limiting for subscription endpoints
const subscriptionRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 requests per windowMs
  message: {
    error: 'Too many subscription requests, please try again later.',
    code: 'SUBSCRIPTION_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter rate limiting for payment operations
const paymentRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: {
    error: 'Too many payment attempts, please try again later.',
    code: 'PAYMENT_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * @route   GET /api/v1/subscriptions/plans
 * @desc    Get all available subscription plans
 * @access  Public
 */
router.get('/plans', 
  asyncHandler(subscriptionController.getSubscriptionPlans)
);

/**
 * @route   GET /api/v1/subscriptions/current
 * @desc    Get current user subscription
 * @access  Private
 */
router.get('/current', 
  authenticateToken,
  asyncHandler(subscriptionController.getCurrentSubscription)
);

/**
 * @route   POST /api/v1/subscriptions/subscribe
 * @desc    Subscribe to a plan
 * @access  Private
 */
router.post('/subscribe', 
  authenticateToken,
  validateSubscription,
  subscriptionRateLimit,
  asyncHandler(subscriptionController.subscribeToPlan)
);

/**
 * @route   PUT /api/v1/subscriptions/cancel
 * @desc    Cancel current subscription
 * @access  Private
 */
router.put('/cancel', 
  authenticateToken,
  subscriptionRateLimit,
  asyncHandler(subscriptionController.cancelSubscription)
);

/**
 * @route   PUT /api/v1/subscriptions/reactivate
 * @desc    Reactivate cancelled subscription
 * @access  Private
 */
router.put('/reactivate', 
  authenticateToken,
  subscriptionRateLimit,
  asyncHandler(subscriptionController.reactivateSubscription)
);

/**
 * @route   GET /api/v1/subscriptions/admin/list
 * @desc    Get all subscriptions (admin only)
 * @access  Private (Admin only)
 */
router.get('/admin/list',
  authenticateToken,
  asyncHandler(subscriptionController.getAllSubscriptions)
);

/**
 * @route   GET /api/v1/subscriptions/history
 * @desc    Get subscription history
 * @access  Private
 */
router.get('/history', 
  authenticateToken,
  asyncHandler(subscriptionController.getSubscriptionHistory)
);

/**
 * @route   POST /api/v1/subscriptions/payment/process
 * @desc    Process payment for subscription
 * @access  Private
 */
router.post('/payment/process', 
  authenticateToken,
  validatePayment,
  paymentRateLimit,
  asyncHandler(subscriptionController.processPayment)
);

/**
 * @route   GET /api/v1/subscriptions/payment/history
 * @desc    Get payment transaction history
 * @access  Private
 */
router.get('/payment/history', 
  authenticateToken,
  asyncHandler(subscriptionController.getPaymentHistory)
);

/**
 * @route   POST /api/v1/subscriptions/webhook/stripe
 * @desc    Handle Stripe webhook events
 * @access  Public (but verified via Stripe signature)
 */
router.post('/webhook/stripe', 
  asyncHandler(subscriptionController.handleStripeWebhook)
);

module.exports = router;