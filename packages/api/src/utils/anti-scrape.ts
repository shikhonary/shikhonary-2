import crypto from "node:crypto"
import { TRPCError } from "@trpc/server"
import type { PrismaClient } from "@workspace/db/main"
import {
  getRateLimitStateJson,
  setRateLimitStateJson,
} from "@workspace/utils/rate-limit"
import { NotificationDispatcher } from "../services/notification-dispatcher"

const SUBSCRIPTION_CACHE_TTL_MS = 60_000
const subscriptionCache = new Map<string, { paid: boolean; expiresAt: number }>()

/**
 * Enforces pagination depth bounds to block automated full-table dumps (`page=1..N`).
 * Unfiltered browsing is capped tighter than narrowed chapter/search/board browsing.
 */
export function enforcePaginationDepth(input: {
  page?: number
  hasNarrowingFilter: boolean
}) {
  const page = input.page ?? 1
  const maxAllowedPage = input.hasNarrowingFilter ? 100 : 30
  if (page > maxAllowedPage) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: input.hasNarrowingFilter
        ? "অনুগ্রহ করে আরও নির্দিষ্ট ফিল্টার বা সার্চ কীওয়ার্ড ব্যবহার করুন।"
        : "গভীর পেজ ব্রাউজ করতে অনুগ্রহ করে অধ্যায়, বোর্ড, সোর্স বা সার্চ ফিল্টার নির্বাচন করুন।",
    })
  }
}

interface AnomalyTrackerEntry {
  lastPage: number
  lastCategory: string
  lastAt: number
  sequentialHits: number
  windowStartAt: number
  windowRequests: number
  cooldownUntil: number
  lastAlertAt: number
}

const ANOMALY_WINDOW_MS = 10 * 60_000
const ANOMALY_COOLDOWN_MS = 15 * 60_000
const ANOMALY_ALERT_THROTTLE_MS = 30 * 60_000
const ANOMALY_STATE_TTL_SEC = 35 * 60

/**
 * Behavioral anomaly detector for sequential/automated scraping.
 * Persists state in Upstash Redis when configured (with automatic in-memory fallback)
 * and alerts Super Admins on sustained bot-like behavior.
 */
export async function trackQuestionAccessAnomaly(
  db: PrismaClient,
  opts: {
    tenantId?: string | null
    userId?: string | null
    page: number
    category: string
    hasSearchFilter: boolean
  },
): Promise<void> {
  if (!opts.tenantId || !opts.userId) return

  const key = `anomaly:qaccess:${opts.tenantId}:${opts.userId}`
  const now = Date.now()
  let entry = await getRateLimitStateJson<AnomalyTrackerEntry>(key)

  if (!entry) {
    entry = {
      lastPage: opts.page,
      lastCategory: opts.category,
      lastAt: now,
      sequentialHits: 0,
      windowStartAt: now,
      windowRequests: 1,
      cooldownUntil: 0,
      lastAlertAt: 0,
    }
    await setRateLimitStateJson(key, entry, ANOMALY_STATE_TTL_SEC)
    return
  }

  if (entry.cooldownUntil > now) {
    const retrySec = Math.ceil((entry.cooldownUntil - now) / 1000)
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: `অস্বাভাবিক দ্রুতগতিতে প্রশ্ন অ্যাক্সেস শনাক্ত হয়েছে। অনুগ্রহ করে ${retrySec} সেকেন্ড পর আবার চেষ্টা করুন।`,
    })
  }

  if (now - entry.windowStartAt > ANOMALY_WINDOW_MS) {
    entry.windowStartAt = now
    entry.windowRequests = 0
    entry.sequentialHits = 0
  }

  entry.windowRequests += 1

  const elapsedMs = now - entry.lastAt
  const isSequentialNext =
    entry.lastCategory === opts.category &&
    opts.page === entry.lastPage + 1 &&
    elapsedMs < 2500

  if (isSequentialNext) {
    entry.sequentialHits += 1
  } else if (elapsedMs > 10_000) {
    entry.sequentialHits = Math.max(0, entry.sequentialHits - 1)
  }

  entry.lastPage = opts.page
  entry.lastCategory = opts.category
  entry.lastAt = now

  // Trigger cooldown if a user exhibits clear automated page-walking or sustained bulk scraping
  const isSuspicious =
    entry.sequentialHits >= 12 ||
    (!opts.hasSearchFilter && entry.windowRequests >= 90)

  if (isSuspicious) {
    entry.cooldownUntil = now + ANOMALY_COOLDOWN_MS
    entry.sequentialHits = 0

    if (now - entry.lastAlertAt > ANOMALY_ALERT_THROTTLE_MS) {
      entry.lastAlertAt = now
      void NotificationDispatcher.sendToSuperAdmins(
        {
          title: "সন্দেহজনক প্রশ্ন স্ক্র্যাপিং সতর্কতা",
          titleBn: "সন্দেহজনক প্রশ্ন স্ক্র্যাপিং সতর্কতা",
          message: `টেন্যান্ট (${opts.tenantId}) ও ইউজার (${opts.userId}) থেকে অস্বাভাবিক দ্রুতগতিতে প্রশ্ন ব্রাউজিং শনাক্ত হওয়ায় সাময়িক কুলডাউন প্রয়োগ করা হয়েছে।`,
          messageBn: `টেন্যান্ট (${opts.tenantId}) ও ইউজার (${opts.userId}) থেকে অস্বাভাবিক দ্রুতগতিতে প্রশ্ন ব্রাউজিং শনাক্ত হওয়ায় সাময়িক কুলডাউন প্রয়োগ করা হয়েছে।`,
          category: "SECURITY",
          priority: "HIGH",
          metadata: {
            tenantId: opts.tenantId,
            userId: opts.userId,
            windowRequests: entry.windowRequests,
            page: opts.page,
            category: opts.category,
          },
        },
        db,
      ).catch(() => {})
    }

    await setRateLimitStateJson(key, entry, ANOMALY_STATE_TTL_SEC)

    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: "অস্বাভাবিক দ্রুতগতিতে প্রশ্ন অ্যাক্সেস শনাক্ত হয়েছে। অনুগ্রহ করে ১৫ মিনিট পর আবার চেষ্টা করুন।",
    })
  }

  await setRateLimitStateJson(key, entry, ANOMALY_STATE_TTL_SEC)
}

