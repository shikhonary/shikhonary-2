"use client"

import React, { useEffect, useState, useCallback, useRef } from "react"
import { useRouter } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { authClient } from "@workspace/auth/client"
import { getClientMessaging } from "../lib/firebase-client"
import { getToken, onMessage } from "firebase/messaging"
import { useSupportStore } from "@/modules/support/client/use-support-store"
import { WebPushToast } from "../ui/web-push-toast"

// Module-level singleton refs so multiple useNotifications() mounts share 1 SSE & 1 FCM listener
let activeSseCount = 0
let sharedEventSource: EventSource | null = null
let activeFcmCount = 0
let sharedFcmUnsubscribe: (() => void) | undefined
let fcmSetupInFlight = false
let latestSseHandler: ((payload: any) => void) | null = null
let latestFcmHandler: ((payload: any) => void) | null = null
const recentPayloadKeys = new Map<string, number>()

function isDuplicateEvent(key: string): boolean {
  const now = Date.now()
  for (const [k, ts] of recentPayloadKeys) {
    if (now - ts > 4000) recentPayloadKeys.delete(k)
  }
  if (recentPayloadKeys.has(key)) return true
  recentPayloadKeys.set(key, now)
  return false
}

function isAppWindowFocused(): boolean {
  if (typeof document === "undefined") return false
  return document.visibilityState === "visible" && document.hasFocus()
}

