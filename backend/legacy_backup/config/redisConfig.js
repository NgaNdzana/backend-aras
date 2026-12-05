import Redis from 'ioredis';
import config from './index.js';

let redis = null;

const initRedis = () => {
  if (process.env.NODE_ENV === 'test') {
    console.log('⚠️  Redis disabled in test environment');
    return null;
  }

  if (!config.redis?.url) {
    console.log('⚠️  Redis URL not configured - caching disabled');
    return null;
  }

  try {
    redis = new Redis(config.redis.url, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      reconnectOnError: (err) => {
        console.error('Redis reconnect error:', err.message);
        return true;
      },
    });

    redis.on('connect', () => {
      console.log('✅ Redis connected successfully');
    });

    redis.on('error', (err) => {
      console.error('❌ Redis connection error:', err.message);
    });

    redis.on('ready', () => {
      console.log('🚀 Redis is ready to accept commands');
    });

    // Connect immediately
    redis.connect().catch((err) => {
      console.error('❌ Failed to connect to Redis:', err.message);
      redis = null;
    });

    return redis;
  } catch (error) {
    console.error('❌ Redis initialization error:', error.message);
    return null;
  }
};

// Cache helper functions
export const cacheService = {
  isAvailable: () => redis !== null && redis.status === 'ready',

  async get(key) {
    if (!this.isAvailable()) return null;
    try {
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error(`Cache GET error for key ${key}:`, error.message);
      return null;
    }
  },

  async set(key, value, ttlSeconds = 300) {
    if (!this.isAvailable()) return false;
    try {
      await redis.setex(key, ttlSeconds, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Cache SET error for key ${key}:`, error.message);
      return false;
    }
  },

  async del(key) {
    if (!this.isAvailable()) return false;
    try {
      await redis.del(key);
      return true;
    } catch (error) {
      console.error(`Cache DEL error for key ${key}:`, error.message);
      return false;
    }
  },

  async delPattern(pattern) {
    if (!this.isAvailable()) return false;
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
      return true;
    } catch (error) {
      console.error(`Cache DEL pattern error for ${pattern}:`, error.message);
      return false;
    }
  },

  async invalidatePropertyCache(propertyId) {
    await Promise.all([
      this.del(`property:${propertyId}`),
      this.del(`property:details:${propertyId}`),
      this.delPattern('search:*'),
      this.delPattern('home:*'),
    ]);
  },

  async invalidateCategoryCache() {
    await this.delPattern('categories:*');
  },
};

// Initialize Redis
const redisClient = initRedis();

export default redisClient;
