import { getClientIp, getRateLimitMode, readEnv } from "./ip";
import { InMemoryRateLimitStore } from "./memory-store";
import { UpstashRateLimitStore } from "./upstash-store";
import type {
  ConcurrencyAcquisition,
  ConcurrencyOptions,
  RateLimitOptions,
  RateLimitResult,
  RateLimitStore,
} from "./types";

export * from "./types";
export { getClientIp, getRateLimitMode };

const globalForStore = globalThis as unknown as {
  __shikhonaryMemoryStore?: InMemoryRateLimitStore;
  __shikhonaryUpstashStore?: UpstashRateLimitStore;
  __shikhonaryUpstashWarnAt?: number;
};

function getMemoryStore(): InMemoryRateLimitStore {
  if (!globalForStore.__shikhonaryMemoryStore) {
    globalForStore.__shikhonaryMemoryStore = new InMemoryRateLimitStore();
  }
  return globalForStore.__shikhonaryMemoryStore;
}

function getUpstashStore(): UpstashRateLimitStore | null {
  const url = readEnv("UPSTASH_REDIS_REST_URL");
  const token = readEnv("UPSTASH_REDIS_REST_TOKEN");
  if (!url || !token) return null;

  if (!globalForStore.__shikhonaryUpstashStore) {
    globalForStore.__shikhonaryUpstashStore = new UpstashRateLimitStore(url, token);
  }
  return globalForStore.__shikhonaryUpstashStore;
}

function warnUpstashFallback(err: unknown): void {
  const now = Date.now();
  const lastWarn = globalForStore.__shikhonaryUpstashWarnAt ?? 0;
  if (now - lastWarn > 60_000) {
    globalForStore.__shikhonaryUpstashWarnAt = now;
    console.warn(
      "[RateLimit] Upstash Redis unavailable, falling back to in-memory store:",
      err instanceof Error ? err.message : String(err),
    );
  }
}

export function getRateLimitStore(): RateLimitStore {
  return getUpstashStore() ?? getMemoryStore();
}

function sanitizeKeyPart(part: string): string {
  return part.replace(/[^a-zA-Z0-9._:@/-]/g, "_").slice(0, 180);
}

/**
 * Checks and consumes 1 token from the sliding window for `(scope, key)`.
 * Automatically uses Upstash Redis when configured, with automatic in-memory fallback.
 */
export async function checkRateLimit(
  options: RateLimitOptions,
): Promise<RateLimitResult> {
  const mode = getRateLimitMode();
  const fullKey = `${sanitizeKeyPart(options.scope)}:${sanitizeKeyPart(options.key)}`;

  if (mode === "off") {
    return {
      allowed: true,
      limit: options.limit,
      remaining: options.limit,
      resetAt: Date.now() + options.windowMs,
      retryAfterSec: 0,
      mode,
      backend: "bypass",
      scope: options.scope,
      key: options.key,
    };
  }

  const upstash = getUpstashStore();
  let backend: "upstash" | "memory" = upstash ? "upstash" : "memory";
  let decision;

  if (upstash) {
    try {
      decision = await upstash.consume(fullKey, options.limit, options.windowMs);
    } catch (err) {
      warnUpstashFallback(err);
      backend = "memory";
      decision = await getMemoryStore().consume(
        fullKey,
        options.limit,
        options.windowMs,
      );
    }
  } else {
    decision = await getMemoryStore().consume(
      fullKey,
      options.limit,
      options.windowMs,
    );
  }

  if (!decision.allowed) {
    if (mode === "dry-run") {
      console.warn(
        `[RateLimit][DRY-RUN] Would block scope=${options.scope} key=${options.key} limit=${options.limit} retryAfter=${decision.retryAfterSec}s backend=${backend}`,
      );
      return {
        ...decision,
        allowed: true,
        mode,
        backend,
        scope: options.scope,
        key: options.key,
      };
    }

    console.warn(
      `[RateLimit][BLOCKED] scope=${options.scope} key=${options.key} limit=${options.limit} retryAfter=${decision.retryAfterSec}s backend=${backend}`,
    );
  }

  return {
    ...decision,
    mode,
    backend,
    scope: options.scope,
    key: options.key,
  };
}

/**
 * Acquires a bounded concurrency slot (used for OMR parallel batching & SSE active connections).
 */