/**
 * Checks whether a tenant currently has an active paid subscription
 * (non-free plan within its active billing period). Cached briefly to
 * avoid redundant DB lookups on high-frequency question queries.
 */
export async function hasActivePaidSubscription(
  db: PrismaClient,
  tenantId?: string | null,
): Promise<boolean> {
  if (!tenantId) return false

  const now = Date.now()
  const cached = subscriptionCache.get(tenantId)
  if (cached && cached.expiresAt > now) {
    return cached.paid
  }

  try {
    const sub = await db.subscription.findUnique({
      where: { tenantId },
      select: {
        status: true,
        currentPeriodEnd: true,
        plan: {
          select: {
            name: true,
          },
        },
      },
    })

    const paid = Boolean(
      sub &&
        sub.status === "ACTIVE" &&
        sub.plan?.name?.toLowerCase() !== "free" &&
        new Date(sub.currentPeriodEnd).getTime() > now,
    )

    subscriptionCache.set(tenantId, {
      paid,
      expiresAt: now + SUBSCRIPTION_CACHE_TTL_MS,
    })

    // Prevent unbounded growth in long-lived processes
    if (subscriptionCache.size > 2000) {
      for (const [key, entry] of subscriptionCache.entries()) {
        if (entry.expiresAt <= now) {
          subscriptionCache.delete(key)
        }
      }
    }

    return paid
  } catch {
    return false
  }
}

const ZERO_WIDTH_ZERO = "\u200B"
const ZERO_WIDTH_ONE = "\u200C"
const FINGERPRINT_SECRET =
  process.env["BETTER_AUTH_SECRET"] ||
  process.env["AUTH_SECRET"] ||
  "shikhonary-forensic-watermark-v1"

/**
 * Generates a short deterministic 12-bit binary tag for `(tenantId, userId)`
 * encoded as zero-width characters.
 */
function buildZeroWidthTag(tenantId: string, userId: string): string {
  const digest = crypto
    .createHmac("sha256", FINGERPRINT_SECRET)
    .update(`${tenantId}:${userId}`)
    .digest()
  // 12 bits (2 bytes masked) -> compact invisible marker
  const bits =
    ((digest[0] ?? 0) << 4) | ((digest[1] ?? 0) >> 4)
  let encoded = ""
  for (let i = 11; i >= 0; i--) {
    encoded += (bits >> i) & 1 ? ZERO_WIDTH_ONE : ZERO_WIDTH_ZERO
  }
  return encoded
}

