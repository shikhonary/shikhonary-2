import "server-only"

import { TRPCError } from "@trpc/server"
import { checkRateLimit, getClientIp } from "@workspace/utils/rate-limit"

export type TrpcRateLimitCtx = {
  headers: Headers
  session?: { user?: { id?: string | null } | null } | null
  tenant?: { id?: string | null } | null
}

export type TrpcRateLimitKeyFn<TInput = Record<string, unknown>> = (opts: {
  ctx: TrpcRateLimitCtx
  input: TInput
  ip: string
  path: string
}) => string | null

export interface TrpcRateLimitRule<TInput = Record<string, unknown>> {
  scope: string
  limit: number
  windowMs: number
  key: "ip" | "user" | "tenant" | "tenant-user" | "user-or-ip" | TrpcRateLimitKeyFn<TInput>
  message?: string
}

function resolveKey<TInput>(
  rule: TrpcRateLimitRule<TInput>,
  ctx: TrpcRateLimitCtx,
  input: TInput,
  ip: string,
  path: string,
): string | null {
  if (typeof rule.key === "function") {
    return rule.key({ ctx, input, ip, path })
  }

  const userId = ctx.session?.user?.id ?? undefined
  const tenantId = ctx.tenant?.id ?? undefined

  switch (rule.key) {
    case "ip":
      return ip
    case "user":
      return userId ?? ip
    case "tenant":
      return tenantId ?? userId ?? ip
    case "tenant-user":
      return tenantId && userId ? `${tenantId}:${userId}` : userId ?? ip
    case "user-or-ip":
      return userId ? `u:${userId}` : `ip:${ip}`
  }
}

/**
 * Enforces one or more rate limit rules inside a tRPC middleware.
 * Throws `TRPCError("TOO_MANY_REQUESTS")` (HTTP 429) on limit breach.
 */
export async function enforceTrpcRateLimit<TInput = Record<string, unknown>>(
  rules: TrpcRateLimitRule<TInput> | TrpcRateLimitRule<TInput>[],
  opts: {
    ctx: TrpcRateLimitCtx
    rawInput: unknown
    path: string
  },
): Promise<void> {
  const ruleList = Array.isArray(rules) ? rules : [rules]
  const ip = getClientIp(opts.ctx.headers)
  const input = (opts.rawInput && typeof opts.rawInput === "object"
    ? opts.rawInput
    : {}) as TInput

  for (const rule of ruleList) {
    const resolvedKey = resolveKey(rule, opts.ctx, input, ip, opts.path)
    if (!resolvedKey) continue

    const result = await checkRateLimit({
      scope: rule.scope,
      key: resolvedKey,
      limit: rule.limit,
      windowMs: rule.windowMs,
    })

    if (!result.allowed) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message:
          rule.message ??
          `অনেক বেশি অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে ${result.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
        cause: { retryAfterSec: result.retryAfterSec, scope: rule.scope },
      })
    }
  }
}
