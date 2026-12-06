export type RateLimitMode = "enforce" | "dry-run" | "off";

export type RateLimitBackend = "upstash" | "memory" | "bypass";

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSec: number;
}

export interface RateLimitResult extends RateLimitDecision {
  mode: RateLimitMode;
  backend: RateLimitBackend;
  scope: string;
  key: string;
}

export interface RateLimitOptions {
  scope: string;
  key: string;
  limit: number;
  windowMs: number;
}

export interface ConcurrencyAcquisition {
  acquired: boolean;
  active: number;
  limit: number;
  token: string;
  backend: RateLimitBackend;
  release: () => Promise<void>;
}

export interface ConcurrencyOptions {
  scope: string;
  key: string;
  limit: number;
  ttlMs?: number;
}

export interface RateLimitStore {
  readonly backend: Exclude<RateLimitBackend, "bypass">;
  consume(key: string, limit: number, windowMs: number): Promise<RateLimitDecision>;
  acquireConcurrency(
    key: string,
    limit: number,
    ttlMs: number,
  ): Promise<{ acquired: boolean; active: number; token: string }>;
  releaseConcurrency(key: string, token: string): Promise<void>;
}