export async function acquireConcurrencySlot(
  options: ConcurrencyOptions,
): Promise<ConcurrencyAcquisition> {
  const mode = getRateLimitMode();
  const ttlMs = options.ttlMs ?? 120_000;
  const fullKey = `${sanitizeKeyPart(options.scope)}:${sanitizeKeyPart(options.key)}`;

  if (mode === "off") {
    return {
      acquired: true,
      active: 0,
      limit: options.limit,
      token: "",
      backend: "bypass",
      release: async () => {},
    };
  }

  const upstash = getUpstashStore();
  let backend: "upstash" | "memory" = upstash ? "upstash" : "memory";
  let activeStore: RateLimitStore = upstash ?? getMemoryStore();
  let res: { acquired: boolean; active: number; token: string };

  if (upstash) {
    try {
      res = await upstash.acquireConcurrency(fullKey, options.limit, ttlMs);
    } catch (err) {
      warnUpstashFallback(err);
      backend = "memory";
      activeStore = getMemoryStore();
      res = await activeStore.acquireConcurrency(fullKey, options.limit, ttlMs);
    }
  } else {
    res = await getMemoryStore().acquireConcurrency(fullKey, options.limit, ttlMs);
  }

  const acquired = mode === "dry-run" ? true : res.acquired;
  if (!res.acquired) {
    const tag = mode === "dry-run" ? "DRY-RUN" : "BLOCKED";
    console.warn(
      `[RateLimit][${tag}] Concurrency cap reached scope=${options.scope} key=${options.key} active=${res.active}/${options.limit} backend=${backend}`,
    );
  }

  let released = false;
  const release = async () => {
    if (released || !res.token) return;
    released = true;
    try {
      await activeStore.releaseConcurrency(fullKey, res.token);
    } catch {
      // Ignore release errors — slot has automatic TTL expiration
    }
  };

  return {
    acquired,
    active: res.active,
    limit: options.limit,
    token: res.token,
    backend,
    release,
  };
}

export function buildRateLimitHeaders(
  result: Pick<RateLimitResult, "allowed" | "limit" | "remaining" | "resetAt" | "retryAfterSec">,
): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };

  if (!result.allowed && result.retryAfterSec > 0) {
    headers["Retry-After"] = String(result.retryAfterSec);
  }

  return headers;
}

export function createRateLimitJsonResponse(
  result: RateLimitResult,
  message: string,
): Response {
  return new Response(
    JSON.stringify({
      error: message,
      retryAfter: result.retryAfterSec,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        ...buildRateLimitHeaders(result),
      },
    },
  );
}

const globalForState = globalThis as unknown as {
  __shikhonaryMemoryJsonCache?: Map<string, { value: unknown; expiresAt: number }>;
};

function getMemoryJsonCache(): Map<string, { value: unknown; expiresAt: number }> {
  if (!globalForState.__shikhonaryMemoryJsonCache) {
    globalForState.__shikhonaryMemoryJsonCache = new Map();
  }
  return globalForState.__shikhonaryMemoryJsonCache;
}

/**
 * Reads a short-lived JSON state object from Upstash Redis when configured,
 * falling back to in-memory cache if Redis is unavailable.
 */
export async function getRateLimitStateJson<T>(key: string): Promise<T | null> {
  const safeKey = `rl:state:${sanitizeKeyPart(key)}`;
  const upstash = getUpstashStore();
  if (upstash) {
    try {
      return await upstash.getJson<T>(safeKey);
    } catch (err) {
      warnUpstashFallback(err);
    }
  }

  const cache = getMemoryJsonCache();
  const entry = cache.get(safeKey);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(safeKey);
    return null;
  }
  return entry.value as T;
}

/**
 * Writes a short-lived JSON state object to Upstash Redis when configured,
 * falling back to in-memory cache if Redis is unavailable.
 */
export async function setRateLimitStateJson<T>(
  key: string,
  value: T,
  ttlSec: number,
): Promise<void> {
  const safeKey = `rl:state:${sanitizeKeyPart(key)}`;
  const upstash = getUpstashStore();
  if (upstash) {
    try {
      await upstash.setJson(safeKey, value, ttlSec);
      return;
    } catch (err) {
      warnUpstashFallback(err);
    }
  }

  const cache = getMemoryJsonCache();
  cache.set(safeKey, {
    value,
    expiresAt: Date.now() + Math.max(1, ttlSec) * 1000,
  });
  if (cache.size > 3000) {
    const now = Date.now();
    for (const [k, v] of cache.entries()) {
      if (v.expiresAt <= now) cache.delete(k);
    }
  }
}
