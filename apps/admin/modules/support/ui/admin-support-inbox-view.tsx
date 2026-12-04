"use client"

import React, { useState, useEffect, useRef } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"
import {
  Headphones,
  Search,
  Send,
  Loader2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Building2,
  User,
  Bot,
  MessageSquare,
  Globe,
  Phone,
} from "lucide-react"

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  OPEN: {
    label: "Open",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  },
  WAITING_ADMIN: {
    label: "Needs Reply",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },
  WAITING_USER: {
    label: "Replied",
    className: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  },
  RESOLVED: {
    label: "Resolved",
    className: "bg-muted text-muted-foreground border-border",
  },
  CLOSED: {
    label: "Closed",
    className: "bg-muted text-muted-foreground border-border",
  },
}

const TOPIC_LABELS: Record<string, string> = {
  BILLING: "Billing & Credits",
  PRICING: "Pricing & Plans",
  DEMO: "Free Demo",
  ONBOARDING: "Onboarding",
  QUESTION_PAPER: "Question Paper",
  OMR: "OMR Verifier",
  ONLINE_EXAM: "Online Exam",
  TECHNICAL: "Technical",
  CONTACT: "Contact Form",
  GENERAL: "General",
}

function formatTime(dateInput: Date | string): string {
  return new Date(dateInput).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatRelative(dateInput: Date | string): string {
  const date = new Date(dateInput)
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60) return "Just now"
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

export function AdminSupportInboxView() {
  const queryClient = useQueryClient()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [sourceFilter, setSourceFilter] = useState<"ALL" | "TENANT" | "HOME">("ALL")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [search, setSearch] = useState("")
  const [replyText, setReplyText] = useState("")
  const [isTabVisible, setIsTabVisible] = useState(true)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof document === "undefined") return
    const onVis = () => setIsTabVisible(document.visibilityState === "visible")
    onVis()
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  // Support deep link: /support?thread=<id>
  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const thread = params.get("thread")
    if (thread) {
      setSelectedId(thread)
    }
  }, [])

  const listQuery = useQuery({
    ...trpc.support.adminList.queryOptions({
      source: sourceFilter === "ALL" ? undefined : sourceFilter,
      status: statusFilter === "ALL" ? undefined : (statusFilter as any),
      search: search.trim() || undefined,
      limit: 50,
    }),
    refetchInterval: isTabVisible ? 5000 : false,
  })

  const conversations = listQuery.data?.items ?? []
  const totalUnread = listQuery.data?.totalUnread ?? 0

  useEffect(() => {
    if (!selectedId && conversations.length > 0) {
      setSelectedId(conversations[0]!.id)
    }
  }, [selectedId, conversations])

  const threadQuery = useQuery({
    ...trpc.support.adminMessages.queryOptions({
      conversationId: selectedId || "",
    }),
    enabled: Boolean(selectedId),
    refetchInterval: isTabVisible && Boolean(selectedId) ? 3000 : false,
  })

  const activeConversation = threadQuery.data?.conversation
  const messages = threadQuery.data?.messages ?? []

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages.length, selectedId])

  const sendReplyMutation = useMutation(
    trpc.support.adminSendMessage.mutationOptions({
      onSuccess: () => {
        setReplyText("")
        queryClient.invalidateQueries(trpc.support.pathFilter())
      },
      onError: (err) => {
        toast.error(err.message || "Failed to send reply")
      },
    })
  )

  const updateStatusMutation = useMutation(
    trpc.support.adminUpdateStatus.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.support.pathFilter())
        toast.success("Conversation status updated")
      },
      onError: (err) => {
        toast.error(err.message || "Failed to update status")
      },
    })
  )

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedId || !replyText.trim() || sendReplyMutation.isPending) return
    await sendReplyMutation.mutateAsync({
      conversationId: selectedId,
      body: replyText.trim(),
    })
  }

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] min-h-[540px] gap-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-600/10 text-emerald-600 border border-emerald-600/20 flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight">Tenant Support Desk</h1>
              {totalUnread > 0 && (
                <Badge className="bg-rose-600 text-white hover:bg-rose-600">
                  {totalUnread} unread
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Real-time tenant support inbox with automatic Web Push delivery on replies
            </p>
          </div>
        </div>
      </div>

      {/* Split Pane */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        {/* Left: Conversation List */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-border flex flex-col min-h-0 max-h-[300px] lg:max-h-none">
          <div className="p-3 border-b border-border space-y-2.5 bg-muted/20">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tenant, user, or message..."
                className="pl-9 h-9 text-xs rounded-xl"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { key: "ALL", label: "All Sources" },
                { key: "TENANT", label: "Tenant" },
                { key: "HOME", label: "Home Leads" },
              ].map((src) => (
                <button
                  key={src.key}
                  type="button"
                  onClick={() => setSourceFilter(src.key as "ALL" | "TENANT" | "HOME")}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer",
                    sourceFilter === src.key
                      ? "bg-emerald-600 text-white"
                      : "bg-background hover:bg-muted text-muted-foreground border border-border"
                  )}
                >
                  {src.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { key: "ALL", label: "All" },
                { key: "WAITING_ADMIN", label: "Needs Reply" },
                { key: "WAITING_USER", label: "Replied" },
                { key: "RESOLVED", label: "Resolved" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer",
                    statusFilter === tab.key
                      ? "bg-primary text-primary-foreground"
                      : "bg-background hover:bg-muted text-muted-foreground border border-border"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border/60">
            {listQuery.isLoading ? (
              <div className="flex items-center justify-center py-12 text-xs text-muted-foreground gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading conversations...
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-muted-foreground gap-2">
                <MessageSquare className="w-7 h-7 opacity-40" />
                <p className="text-xs">No support conversations found.</p>
              </div>
            ) : (
              conversations.map((conv) => {
                const badge = STATUS_BADGE[conv.status] ?? STATUS_BADGE["OPEN"]!
                const isSelected = conv.id === selectedId
                const isHomeLead = conv.source === "HOME"
                const displayTitle = isHomeLead
                  ? conv.guestName || "Home Visitor"
                  : conv.tenant?.nameBn || conv.tenant?.name || "Tenant"
                const subline = isHomeLead
                  ? `${conv.guestPhone || conv.guestEmail || "Guest"} • ${TOPIC_LABELS[conv.topic] || conv.topic}`
                  : `${conv.user?.name || conv.user?.email || "User"} • ${TOPIC_LABELS[conv.topic] || conv.topic}`

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedId(conv.id)}
                    className={cn(
                      "w-full text-left p-3.5 transition-colors cursor-pointer hover:bg-muted/40",
                      isSelected && "bg-primary/5 border-l-4 border-l-primary"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isHomeLead && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[9px] font-bold uppercase shrink-0">
                            Home
                          </span>
                        )}
                        <span className="font-semibold text-xs text-foreground truncate">
                          {displayTitle}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0",
                          badge.className
                        )}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground mb-1">
                      <span className="truncate">{subline}</span>
                      <span className="text-[10px] shrink-0">
                        {formatRelative(conv.lastMessageAt)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground truncate">
                        {conv.lastMessagePreview || conv.subject}
                      </p>
                      {conv.unreadByAdmin > 0 && (
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                          {conv.unreadByAdmin}
                        </span>
                      )}
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Right: Active Thread */}
        <div className="lg:col-span-8 flex flex-col min-h-0 bg-background/40">
          {!selectedId || !activeConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-2 p-6 text-center">
              <Headphones className="w-10 h-10 opacity-30" />
              <p className="text-sm font-medium">Select a conversation to view and reply</p>
              <p className="text-xs max-w-sm">
                Replies are saved immediately and sent to the tenant user via Web Push notification.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-4 py-3 border-b border-border bg-card flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    {activeConversation.source === "HOME" && (
                      <Badge className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 text-[10px]">
                        Home Lead
                      </Badge>
                    )}
                    <h2 className="font-bold text-sm truncate">
                      {activeConversation.subject || "Support Request"}
                    </h2>
                    <Badge variant="outline" className="text-[10px]">
                      {TOPIC_LABELS[activeConversation.topic] || activeConversation.topic}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    {activeConversation.source === "HOME" ? (
                      <>
                        <span className="flex items-center gap-1">
                          <Globe className="w-3 h-3" />
                          {activeConversation.guestInstitution || "Public Home Portal"}
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {activeConversation.guestName || "Visitor"}
                        </span>
                        {activeConversation.guestPhone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {activeConversation.guestPhone}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          {activeConversation.tenant?.nameBn ||
                            activeConversation.tenant?.name ||
                            "Tenant"}{" "}
                          ({activeConversation.tenant?.slug})
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {activeConversation.user?.name || "User"} (
                          {activeConversation.user?.email})
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeConversation.status !== "RESOLVED" &&
                  activeConversation.status !== "CLOSED" ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updateStatusMutation.isPending}
                        onClick={() =>
                          updateStatusMutation.mutate({
                            conversationId: activeConversation.id,
                            status: "RESOLVED",
                          })
                        }
                        className="h-8 text-xs gap-1.5 rounded-xl cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Resolve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updateStatusMutation.isPending}
                        onClick={() =>
                          updateStatusMutation.mutate({
                            conversationId: activeConversation.id,
                            status: "CLOSED",
                          })
                        }
                        className="h-8 text-xs gap-1.5 rounded-xl cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5 text-muted-foreground" />
                        Close
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updateStatusMutation.isPending}
                      onClick={() =>
                        updateStatusMutation.mutate({
                          conversationId: activeConversation.id,
                          status: "OPEN",
                        })
                      }
                      className="h-8 text-xs gap-1.5 rounded-xl cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reopen
                    </Button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                {threadQuery.isLoading ? (
                  <div className="flex items-center justify-center py-12 text-xs text-muted-foreground gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading messages...
                  </div>
                ) : (
                  messages.map((msg) => {
                    if (msg.senderType === "SYSTEM") {
                      return (
                        <div key={msg.id} className="flex justify-center">
                          <span className="px-3 py-1 rounded-full bg-muted text-[11px] text-muted-foreground border border-border">
                            {msg.body}
                          </span>
                        </div>
                      )
                    }

                    const isAdmin = msg.senderType === "ADMIN" || msg.senderType === "AI"
                    return (
                      <div
                        key={msg.id}
                        className={cn("flex gap-2.5 text-xs", isAdmin ? "flex-row-reverse" : "flex-row")}
                      >
                        <div
                          className={cn(
                            "w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 text-white",
                            msg.senderType === "AI"
                              ? "bg-indigo-600"
                              : isAdmin
                              ? "bg-emerald-600"
                              : "bg-slate-600"
                          )}
                        >
                          {msg.senderType === "AI" ? (
                            <Bot className="w-3.5 h-3.5" />
                          ) : isAdmin ? (
                            <Headphones className="w-3.5 h-3.5" />
                          ) : (
                            <User className="w-3.5 h-3.5" />
                          )}
                        </div>

                        <div
                          className={cn(
                            "flex flex-col gap-1 max-w-[78%]",
                            isAdmin ? "items-end" : "items-start"
                          )}
                        >
                          <div
                            className={cn(
                              "px-3.5 py-2.5 rounded-2xl whitespace-pre-wrap break-words leading-relaxed shadow-2xs",
                              isAdmin
                                ? "bg-primary text-primary-foreground rounded-tr-sm"
                                : "bg-card border border-border text-foreground rounded-tl-sm"
                            )}
                          >
                            {msg.body}
                          </div>
                          <span className="text-[10px] text-muted-foreground px-1">
                            {msg.senderName ||
                              (isAdmin
                                ? "Support"
                                : activeConversation.source === "HOME"
                                ? "Visitor"
                                : "Tenant User")}{" "}
                            • {formatTime(msg.createdAt)}
                          </span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Reply Composer */}
              <div className="p-3 border-t border-border bg-card shrink-0">
                <form onSubmit={handleSendReply} className="flex items-center gap-2">
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      activeConversation.source === "HOME"
                        ? "Type your reply to the home visitor..."
                        : "Type your reply to the tenant (triggers Web Push notification)..."
                    }
                    disabled={sendReplyMutation.isPending}
                    className="flex-1 h-10 rounded-xl text-xs"
                  />
                  <Button
                    type="submit"
                    disabled={!replyText.trim() || sendReplyMutation.isPending}
                    className="h-10 px-4 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
                  >
                    {sendReplyMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Send Reply
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
