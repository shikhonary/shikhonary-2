"use client"

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react"
import { usePathname } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "@workspace/ui/components/sonner"
import { trpc } from "@/trpc/client"
import {
  getOrCreateVisitorToken,
  getSavedGuestProfile,
  saveGuestProfile,
  type GuestProfile,
} from "./visitor-token"

export type HomeSupportTopic =
  | "PRICING"
  | "DEMO"
  | "ONBOARDING"
  | "OMR"
  | "ONLINE_EXAM"
  | "CONTACT"
  | "GENERAL"

export const OPEN_HOME_SUPPORT_EVENT = "shikhonary:open-home-support"

export interface OpenHomeSupportDetail {
  topic?: HomeSupportTopic
  conversationId?: string | null
}

export function openHomeSupportChat(detail?: OpenHomeSupportDetail) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent<OpenHomeSupportDetail>(OPEN_HOME_SUPPORT_EVENT, { detail }))
}

export interface HomeSupportConversation {
  id: string
  topic: string
  subject: string | null
  status: string
  guestName: string | null
  guestPhone: string | null
  lastMessageAt: Date | string
  lastMessagePreview: string | null
  unreadByTenant: number
  createdAt: Date | string
}

export interface HomeSupportMessage {
  id: string
  conversationId: string
  senderType: "TENANT_USER" | "GUEST" | "ADMIN" | "AI" | "SYSTEM"
  senderId: string | null
  senderName: string | null
  body: string
  isRead: boolean
  createdAt: Date | string
}

interface HomeSupportContextValue {
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  viewMode: "chat" | "list"
  setViewMode: (mode: "chat" | "list") => void
  activeConversationId: string | null
  setActiveConversationId: (id: string | null) => void
  selectedTopic: HomeSupportTopic
  setSelectedTopic: (topic: HomeSupportTopic) => void
  guestProfile: GuestProfile
  updateGuestProfile: (profile: GuestProfile) => void
  openNewChat: (topic?: HomeSupportTopic) => void
  openThread: (conversationId: string) => void
  conversations: HomeSupportConversation[]
  activeConversation: HomeSupportConversation | null
  messages: HomeSupportMessage[]
  unreadCount: number
  isLoadingMessages: boolean
  isSending: boolean
  startConversation: (params: {
    guestName: string
    guestPhone: string
    guestInstitution?: string
    message: string
  }) => Promise<void>
  sendReply: (body: string) => Promise<void>
}

const HomeSupportContext = createContext<HomeSupportContextValue | null>(null)

export function useHomeSupport() {
  const ctx = useContext(HomeSupportContext)
  if (!ctx) {
    throw new Error("useHomeSupport must be used within HomeSupportProvider")
  }
  return ctx
}