/**
 * Embeds an invisible forensic watermark into plain prose text.
 * Never modifies text inside LaTeX math delimiters ($...$, $$...$$, \(...\), \[...\])
 * or HTML tags (<...>), and only inserts after an ASCII space between words so
 * Bengali conjuncts/ligatures and KaTeX rendering remain completely intact.
 */
export function embedForensicWatermark(
  text: string | null | undefined,
  tenantId?: string | null,
  userId?: string | null,
): string | null | undefined {
  if (!text || typeof text !== "string" || text.length < 12) return text
  if (!tenantId || !userId) return text

  // Split by math expressions and HTML tags so we only touch plain prose segments
  const protectedPattern =
    /(\$\$[\s\S]*?\$\$|\$[^$\n]+\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|<[^>]+>)/g
  const parts = text.split(protectedPattern)
  const tag = buildZeroWidthTag(tenantId, userId)

  let embedded = false
  const updatedParts = parts.map((part, idx) => {
    // Odd indices are captured math/HTML tokens — leave untouched
    if (idx % 2 === 1 || embedded) return part

    // Find a space followed by a non-space character in plain prose
    const spaceMatch = / (?=\S)/.exec(part)
    if (spaceMatch && spaceMatch.index >= 0) {
      embedded = true
      return (
        part.slice(0, spaceMatch.index + 1) +
        tag +
        part.slice(spaceMatch.index + 1)
      )
    }
    return part
  })

  return embedded ? updatedParts.join("") : text
}

const ANSWER_FIELDS_TO_STRIP = [
  "answer",
  "answerText",
  "answerA",
  "answerB",
  "answerC",
  "answerD",
  "answerKey",
  "answers",
  "solution",
  "solutionExplanation",
  "explanation",
  "sampleAnswer",
  "outline",
  "expansion",
] as const

const INTERNAL_AUDIT_FIELDS_TO_STRIP = [
  "createdById",
  "updatedById",
  "deletedAt",
] as const

/**
 * Sanitizes a question payload before returning it to the tenant client:
 * - Removes internal audit fields (`createdById`, `updatedById`, `deletedAt`).
 * - Strips answers & explanations when the tenant does not have an active paid
 *   subscription (unless the question is a custom tenant-owned question).
 * - Embeds a subtle invisible forensic fingerprint on global questions.
 */
export function sanitizeQuestionForTenant<T extends Record<string, any>>(
  item: T,
  opts: {
    hasPaidSubscription: boolean
    tenantId?: string | null
    userId?: string | null
  },
): T {
  if (!item || typeof item !== "object") return item

  const clone: Record<string, any> = { ...item }
  const isCustomOwned = clone.isGlobal === false

  for (const field of INTERNAL_AUDIT_FIELDS_TO_STRIP) {
    if (field in clone) {
      delete clone[field]
    }
  }

  if (!opts.hasPaidSubscription && !isCustomOwned) {
    for (const field of ANSWER_FIELDS_TO_STRIP) {
      if (field in clone) {
        clone[field] = undefined
      }
    }

    if (Array.isArray(clone.subQuestions)) {
      clone.subQuestions = clone.subQuestions.map((sq: any) => {
        if (!sq || typeof sq !== "object") return sq
        const { answer: _a, solution: _s, explanation: _e, ...rest } = sq
        return rest
      })
    }

    if (Array.isArray(clone.questions)) {
      clone.questions = clone.questions.map((sub: any) =>
        sanitizeQuestionForTenant(sub, opts),
      )
    }
  }

  // Embed forensic watermark only on global Shikhonary resources
  if (!isCustomOwned && opts.tenantId && opts.userId) {
    if (typeof clone.question === "string") {
      clone.question = embedForensicWatermark(
        clone.question,
        opts.tenantId,
        opts.userId,
      )
    }
    if (typeof clone.questionText === "string") {
      clone.questionText = embedForensicWatermark(
        clone.questionText,
        opts.tenantId,
        opts.userId,
      )
    }
    if (typeof clone.context === "string") {
      clone.context = embedForensicWatermark(
        clone.context,
        opts.tenantId,
        opts.userId,
      )
    }
    if (typeof clone.questionA === "string") {
      clone.questionA = embedForensicWatermark(
        clone.questionA,
        opts.tenantId,
        opts.userId,
      )
    }
  }

  return clone as T
}
