import { NextRequest } from "next/server"
import { auth } from "@workspace/auth/server"
import { notificationEmitter, type NotificationLiveEvent } from "@workspace/api"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 })
  }

  const userId = session.user.id
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection ping
      controller.enqueue(encoder.encode(`event: ping\ndata: ${Date.now()}\n\n`))

      const onNotification = (data: NotificationLiveEvent) => {
        try {
          controller.enqueue(
            encoder.encode(`event: notification\ndata: ${JSON.stringify(data)}\n\n`)
          )
        } catch (err) {
          console.error("[SSE Stream] Error enqueuing notification event:", err)
        }
      }

      const unsubscribe = notificationEmitter.onUser(userId, onNotification)

      // Send heartbeat ping every 25s to keep connection alive
      const pingInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`event: ping\ndata: ${Date.now()}\n\n`))
        } catch {
          clearInterval(pingInterval)
        }
      }, 25000)

      req.signal.addEventListener("abort", () => {
        clearInterval(pingInterval)
        unsubscribe()
        try {
          controller.close()
        } catch {}
      })
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  })
}
