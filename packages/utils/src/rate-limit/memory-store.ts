import type { RateLimitDecision, RateLimitStore } from "./types";

interface WindowEntry {
  windowStart: number;
  currentCount: number;
  previousCount: number;
  expiresAt: number;
}

interface MemoryStoreState {
  windows: Map<string, WindowEntry>;
  concurrency: Map<string, Map<string, number>>;
  cleanupTimerStarted: boolean;
}

const MAX_WINDOW_ENTRIES = 50_000;
const CLEANUP_INTERVAL_MS = 60_000;

const globalForRateLimit = globalThis as unknown as {
  __shikhonaryRateLimitMemory?: MemoryStoreState;
};

function getMemoryState(): MemoryStoreState {
  if (!globalForRateLimit.__shikhonaryRateLimitMemory) {
    globalForRateLimit.__shikhonaryRateLimitMemory = {
      windows: new Map(),
      concurrency: new Map(),
      cleanupTimerStarted: false,
    };
  }

  const state = globalForRateLimit.__shikhonaryRateLimitMemory;
  if (!state.cleanupTimerStarted && typeof setInterval === "function") {
    state.cleanupTimerStarted = true;
    const timer = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of state.windows) {
        if (entry.expiresAt <= now) {
          state.windows.delete(key);
        }
      }
      for (const [cKey, tokens] of state.concurrency) {
        for (const [token, exp] of tokens) {
          if (exp <= now) {
            tokens.delete(token);
          }
        }
        if (tokens.size === 0) {
          state.concurrency.delete(cKey);
        }
      }
    }, CLEANUP_INTERVAL_MS) as unknown as { unref?: () => void };

    timer.unref?.();
  }

  return state;
}

function pruneOverflow(windows: Map<string, WindowEntry>, now: number): void {
  if (windows.size < MAX_WINDOW_ENTRIES) return;

  for (const [k, v] of windows) {
    if (v.expiresAt <= now) {
      windows.delete(k);
    }
  }

  if (windows.size < MAX_WINDOW_ENTRIES) return;

  const toDelete = windows.size - MAX_WINDOW_ENTRIES + 1000;
  let removed = 0;
  for (const k of windows.keys()) {
    windows.delete(k);
    removed++;
    if (removed >= toDelete) break;
  }
}

export class InMemoryRateLimitStore implements RateLimitStore {
  readonly backend = "memory" as const;

  async consume(
    key: string,
    limit: number,
    windowMs: number,
  ): Promise<RateLimitDecision> {
    const now = Date.now();
    const state = getMemoryState();
    const currentWindowStart = Math.floor(now / windowMs) * windowMs;
    const prevWindowStart = currentWindowStart - windowMs;
    const elapsedInWindow = now - currentWindowStart;
    const prevWeight = Math.max(0, (windowMs - elapsedInWindow) / windowMs);

    let entry = state.windows.get(key);
    if (!entry || entry.expiresAt <= now) {
      pruneOverflow(state.windows, now);
      entry = {
        windowStart: currentWindowStart,
        currentCount: 0,
        previousCount: 0,
        expiresAt: currentWindowStart + windowMs * 2,
      };
    } else if (entry.windowStart !== currentWindowStart) {
      if (entry.windowStart === prevWindowStart) {
        entry = {
          windowStart: currentWindowStart,
          currentCount: 0,
          previousCount: entry.currentCount,
          expiresAt: currentWindowStart + windowMs * 2,
        };
      } else {
        entry = {
          windowStart: currentWindowStart,
          currentCount: 0,
          previousCount: 0,
          expiresAt: currentWindowStart + windowMs * 2,
        };
      }
    }

    const effectiveCount = entry.previousCount * prevWeight + entry.currentCount;
    const resetAt = currentWindowStart + windowMs;

    if (effectiveCount + 1 > limit) {
      const retryAfterSec = Math.max(1, Math.ceil((resetAt - now) / 1000));
      state.windows.set(key, entry);
      return {
        allowed: false,
        limit,
        remaining: 0,
        resetAt,
        retryAfterSec,
      };
    }

    entry.currentCount += 1;
    entry.expiresAt = currentWindowStart + windowMs * 2;
    state.windows.set(key, entry);

    const newEffective = Math.floor(entry.previousCount * prevWeight + entry.currentCount);
    const remaining = Math.max(0, limit - newEffective);

    return {
      allowed: true,
      limit,
      remaining,
      resetAt,
      retryAfterSec: 0,
    };
  }

  async acquireConcurrency(
    key: string,
    limit: number,
    ttlMs: number,
  ): Promise<{ acquired: boolean; active: number; token: string }> {
    const now = Date.now();
    const state = getMemoryState();
    let bucket = state.concurrency.get(key);
    if (!bucket) {
      bucket = new Map();
      state.concurrency.set(key, bucket);
    }

    for (const [tok, exp] of bucket) {
      if (exp <= now) {
        bucket.delete(tok);
      }
    }

    if (bucket.size >= limit) {
      return {
        acquired: false,
        active: bucket.size,
        token: "",
      };
    }

    const token = crypto.randomUUID();
    bucket.set(token, now + ttlMs);
    return {
      acquired: true,
      active: bucket.size,
      token,
    };
  }

  async releaseConcurrency(key: string, token: string): Promise<void> {
    if (!token) return;
    const state = getMemoryState();
    const bucket = state.concurrency.get(key);
    if (!bucket) return;
    bucket.delete(token);
    if (bucket.size === 0) {
      state.concurrency.delete(key);
    }
  }
}
