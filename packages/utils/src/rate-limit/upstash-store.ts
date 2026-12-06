import type { RateLimitDecision, RateLimitStore } from "./types";

/**
 * Atomic Sliding Window Counter in Redis Lua.
 * KEYS[1] = current window bucket
 * KEYS[2] = previous window bucket
 * ARGV[1] = limit
 * ARGV[2] = windowMs
 * ARGV[3] = prevWeight (string float 0..1)
 * ARGV[4] = ttlSec (2 * windowSec + 5)
 *
 * Returns { allowed (1|0), remaining, effectiveCount }
 */
const SLIDING_WINDOW_LUA = `
local currKey = KEYS[1]
local prevKey = KEYS[2]
local limit = tonumber(ARGV[1])
local prevWeight = tonumber(ARGV[3])
local ttlSec = tonumber(ARGV[4])

local prevCount = tonumber(redis.call("GET", prevKey) or "0")
local currCount = tonumber(redis.call("GET", currKey) or "0")

local effective = (prevCount * prevWeight) + currCount
if effective + 1 > limit then
  return {0, 0, math.floor(effective)}
end

local newCurr = redis.call("INCR", currKey)
if newCurr == 1 then
  redis.call("EXPIRE", currKey, ttlSec)
end

local newEffective = (prevCount * prevWeight) + newCurr
local remaining = math.max(0, limit - math.floor(newEffective))
return {1, remaining, math.floor(newEffective)}
`;

/**
 * Atomic Concurrency Slot acquisition using a Redis ZSET keyed by expiration timestamp.
 * KEYS[1] = concurrency zset key
 * ARGV[1] = nowMs
 * ARGV[2] = expiresAtMs
 * ARGV[3] = limit
 * ARGV[4] = token
 * ARGV[5] = keyTtlSec
 */
const ACQUIRE_CONCURRENCY_LUA = `
local key = KEYS[1]
local nowMs = tonumber(ARGV[1])
local expiresAtMs = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local token = ARGV[4]
local keyTtlSec = tonumber(ARGV[5])

redis.call("ZREMRANGEBYSCORE", key, "-inf", nowMs)
local active = redis.call("ZCARD", key)
if active >= limit then
  return {0, active}
end

redis.call("ZADD", key, expiresAtMs, token)
redis.call("EXPIRE", key, keyTtlSec)
return {1, active + 1}
`;

export class UpstashRateLimitStore implements RateLimitStore {
  readonly backend = "upstash" as const;
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(url: string, token: string) {
    this.baseUrl = url.replace(/\/+$/, "");
    this.token = token;
  }

  private async exec<T = unknown>(command: unknown[]): Promise<T> {
    const res = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Upstash HTTP ${res.status}: ${text.slice(0, 200)}`);
    }

    const payload = (await res.json()) as { result?: T; error?: string };
    if (payload.error) {
      throw new Error(`Upstash Redis error: ${payload.error}`);
    }
    return payload.result as T;
  }

  async consume(
    key: string,
    limit: number,
    windowMs: number,
  ): Promise<RateLimitDecision> {
    const now = Date.now();
    const currentBucket = Math.floor(now / windowMs);
    const prevBucket = currentBucket - 1;
    const currentWindowStart = currentBucket * windowMs;
    const resetAt = currentWindowStart + windowMs;
    const elapsedInWindow = now - currentWindowStart;
    const prevWeight = Math.max(0, (windowMs - elapsedInWindow) / windowMs);
    const ttlSec = Math.max(2, Math.ceil((windowMs * 2) / 1000) + 5);

    const currKey = `rl:sw:${key}:${currentBucket}`;
    const prevKey = `rl:sw:${key}:${prevBucket}`;

    const result = await this.exec<[number, number, number]>([
      "EVAL",
      SLIDING_WINDOW_LUA,
      2,
      currKey,
      prevKey,
      String(limit),
      String(windowMs),
      prevWeight.toFixed(6),
      String(ttlSec),
    ]);

    const allowed = Number(result?.[0] ?? 1) === 1;
    const remaining = Math.max(0, Number(result?.[1] ?? 0));
    const retryAfterSec = allowed
      ? 0
      : Math.max(1, Math.ceil((resetAt - now) / 1000));

    return {
      allowed,
      limit,
      remaining,
      resetAt,
      retryAfterSec,
    };
  }

  async acquireConcurrency(
    key: string,
    limit: number,
    ttlMs: number,
  ): Promise<{ acquired: boolean; active: number; token: string }> {
    const now = Date.now();
    const expiresAtMs = now + ttlMs;
    const keyTtlSec = Math.max(10, Math.ceil(ttlMs / 1000) + 30);
    const token = crypto.randomUUID();
    const redisKey = `rl:cc:${key}`;

    const result = await this.exec<[number, number]>([
      "EVAL",
      ACQUIRE_CONCURRENCY_LUA,
      1,
      redisKey,
      String(now),
      String(expiresAtMs),
      String(limit),
      token,
      String(keyTtlSec),
    ]);

    const acquired = Number(result?.[0] ?? 0) === 1;
    const active = Number(result?.[1] ?? 0);

    return {
      acquired,
      active,
      token: acquired ? token : "",
    };
  }

  async releaseConcurrency(key: string, token: string): Promise<void> {
    if (!token) return;
    await this.exec(["ZREM", `rl:cc:${key}`, token]);
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.exec<string | null>(["GET", key]);
    if (!raw || typeof raw !== "string") return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async setJson<T>(key: string, value: T, ttlSec: number): Promise<void> {
    const safeTtl = Math.max(1, Math.ceil(ttlSec));
    await this.exec(["SET", key, JSON.stringify(value), "EX", String(safeTtl)]);
  }
}
