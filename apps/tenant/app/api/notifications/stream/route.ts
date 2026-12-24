import { NextRequest } from "next/server"
import { auth } from "@workspace/auth/server"
import {
  createTenantCaller,
  createTRPCContext,
  notificationEmitter,
  type NotificationLiveEvent,
} from "@workspace/api"
import {
  acquireConcurrencySlot,
  buildRateLimitHeaders,
  checkRateLimit,
  createRateLimitJsonResponse,
} from "@workspace/utils/rate-limit"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 })
  }

  const userId = session.user.id

  // Verify active, non-suspended tenant membership and resolve active tenantId for stream isolation
  let activeTenantId: string
  try {
    const trpcContext = await createTRPCContext({ headers: req.headers })
    const caller = createTenantCaller(trpcContext)
    const tenant = await caller.tenant.current()
    activeTenantId = tenant.id
  } catch {
    return new Response("Forbidden", { status: 403 })
  }

  const connectLimit = await checkRateLimit({
    scope: "sse:connect",
    key: userId,
    limit: 15,
    windowMs: 60_000,
  })
  if (!connectLimit.allowed) {
    return createRateLimitJsonResponse(
      connectLimit,
      "নোটিফিকেশন কানেকশন সীমা অতিক্রম করেছে। কিছুক্ষণ পর আবার চেষ্টা করুন।"
    )
  }

  const slot = await acquireConcurrencySlot({
    scope: "sse:active",
    key: userId,
    limit: 4,
    ttlMs: 3_600_000,
  })
  if (!slot.acquired) {
    return new Response(
      JSON.stringify({
        error: "একই সাথে সর্বোচ্চ ৪টি নোটিফিকেশন স্ট্রিম চালু রাখা যাবে।",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Retry-After": "15",
          ...buildRateLimitHeaders(connectLimit),
        },
      }
    )
  }

  const encoder = new TextEncoder()
  let cleanupDone = false
  let pingInterval: ReturnType<typeof setInterval> | undefined
  let unsubscribe: (() => void) | undefined

  const cleanup = () => {
    if (cleanupDone) return
    cleanupDone = true
    if (pingInterval) clearInterval(pingInterval)
    unsubscribe?.()
    void slot.release()
  }

  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection ping
      controller.enqueue(encoder.encode(`event: ping\ndata: ${Date.now()}\n\n`))

      const onNotification = (data: NotificationLiveEvent) => {
        // Prevent cross-tenant notification leakage in live SSE streams
        if (data.tenantId && data.tenantId !== activeTenantId) {
          return
        }
        try {
          controller.enqueue(
            encoder.encode(`event: notification\ndata: ${JSON.stringify(data)}\n\n`)
          )
        } catch (err) {
          console.error("[SSE Stream] Error enqueuing notification event:", err)
        }
      }

      unsubscribe = notificationEmitter.onUser(userId, onNotification)

      // Send heartbeat ping every 25s to keep connection alive
      pingInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`event: ping\ndata: ${Date.now()}\n\n`))
        } catch {
          cleanup()
        }
      }, 25000)

      req.signal.addEventListener("abort", () => {
        cleanup()
        try {
          controller.close()
        } catch {}
      })
    },
    cancel() {
      cleanup()
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      ...buildRateLimitHeaders(connectLimit),
    },
  })
}
