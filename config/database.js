const { PrismaClient } = require('@prisma/client');

let prisma;

/**
 * Initialize Prisma client
 */
function initializePrisma() {
  if (!prisma) {
    prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
    });
  }
  return prisma;
}

/**
 * Connect to database
 */
async function connectDatabase() {
  try {
    if (!prisma) {
      prisma = initializePrisma();
    }
    
    // Test the connection
    await prisma.$connect();
    console.log('[INFO] Database connection established successfully');
    
    return prisma;
  } catch (error) {
    console.error('[ERROR] Failed to connect to database:', error);
    throw error;
  }
}

/**
 * Disconnect from database
 */
async function disconnectDatabase() {
  try {
    if (prisma) {
      await prisma.$disconnect();
      console.log('[INFO] Database connection closed');
    }
  } catch (error) {
    console.error('[ERROR] Error disconnecting from database:', error);
  }
}

/**
 * Get Prisma client instance
 */
function getPrismaClient() {
  if (!prisma) {
    prisma = initializePrisma();
  }
  return prisma;
}

/**
 * Health check for database
 */
async function checkDatabaseHealth() {
  try {
    const client = getPrismaClient();
    await client.$queryRaw`SELECT 1`;
    return { status: 'healthy', message: 'Database is responsive' };
  } catch (error) {
    return { status: 'unhealthy', message: error.message };
  }
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getPrismaClient,
  checkDatabaseHealth
};