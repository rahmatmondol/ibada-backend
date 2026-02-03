const { getPrismaClient } = require('../config/database');
const subscriptionService = require('../services/subscriptionService');

const prisma = getPrismaClient();

/**
 * Initialize demo subscription plans
 */
async function initSubscriptionPlans() {
  try {
    console.log('🚀 Initializing subscription plans...');
    
    // Initialize default plans
    await subscriptionService.initializeDefaultPlans();
    
    // Verify plans were created
    const plans = await prisma.subscriptionPlan.findMany({
      orderBy: { price: 'asc' }
    });
    
    console.log('✅ Subscription plans initialized successfully!');
    console.log(`📊 Created ${plans.length} subscription plans:`);
    
    plans.forEach(plan => {
      const priceDisplay = plan.price ? `$${plan.price}` : 'Free';
      const periodDisplay = plan.period ? `/${plan.period}` : '';
      console.log(`   • ${plan.name}: ${priceDisplay}${periodDisplay}`);
    });
    
  } catch (error) {
    console.error('❌ Error initializing subscription plans:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    process.exit(0);
  }
}

// Run the initialization
initSubscriptionPlans();