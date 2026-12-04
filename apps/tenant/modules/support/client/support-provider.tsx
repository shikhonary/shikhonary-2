"use client"

import React, { createContext, useContext, useEffect, useState, useCallback } from "react"
import { usePathname } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { authClient } from "@workspace/auth/client"
import { useSupportStore, type SupportTopic } from "./use-support-store"

interface SupportConversationItem {
  id: string
  topic: string
  subject: string | null
  status: string
  handlingMode: string
  lastMessageAt: Date | string
  lastMessagePreview: string | null
  unreadByTenant: number
  createdAt: Date | string
}

interface SupportMessageItem {
  id: string
  conversationId: string
  senderType: "TENANT_USER" | "GUEST" | "ADMIN" | "AI" | "SYSTEM"
  senderId: string | null
  senderName: string | null
  body: string
  isRead: boolean
  createdAt: Date | string
}

interface SupportContextValue {
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  toggleOpen: () => void
  viewMode: "chat" | "list"
  setViewMode: (mode: "chat" | "list") => void
  activeConversationId: string | null
  setActiveConversationId: (id: string | null) => void
  selectedTopic: SupportTopic
  setSelectedTopic: (topic: SupportTopic) => void
  openNewChat: (topic?: SupportTopic) => void
  openThread: (conversationId: string) => void
  conversations: SupportConversationItem[]
  activeConversation: SupportConversationItem | null
  messages: SupportMessageItem[]
  unreadCount: number
  isLoadingConversations: boolean
  isLoadingMessages: boolean
  isSending: boolean
  sendMessageText: (body: string) => Promise<void>
}

const SupportContext = createContext<SupportContextValue | null>(null)

export function useSupport() {
  const ctx = useContext(SupportContext)
  if (!ctx) {
    throw new Error("useSupport must be used within SupportProvider")
  }
  return ctx
}

export function SupportProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const queryClient = useQueryClient()
  const { data: session } = authClient.useSession()
  const isAuthenticated = Boolean(session?.user?.id)

  const {
    isOpen,
    setIsOpen,
    toggleOpen,
    viewMode,
    setViewMode,
    activeConversationId,
    setActiveConversationId,
    selectedTopic,
    setSelectedTopic,
    openNewChat,
    openThread,
  } = useSupportStore()

  const [isTabVisible, setIsTabVisible] = useState(true)

  useEffect(() => {
    if (typeof document === "undefined") return
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState === "visible")
    }
    handleVisibility()
    document.addEventListener("visibilitychange", handleVisibility)
    return () => document.removeEventListener("visibilitychange", handleVisibility)
  }, [])

  // Handle deep links from Web Push notification clicks: /?support=open&thread=<id>
  useEffect(() => {
    if (typeof window === "undefined" || !isAuthenticated) return
    const params = new URLSearchParams(window.location.search)
    const supportAction = params.get("support")
    const threadId = params.get("thread")

    if (supportAction === "open" || threadId) {
      if (threadId) {
        openThread(threadId)
      } else {
        setIsOpen(true)
      }

      params.delete("support")
      params.delete("thread")
      const nextSearch = params.toString()
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`
      window.history.replaceState({}, "", cleanUrl)
    }
  }, [isAuthenticated, pathname, openThread, setIsOpen])

  // 1. Fetch user's support conversations in this tenant
  const conversationsQuery = useQuery({
    ...trpc.support.myConversations.queryOptions({ limit: 20 }),
    enabled: isAuthenticated,
    refetchInterval: isOpen && isTabVisible ? 5000 : 30000,
  })

  const conversations = (conversationsQuery.data?.items ?? []) as SupportConversationItem[]
  const unreadCount = conversationsQuery.data?.totalUnread ?? 0

  // Auto-select latest open thread on initial open if none selected and user hasn't explicitly started new
  useEffect(() => {
    if (isOpen && !activeConversationId && viewMode === "chat" && conversations.length > 0) {
      const latestActive = conversations.find(
        (c) => c.status !== "CLOSED" && c.status !== "RESOLVED"
      )
      if (latestActive && latestActive.unreadByTenant > 0) {
        setActiveConversationId(latestActive.id)
      }
    }
  }, [isOpen, activeConversationId, viewMode, conversations, setActiveConversationId])

  // 2. Fetch active conversation messages with adaptive 3s polling while open & visible
  const messagesQuery = useQuery({
    ...trpc.support.myMessages.queryOptions({
      conversationId: activeConversationId || "",
    }),
    enabled: isAuthenticated && Boolean(activeConversationId),
    refetchInterval: isOpen && isTabVisible && Boolean(activeConversationId) ? 3000 : false,
  })

  const messages = (messagesQuery.data?.messages ?? []) as SupportMessageItem[]
  const activeConversation =
    (messagesQuery.data?.conversation as SupportConversationItem | undefined) ??
    conversations.find((c) => c.id === activeConversationId) ??
    null

  const createConversationMutation = useMutation(
    trpc.support.createConversation.mutationOptions({
      onSuccess: (created) => {
        setActiveConversationId(created.id)
        setViewMode("chat")
        queryClient.invalidateQueries(trpc.support.pathFilter())
      },
      onError: (err) => {
        toast.error(err.message || "বার্তা পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।")
      },
    })
  )

  const sendMessageMutation = useMutation(
    trpc.support.sendMessage.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.support.pathFilter())
      },
      onError: (err) => {
        toast.error(err.message || "বার্তা পাঠানো যায়নি।")
      },
    })
  )

  const sendMessageText = useCallback(
    async (rawBody: string) => {
      const body = rawBody.trim()
      if (!body) return

      if (!activeConversationId) {
        await createConversationMutation.mutateAsync({
          topic: selectedTopic,
          message: body,
          pathname,
        })
      } else {
        await sendMessageMutation.mutateAsync({
          conversationId: activeConversationId,
          body,
        })
      }
    },
    [
      activeConversationId,
      selectedTopic,
      pathname,
      createConversationMutation,
      sendMessageMutation,
    ]
  )

  return (
    <SupportContext.Provider
      value={{
        isOpen,
        setIsOpen,
        toggleOpen,
        viewMode,
        setViewMode,
        activeConversationId,
        setActiveConversationId,
        selectedTopic,
        setSelectedTopic,
        openNewChat,
        openThread,
        conversations,
        activeConversation,
        messages,
        unreadCount,
        isLoadingConversations: conversationsQuery.isLoading,
        isLoadingMessages: messagesQuery.isLoading,
        isSending: createConversationMutation.isPending || sendMessageMutation.isPending,
        sendMessageText,
      }}
    >
      {children}
    </SupportContext.Provider>
  )
}
