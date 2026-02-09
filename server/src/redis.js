const Redis = require('ioredis');

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379,
  lazyConnect: true,
});

let connected = false;

redis.connect().then(() => {
  connected = true;
  console.log('Redis connected');
}).catch((err) => {
  console.warn('Redis connection failed, caching disabled:', err.message);
});

async function cacheGet(key) {
  if (!connected) return null;
  try {
    const val = await redis.get(key);
    return val ? JSON.parse(val) : null;
  } catch {
    return null;
  }
}

async function cacheSet(key, value, ttlMs) {
  if (!connected) return;
  try {
    await redis.set(key, JSON.stringify(value), 'PX', ttlMs);
  } catch {
    // ignore
  }
}

async function cacheDel(key) {
  if (!connected) return;
  try {
    await redis.del(key);
  } catch {
    // ignore
  }
}

module.exports = { redis, cacheGet, cacheSet, cacheDel };