export function useNotifications() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data: session } = authClient.useSession()
  const isSigningOut =
    typeof window !== "undefined" &&
    sessionStorage.getItem("shikhonary_signing_out") === "true"
  const isAuthenticated = !!session?.user?.id && !isSigningOut

  const [isPushSupported, setIsPushSupported] = useState(false)
  const [pushPermission, setPushPermission] = useState<NotificationPermission>("default")
  const [isRegisteringPush, setIsRegisteringPush] = useState(false)

  // 1. Fetch unread count (only when user is authenticated)
  const { data: unreadData, isLoading: isUnreadLoading } = useQuery({
    ...trpc.notification.unreadCount.queryOptions(),
    enabled: isAuthenticated,
  })
  const unreadCount = isAuthenticated ? (unreadData?.count ?? 0) : 0

  // 2. Fetch recent notifications (only when user is authenticated)
  const {
    data: listData,
    isLoading: isListLoading,
    refetch: refetchList,
  } = useQuery({
    ...trpc.notification.list.queryOptions({
      limit: 15,
    }),
    enabled: isAuthenticated,
  })
  const notifications = isAuthenticated ? (listData?.items ?? []) : []

  // 3. Mutations
  const markAsReadMutation = useMutation(
    trpc.notification.markAsRead.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.notification.pathFilter())
      },
    })
  )

  const markAllAsReadMutation = useMutation(
    trpc.notification.markAllAsRead.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.notification.pathFilter())
        toast.success("সকল বিজ্ঞপ্তি পঠিত হিসেবে চিহ্নিত করা হয়েছে")
      },
    })
  )

  const registerTokenMutation = useMutation(
    trpc.notification.registerDeviceToken.mutationOptions()
  )
  const registerTokenMutationRef = useRef(registerTokenMutation)
  registerTokenMutationRef.current = registerTokenMutation

  const unregisterTokenMutation = useMutation(
    trpc.notification.unregisterDeviceToken.mutationOptions()
  )
  const unregisterTokenMutationRef = useRef(unregisterTokenMutation)
  unregisterTokenMutationRef.current = unregisterTokenMutation

  // Reset signing out flag if active session exists
  useEffect(() => {
    if (isAuthenticated && typeof window !== "undefined") {
      sessionStorage.removeItem("shikhonary_signing_out")
    }
  }, [isAuthenticated])

  // 4. SSE Real-time Live Connection (singleton shared across hook mounts)
  useEffect(() => {
    if (typeof window === "undefined" || !isAuthenticated) return

    latestSseHandler = (payload: any) => {
      const dedupeKey = `sse:${payload.id || `${payload.title}:${payload.createdAt}`}`
      if (isDuplicateEvent(dedupeKey)) return

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([100, 50, 100])
      }

      const isSupportMessage =
        payload.category === "SUPPORT" || payload.metadata?.type === "SUPPORT_MESSAGE"
      const supportThreadId = payload.metadata?.conversationId as string | undefined
      if (isSupportMessage) {
        queryClient.invalidateQueries(trpc.support.pathFilter())
      }

      const supportState = useSupportStore.getState()
      const isViewingThisThread =
        isSupportMessage &&
        supportState.isOpen &&
        Boolean(supportThreadId) &&
        supportState.activeConversationId === supportThreadId

      if (!isViewingThisThread) {
        const toastTitle = payload.titleBn || payload.title || "শিখনারী বিজ্ঞপ্তি"
        const toastBody = payload.messageBn || payload.message || ""
        const onAction =
          isSupportMessage && supportThreadId
            ? () => useSupportStore.getState().openThread(supportThreadId)
            : payload.actionUrl
            ? () => router.push(payload.actionUrl)
            : undefined

        toast.custom(
          (t) =>
            React.createElement(WebPushToast, {
              title: toastTitle,
              body: toastBody,
              isSupport: isSupportMessage,
              actionLabel: isSupportMessage ? "চ্যাট খুলুন" : "বিস্তারিত দেখুন",
              onAction,
              onDismiss: () => toast.dismiss(t),
            }),
          { duration: 6000 }
        )
      }

      queryClient.invalidateQueries(trpc.notification.pathFilter())
    }

    activeSseCount += 1
    if (!sharedEventSource) {
      try {
        sharedEventSource = new EventSource("/api/notifications/stream")
        sharedEventSource.addEventListener("notification", (event) => {
          try {
            const payload = JSON.parse(event.data)
            latestSseHandler?.(payload)
          } catch (parseErr) {
            console.error("[SSE] Failed parsing notification payload:", parseErr)
          }
        })
        sharedEventSource.onerror = () => {
          // EventSource automatically retries on error
        }
      } catch (err) {
        console.warn("[SSE] EventSource connection failed:", err)
      }
    }

    return () => {
      activeSseCount = Math.max(0, activeSseCount - 1)
      if (activeSseCount === 0 && sharedEventSource) {
        sharedEventSource.close()
        sharedEventSource = null
      }
    }
  }, [isAuthenticated, queryClient, router])

  // 5. Firebase Foreground Push Listener & Permission Detection (singleton shared across mounts)
  useEffect(() => {
    if (typeof window === "undefined" || !isAuthenticated || !("Notification" in window)) {
      setIsPushSupported(false)
      return
    }

    setIsPushSupported(true)
    setPushPermission(Notification.permission)

    latestFcmHandler = (payload: any) => {
      const title =
        payload.notification?.title || payload.data?.title || payload.data?.titleBn || "বিজ্ঞপ্তি"
      const body =
        payload.notification?.body ||
        payload.data?.body ||
        payload.data?.message ||
        payload.data?.messageBn ||
        ""
      const actionUrl = payload.fcmOptions?.link || payload.data?.actionUrl
      const messageId = payload.messageId || `${title}:${body}:${payload.data?.conversationId || ""}`

      if (isDuplicateEvent(`fcm:${messageId}`)) return

      console.log("[FCM] Foreground message received:", payload)

      const isSupportMessage =
        payload.data?.category === "SUPPORT" || payload.data?.type === "SUPPORT_MESSAGE"
      const supportThreadId = payload.data?.conversationId
      if (isSupportMessage) {
        queryClient.invalidateQueries(trpc.support.pathFilter())
      }

      const supportState = useSupportStore.getState()
      const isViewingThisThread =
        isSupportMessage &&
        supportState.isOpen &&
        Boolean(supportThreadId) &&
        supportState.activeConversationId === supportThreadId

      if (!isViewingThisThread) {
        const onAction =
          isSupportMessage && supportThreadId
            ? () => useSupportStore.getState().openThread(supportThreadId)
            : actionUrl
            ? () => router.push(actionUrl)
            : undefined

        toast.custom(
          (t) =>
            React.createElement(WebPushToast, {
              title,
              body,
              isSupport: isSupportMessage,
              actionLabel: isSupportMessage ? "চ্যাট খুলুন" : "বিস্তারিত দেখুন",
              onAction,
              onDismiss: () => toast.dismiss(t),
            }),
          { duration: 6000 }
        )

        // Only trigger an OS push notification if the browser window is NOT focused
        if (!isAppWindowFocused() && Notification.permission === "granted") {
          try {
            new Notification(title, {
              body,
              icon: "/Logo.jpg",
              tag: supportThreadId ? `support-${supportThreadId}` : messageId,
              data: { url: actionUrl || "/" },
            })
          } catch {
            if ("serviceWorker" in navigator) {
              navigator.serviceWorker.ready
                .then((reg) => {
                  reg.showNotification(title, {
                    body,
                    icon: "/Logo.jpg",
                    tag: supportThreadId ? `support-${supportThreadId}` : messageId,
                    data: { url: actionUrl || "/" },
                  })
                })
                .catch(() => {})
            }
          }
        }
      }

      queryClient.invalidateQueries(trpc.notification.pathFilter())
    }

    activeFcmCount += 1
    if (!sharedFcmUnsubscribe && !fcmSetupInFlight) {
      fcmSetupInFlight = true
      getClientMessaging()
        .then((messaging) => {
          if (!messaging || activeFcmCount === 0) return
          sharedFcmUnsubscribe = onMessage(messaging, (payload) => {
            latestFcmHandler?.(payload)
          })
        })
        .finally(() => {
          fcmSetupInFlight = false
        })
    }

    return () => {
      activeFcmCount = Math.max(0, activeFcmCount - 1)
      if (activeFcmCount === 0 && sharedFcmUnsubscribe) {
        sharedFcmUnsubscribe()
        sharedFcmUnsubscribe = undefined
      }
    }
  }, [isAuthenticated, queryClient, router])

  // 6. Auto-sync / Register FCM device token if Notification.permission is already granted
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !isAuthenticated ||
      !session?.user?.id ||
      sessionStorage.getItem("shikhonary_signing_out") === "true" ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
    ) {
      return
    }

    let isCancelled = false

    const syncDeviceToken = async () => {
      try {
        const messaging = await getClientMessaging()
        if (!messaging || isCancelled) return

        let registration: ServiceWorkerRegistration | undefined
        if ("serviceWorker" in navigator) {
          registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js")
        }
        if (
          isCancelled ||
          !session?.user?.id ||
          sessionStorage.getItem("shikhonary_signing_out") === "true"
        ) {
          return
        }

        const vapidKey =
          process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
          "BIjyp9amFb-gumxWGHTbk4sEoEYkQMpNFErWG6U9DsAGd86OGA4UiznCOWYngWoaXRSxOx_zsT4Nyk4pODWrbgM"

        const currentToken = await getToken(messaging, {
          vapidKey,
          serviceWorkerRegistration: registration,
        })

        if (
          currentToken &&
          !isCancelled &&
          session?.user?.id &&
          sessionStorage.getItem("shikhonary_signing_out") !== "true"
        ) {
          const cachedToken = localStorage.getItem("shikhonary_fcm_token")
          const cachedUser = localStorage.getItem("shikhonary_fcm_user")

          if (cachedToken !== currentToken || cachedUser !== session.user.id) {
            try {
              await registerTokenMutationRef.current.mutateAsync({
                token: currentToken,
                platform: "WEB",
                userAgent: navigator.userAgent,
              })
              localStorage.setItem("shikhonary_fcm_token", currentToken)
              localStorage.setItem("shikhonary_fcm_user", session.user.id)
              console.log("[FCM] Device token registered successfully in backend.")
            } catch (mutationErr: any) {
              if (
                mutationErr?.data?.code === "UNAUTHORIZED" ||
                mutationErr?.message?.includes("signed in") ||
                mutationErr?.message?.includes("UNAUTHORIZED")
              ) {
                // Silently return if unauthenticated or signing out
                return
              }
              console.warn("[FCM] Auto-sync device token failed:", mutationErr?.message)
            }
          }
        }
      } catch (err: any) {
        console.warn("[FCM] Auto-sync device token skipped:", err?.message)
      }
    }

    void syncDeviceToken()

    return () => {
      isCancelled = true
    }
  }, [isAuthenticated, session?.user?.id])

  // 7. Request Web Push Permission & Register Device Token manually
  const requestPushPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("আপনার ব্রাউজারে পুশ নোটিফিকেশন সমর্থিত নয়।")
      return false
    }

    if (
      !session?.user?.id ||
      !isAuthenticated ||
      (typeof window !== "undefined" && sessionStorage.getItem("shikhonary_signing_out") === "true")
    ) {
      toast.error("পুশ নোটিফিকেশন চালু করতে প্রথমে লগইন করুন।")
      return false
    }

    setIsRegisteringPush(true)
    try {
      const permission = await Notification.requestPermission()
      setPushPermission(permission)

      if (permission !== "granted") {
        toast.error("পুশ নোটিফিকেশনের অনুমতি প্রদান করা হয়নি।")
        setIsRegisteringPush(false)
        return false
      }

      // Check session again after user prompt interaction
      if (
        !session?.user?.id ||
        sessionStorage.getItem("shikhonary_signing_out") === "true"
      ) {
        setIsRegisteringPush(false)
        return false
      }

      const messaging = await getClientMessaging()
      if (!messaging) {
        toast.error("ফায়ারবেস মেসেজিং সক্রিয় করা সম্ভব হয়নি।")
        setIsRegisteringPush(false)
        return false
      }

      const vapidKey =
        process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
        "BIjyp9amFb-gumxWGHTbk4sEoEYkQMpNFErWG6U9DsAGd86OGA4UiznCOWYngWoaXRSxOx_zsT4Nyk4pODWrbgM"

      let registration: ServiceWorkerRegistration | undefined
      if ("serviceWorker" in navigator) {
        registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js")
      }

      // Check session again after SW registration
      if (
        !session?.user?.id ||
        sessionStorage.getItem("shikhonary_signing_out") === "true"
      ) {
        setIsRegisteringPush(false)
        return false
      }

      const currentToken = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration: registration,
      })

      // Check session again before network mutation
      if (
        !session?.user?.id ||
        sessionStorage.getItem("shikhonary_signing_out") === "true"
      ) {
        setIsRegisteringPush(false)
        return false
      }

      if (currentToken) {
        await registerTokenMutationRef.current.mutateAsync({
          token: currentToken,
          platform: "WEB",
          userAgent: navigator.userAgent,
        })

        try {
          localStorage.setItem("shikhonary_fcm_token", currentToken)
          localStorage.setItem("shikhonary_fcm_user", session.user.id)
        } catch {}

        toast.success("পুশ নোটিফিকেশন সফলভাবে চালু করা হয়েছে!")
        setIsRegisteringPush(false)
        return true
      } else {
        toast.error("ডিভাইস টোকেন সংগ্রহ করা সম্ভব হয়নি।")
        setIsRegisteringPush(false)
        return false
      }
    } catch (err: any) {
      // If user signed out while token was being retrieved, suppress error silently
      if (
        err?.data?.code === "UNAUTHORIZED" ||
        err?.message?.includes("signed in") ||
        err?.message?.includes("UNAUTHORIZED")
      ) {
        setIsRegisteringPush(false)
        return false
      }

      console.error("[FCM] Error requesting push permission:", err)
      toast.error(err?.message || "পুশ নোটিফিকেশন সেটআপে ত্রুটি ঘটেছে।")
      setIsRegisteringPush(false)
      return false
    }
  }, [session?.user?.id, isAuthenticated])

  // 8. Unregister device token (for clean logout)
  const unregisterDeviceToken = useCallback(async () => {
    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("shikhonary_signing_out", "true")
      }
      const token = typeof window !== "undefined" ? localStorage.getItem("shikhonary_fcm_token") : null
      if (token) {
        await unregisterTokenMutationRef.current.mutateAsync({ token })
      }
    } catch (err) {
      // Silently ignore during sign out
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem("shikhonary_fcm_token")
        localStorage.removeItem("shikhonary_fcm_user")
      }
    }
  }, [])

  return {
    session,
    isAuthenticated,
    unreadCount,
    isUnreadLoading,
    notifications,
    isListLoading,
    refetchList,
    markAsRead: (id: string) => markAsReadMutation.mutate({ id }),
    markAllAsRead: () => markAllAsReadMutation.mutate(),
    isMarkingAllAsRead: markAllAsReadMutation.isPending,
    isPushSupported,
    pushPermission,
    isRegisteringPush,
    requestPushPermission,
    unregisterDeviceToken,
  }
}
