const redis = require('redis');
const config = require('./environment');

let redisClient;

/**
 * Create Redis client
 */
function createRedisClient() {
  const client = redis.createClient({
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password || undefined,
    db: config.redis.db,
    retryDelayOnFailover: 100,
    enableReadyCheck: true,
    maxRetriesPerRequest: 3,
  });

  // Event listeners
  client.on('error', (error) => {
    console.error('[ERROR] Redis connection error:', error);
  });

  client.on('connect', () => {
    console.log('[INFO] Redis connection established');
  });

  client.on('disconnect', () => {
    console.warn('[WARN] Redis disconnected');
  });

  client.on('reconnecting', () => {
    console.log('[INFO] Redis reconnecting...');
  });

  return client;
}

/**
 * Connect to Redis
 */
async function connectRedis() {
  try {
    if (!redisClient) {
      redisClient = createRedisClient();
    }
    
    await redisClient.connect();
    console.log('[INFO] ✅ Redis connected successfully');
    
    return redisClient;
  } catch (error) {
    console.error('[ERROR] Failed to connect to Redis:', error);
    // Don't throw error - Redis is optional for basic functionality
    return null;
  }
}

/**
 * Disconnect from Redis
 */
async function disconnectRedis() {
  try {
    if (redisClient) {
      await redisClient.disconnect();
      console.log('[INFO] Redis connection closed');
    }
  } catch (error) {
    console.error('[ERROR] Error disconnecting from Redis:', error);
  }
}

/**
 * Get Redis client instance
 */
function getRedisClient() {
  return redisClient;
}

/**
 * Redis utility functions
 */
const redisUtils = {
  /**
   * Set a key-value pair with optional expiration
   */
  async set(key, value, expirationInSeconds = null) {
    try {
      if (!redisClient) return false;
      
      const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
      
      if (expirationInSeconds) {
        await redisClient.setEx(key, expirationInSeconds, stringValue);
      } else {
        await redisClient.set(key, stringValue);
      }
      
      return true;
    } catch (error) {
      console.error('[ERROR] Redis SET error:', error);
      return false;
    }
  },

  /**
   * Get a value by key
   */
  async get(key) {
    try {
      if (!redisClient) return null;
      
      const value = await redisClient.get(key);
      
      if (!value) return null;
      
      // Try to parse as JSON, fallback to string
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    } catch (error) {
      console.error('[ERROR] Redis GET error:', error);
      return null;
    }
  },

  /**
   * Delete a key
   */
  async delete(key) {
    try {
      if (!redisClient) return false;
      
      const result = await redisClient.del(key);
      return result > 0;
    } catch (error) {
      console.error('[ERROR] Redis DELETE error:', error);
      return false;
    }
  },

  /**
   * Check if a key exists
   */
  async exists(key) {
    try {
      if (!redisClient) return false;
      
      const result = await redisClient.exists(key);
      return result === 1;
    } catch (error) {
      console.error('[ERROR] Redis EXISTS error:', error);
      return false;
    }
  },

  /**
   * Set expiration for a key
   */
  async expire(key, seconds) {
    try {
      if (!redisClient) return false;
      
      const result = await redisClient.expire(key, seconds);
      return result === 1;
    } catch (error) {
      console.error('[ERROR] Redis EXPIRE error:', error);
      return false;
    }
  },

  /**
   * Increment a numeric value
   */
  async increment(key, amount = 1) {
    try {
      if (!redisClient) return null;
      
      const result = await redisClient.incrBy(key, amount);
      return result;
    } catch (error) {
      console.error('[ERROR] Redis INCREMENT error:', error);
      return null;
    }
  },

  /**
   * Set a key-value pair with expiration (alias for set with expiration)
   */
  async setWithExpiry(key, value, expirationInSeconds) {
    return await this.set(key, value, expirationInSeconds);
  },
};

/**
 * Cache key generators
 */
const cacheKeys = {
  user: (userId) => `user:${userId}`,
  session: (sessionId) => `session:${sessionId}`,
  otp: (userId, type) => `otp:${userId}:${type}`,
  rateLimit: (ip, endpoint) => `rate_limit:${ip}:${endpoint}`,
  prayerTimes: (userId, date) => `prayer_times:${userId}:${date}`,
  blacklist: (token) => `blacklist:${token}`,
  amolCategories: () => `amol:categories`,
  amols: (filters) => `amols:${JSON.stringify(filters)}`,
  userAmols: (userId) => `user_amols:${userId}`,
};

/**
 * Health check for Redis
 */
async function checkRedisHealth() {
  try {
    if (!redisClient) {
      return { status: 'unavailable', message: 'Redis client not initialized' };
    }
    
    await redisClient.ping();
    return { status: 'healthy', message: 'Redis is responsive' };
  } catch (error) {
    return { status: 'unhealthy', message: error.message };
  }
}

module.exports = {
  connectRedis,
  disconnectRedis,
  getRedisClient,
  redisUtils,
  cacheKeys,
  checkRedisHealth
};