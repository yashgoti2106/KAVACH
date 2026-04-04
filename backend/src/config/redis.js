/**
 * KAVACH — Redis Client (Upstash)
 * Used for caching weather data, poller state, and trigger results.
 */

const Redis = require("ioredis");

let redis = null;

function getRedis() {
  if (!redis) {
    const url = process.env.REDIS_URL;
    if (!url) {
      console.log("⚠️ REDIS_URL not set — caching disabled");
      return null;
    }
    redis = new Redis(url, {
      tls: url.startsWith("rediss://") ? {} : undefined,
      maxRetriesPerRequest: 3,
      retryDelayOnFailover: 100,
      lazyConnect: true,
    });
    redis.on("connect", () => console.log("✅ Redis connected (Upstash)"));
    redis.on("error", (err) => console.log("⚠️ Redis error:", err.message));
    redis.connect().catch(() => {});
  }
  return redis;
}

// Cache helpers with TTL (in seconds)
async function cacheGet(key) {
  const r = getRedis();
  if (!r) return null;
  try {
    const val = await r.get(key);
    return val ? JSON.parse(val) : null;
  } catch { return null; }
}

async function cacheSet(key, value, ttlSeconds = 300) {
  const r = getRedis();
  if (!r) return;
  try {
    await r.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {}
}

async function cacheDel(key) {
  const r = getRedis();
  if (!r) return;
  try {
    await r.del(key);
  } catch {}
}

module.exports = { getRedis, cacheGet, cacheSet, cacheDel };