export function HomeSupportProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const queryClient = useQueryClient()

  const [visitorToken, setVisitorToken] = useState("")
  const [guestProfile, setGuestProfile] = useState<GuestProfile>({ name: "", phone: "" })
  const [isOpen, setIsOpen] = useState(false)
  const [viewMode, setViewMode] = useState<"chat" | "list">("chat")
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [selectedTopic, setSelectedTopic] = useState<HomeSupportTopic>("GENERAL")
  const [isTabVisible, setIsTabVisible] = useState(true)
  const prevUnreadRef = useRef(0)

  useEffect(() => {
    setVisitorToken(getOrCreateVisitorToken())
    setGuestProfile(getSavedGuestProfile())
  }, [])

  useEffect(() => {
    if (typeof document === "undefined") return
    const onVis = () => setIsTabVisible(document.visibilityState === "visible")
    onVis()
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  const updateGuestProfile = useCallback((profile: GuestProfile) => {
    setGuestProfile(profile)
    saveGuestProfile(profile)
  }, [])

  const openNewChat = useCallback((topic: HomeSupportTopic = "GENERAL") => {
    setIsOpen(true)
    setViewMode("chat")
    setActiveConversationId(null)
    setSelectedTopic(topic)
  }, [])

  const openThread = useCallback((conversationId: string) => {
    setIsOpen(true)
    setViewMode("chat")
    setActiveConversationId(conversationId)
  }, [])

  // Support global custom open events from /contact, FAQ CTAs, etc.
  useEffect(() => {
    if (typeof window === "undefined") return
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<OpenHomeSupportDetail>).detail
      if (detail?.conversationId) {
        openThread(detail.conversationId)
      } else {
        openNewChat(detail?.topic || "GENERAL")
      }
    }
    window.addEventListener(OPEN_HOME_SUPPORT_EVENT, handler)
    return () => window.removeEventListener(OPEN_HOME_SUPPORT_EVENT, handler)
  }, [openNewChat, openThread])

  // Support deep link: /?support=open&thread=<id>
  useEffect(() => {
    if (typeof window === "undefined") return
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
  }, [openThread])

  const conversationsQuery = useQuery({
    ...trpc.support.publicConversations.queryOptions({
      visitorToken,
      limit: 15,
    }),
    enabled: Boolean(visitorToken),
    refetchInterval: isOpen && isTabVisible ? 5000 : 30000,
  })

  const conversations = (conversationsQuery.data?.items ?? []) as HomeSupportConversation[]
  const unreadCount = conversationsQuery.data?.totalUnread ?? 0

  // Notify via in-app toast when an admin replies while widget is closed
  useEffect(() => {
    if (unreadCount > prevUnreadRef.current && !isOpen) {
      toast("শিখনারী সাপোর্ট টিম থেকে নতুন উত্তর এসেছে", {
        action: {
          label: "দেখুন",
          onClick: () => {
            const unreadConv = conversations.find((c) => c.unreadByTenant > 0)
            if (unreadConv) {
              openThread(unreadConv.id)
            } else {
              setIsOpen(true)
            }
          },
        },
      })
    }
    prevUnreadRef.current = unreadCount
  }, [unreadCount, isOpen, conversations, openThread])

  const messagesQuery = useQuery({
    ...trpc.support.publicMessages.queryOptions({
      conversationId: activeConversationId || "",
      visitorToken,
    }),
    enabled: Boolean(visitorToken) && Boolean(activeConversationId),
    refetchInterval: isOpen && isTabVisible && Boolean(activeConversationId) ? 3000 : false,
  })

  const messages = (messagesQuery.data?.messages ?? []) as HomeSupportMessage[]
  const activeConversation =
    (messagesQuery.data?.conversation as HomeSupportConversation | undefined) ??
    conversations.find((c) => c.id === activeConversationId) ??
    null

  const createMutation = useMutation(
    trpc.support.publicCreateConversation.mutationOptions({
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

  const sendMutation = useMutation(
    trpc.support.publicSendMessage.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.support.pathFilter())
      },
      onError: (err) => {
        toast.error(err.message || "বার্তা পাঠানো যায়নি।")
      },
    })
  )

  const startConversation = useCallback(
    async (params: {
      guestName: string
      guestPhone: string
      guestInstitution?: string
      message: string
    }) => {
      const token = visitorToken || getOrCreateVisitorToken()
      if (!visitorToken) setVisitorToken(token)

      const profile: GuestProfile = {
        name: params.guestName.trim(),
        phone: params.guestPhone.trim(),
        institution: params.guestInstitution?.trim() || "",
      }
      updateGuestProfile(profile)

      await createMutation.mutateAsync({
        visitorToken: token,
        guestName: profile.name,
        guestPhone: profile.phone,
        guestInstitution: profile.institution || undefined,
        topic: selectedTopic,
        message: params.message.trim(),
        pathname,
      })
    },
    [visitorToken, updateGuestProfile, createMutation, selectedTopic, pathname]
  )

  const sendReply = useCallback(
    async (body: string) => {
      if (!activeConversationId) return
      const token = visitorToken || getOrCreateVisitorToken()
      await sendMutation.mutateAsync({
        conversationId: activeConversationId,
        visitorToken: token,
        body: body.trim(),
      })
    },
    [activeConversationId, visitorToken, sendMutation]
  )

  return (
    <HomeSupportContext.Provider
      value={{
        isOpen,
        setIsOpen,
        viewMode,
        setViewMode,
        activeConversationId,
        setActiveConversationId,
        selectedTopic,
        setSelectedTopic,
        guestProfile,
        updateGuestProfile,
        openNewChat,
        openThread,
        conversations,
        activeConversation,
        messages,
        unreadCount,
        isLoadingMessages: messagesQuery.isLoading,
        isSending: createMutation.isPending || sendMutation.isPending,
        startConversation,
        sendReply,
      }}
    >
      {children}
    </HomeSupportContext.Provider>
  )
}
