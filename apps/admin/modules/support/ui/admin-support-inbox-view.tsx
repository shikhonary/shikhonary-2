"use client"

import React, { useState, useEffect, useRef } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"
import { toBengaliDigits } from "@workspace/utils"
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
  ArrowLeft,
  Sparkles,
  Mail,
} from "lucide-react"

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  OPEN: {
    label: "খোলা",
    className:
      "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/40",
  },
  WAITING_ADMIN: {
    label: "উত্তর প্রয়োজন",
    className:
      "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/40",
  },
  WAITING_USER: {
    label: "উত্তর দেওয়া হয়েছে",
    className:
      "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/40",
  },
  RESOLVED: {
    label: "সমাধানকৃত",
    className: "bg-muted text-muted-foreground border-border/80",
  },
  CLOSED: {
    label: "বন্ধ",
    className: "bg-muted text-muted-foreground border-border/80",
  },
}

const TOPIC_LABELS: Record<string, string> = {
  BILLING: "বিলিং ও ক্রেডিট",
  PRICING: "প্ল্যান ও মূল্য",
  DEMO: "ফ্রি ডেমো",
  ONBOARDING: "অনবোর্ডিং",
  QUESTION_PAPER: "প্রশ্নপত্র",
  OMR: "OMR যাচাইকারী",
  ONLINE_EXAM: "অনলাইন পরীক্ষা",
  TECHNICAL: "টেকনিক্যাল",
  CONTACT: "যোগাযোগ ফর্ম",
  GENERAL: "সাধারণ",
}

const QUICK_REPLIES = [
  "আসসালামু আলাইকুম! আপনার বার্তাটি পেয়েছি, আমরা বিষয়টি যাচাই করছি।",
  "অনুগ্রহ করে সমস্যাটির বিস্তারিত বা একটি স্ক্রিনশট শেয়ার করবেন কি?",
  "আপনার সমস্যাটি সমাধান করা হয়েছে। অনুগ্রহ করে পুনরায় যাচাই করে দেখুন।",
]

function formatTime(dateInput: Date | string): string {
  return new Date(dateInput).toLocaleTimeString("bn-BD", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatDateDivider(dateInput: Date | string): string {
  const date = new Date(dateInput)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  if (date.toDateString() === today.toDateString()) return "আজ"
  if (date.toDateString() === yesterday.toDateString()) return "গতকাল"
  return date.toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

function formatRelative(dateInput: Date | string): string {
  const date = new Date(dateInput)
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60) return "এইমাত্র"
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${toBengaliDigits(String(diffMin))} মি আগে`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${toBengaliDigits(String(diffHr))} ঘ আগে`
  return date.toLocaleDateString("bn-BD", { month: "short", day: "numeric" })
}

export function AdminSupportInboxView() {
  const queryClient = useQueryClient()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobileShowThread, setMobileShowThread] = useState(false)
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

  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const thread = params.get("thread")
    if (thread) {
      setSelectedId(thread)
      setMobileShowThread(true)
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

  useEffect(() => {
    if (activeConversation && activeConversation.unreadByAdmin > 0) {
      queryClient.invalidateQueries(trpc.support.pathFilter())
    }
  }, [activeConversation?.id, activeConversation?.unreadByAdmin, queryClient])

  const sendReplyMutation = useMutation(
    trpc.support.adminSendMessage.mutationOptions({
      onSuccess: () => {
        setReplyText("")
        queryClient.invalidateQueries(trpc.support.pathFilter())
      },
      onError: (err) => {
        toast.error(err.message || "বার্তা পাঠানো যায়নি")
      },
    })
  )

  const updateStatusMutation = useMutation(
    trpc.support.adminUpdateStatus.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.support.pathFilter())
        toast.success("কথোপকথনের অবস্থা আপডেট হয়েছে")
      },
      onError: (err) => {
        toast.error(err.message || "অবস্থা আপডেট করা যায়নি")
      },
    })
  )

  const submitReply = async () => {
    if (!selectedId || !replyText.trim() || sendReplyMutation.isPending) return
    await sendReplyMutation.mutateAsync({
      conversationId: selectedId,
      body: replyText.trim(),
    })
  }

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    await submitReply()
  }

  const handleSelectConversation = (id: string) => {
    setSelectedId(id)
    setMobileShowThread(true)
  }

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto flex flex-col gap-5 font-solaiman animate-in fade-in duration-200">
      <PageHeader
        title="সাপোর্ট ইনবক্স ও হেল্পডেস্ক"
        description="প্রতিষ্ঠান এবং ওয়েবসাইট ভিজিটরদের সাথে রিয়েল-টাইমে যোগাযোগ করুন। আপনার উত্তর তাৎক্ষণিকভাবে Web Push নোটিফিকেশনে পৌঁছে যায়।"
        icon={Headphones}
        iconBg="bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20"
        iconColor="text-indigo-600 dark:text-primary"
        badge={{
          label:
            totalUnread > 0
              ? `${toBengaliDigits(String(totalUnread))}টি অপঠিত বার্তা`
              : "সব বার্তা পঠিত",
          variant: totalUnread > 0 ? "rose" : "emerald",
        }}
      />

      {/* Split Pane Chat Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-14.5rem)] min-h-[560px] rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card overflow-hidden shadow-xs">
        {/* Left: Conversation List */}
        <div
          className={cn(
            "lg:col-span-4 border-b lg:border-b-0 lg:border-r border-border/80 flex flex-col min-h-0 bg-card",
            mobileShowThread ? "hidden lg:flex" : "flex"
          )}
        >
          {/* Search & Filters */}
          <div className="p-3.5 border-b border-border/80 space-y-3 bg-muted/20">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="নাম, প্রতিষ্ঠান বা বার্তা খুঁজুন..."
                className="pl-10 h-10 text-sm rounded-xl bg-background border-border/80"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { key: "ALL", label: "সব উৎস" },
                { key: "TENANT", label: "প্রতিষ্ঠান" },
                { key: "HOME", label: "হোম ভিজিটর" },
              ].map((src) => (
                <button
                  key={src.key}
                  type="button"
                  onClick={() => setSourceFilter(src.key as "ALL" | "TENANT" | "HOME")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                    sourceFilter === src.key
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "bg-background hover:bg-muted text-muted-foreground border border-border/80"
                  )}
                >
                  {src.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { key: "ALL", label: "সকল" },
                { key: "WAITING_ADMIN", label: "উত্তর প্রয়োজন" },
                { key: "WAITING_USER", label: "উত্তর দেওয়া হয়েছে" },
                { key: "RESOLVED", label: "সমাধানকৃত" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer",
                    statusFilter === tab.key
                      ? "bg-indigo-50 dark:bg-primary/15 text-indigo-700 dark:text-primary border border-indigo-200 dark:border-primary/30 font-semibold"
                      : "bg-background hover:bg-muted text-muted-foreground border border-border/70"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation Items */}
          <div className="flex-1 overflow-y-auto divide-y divide-border/60">
            {listQuery.isLoading ? (
              <div className="flex items-center justify-center py-14 text-sm text-muted-foreground gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                <span>কথোপকথন লোড হচ্ছে...</span>
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 px-6 text-center text-muted-foreground gap-2.5">
                <div className="size-11 rounded-2xl bg-muted flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 opacity-60" />
                </div>
                <p className="text-sm font-semibold text-foreground">কোনো কথোপকথন পাওয়া যায়নি</p>
                <p className="text-xs">অন্য ফিল্টার বা অনুসন্ধান শব্দ দিয়ে চেষ্টা করুন।</p>
              </div>
            ) : (
              conversations.map((conv) => {
                const badge = STATUS_BADGE[conv.status] ?? STATUS_BADGE["OPEN"]!
                const isSelected = conv.id === selectedId
                const isHomeLead = conv.source === "HOME"
                const displayTitle = isHomeLead
                  ? conv.guestName || "অতিথি ব্যবহারকারী"
                  : conv.tenant?.nameBn || conv.tenant?.name || "প্রতিষ্ঠান"
                const subline = isHomeLead
                  ? `${conv.guestPhone || conv.guestEmail || "ভিজিটর"} • ${TOPIC_LABELS[conv.topic] || conv.topic}`
                  : `${conv.user?.name || conv.user?.email || "ব্যবহারকারী"} • ${TOPIC_LABELS[conv.topic] || conv.topic}`

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleSelectConversation(conv.id)}
                    className={cn(
                      "w-full text-left p-3.5 transition-all cursor-pointer hover:bg-muted/40 flex items-start gap-3",
                      isSelected &&
                        "bg-indigo-50/70 dark:bg-primary/10 border-l-4 border-l-indigo-600 dark:border-l-primary"
                    )}
                  >
                    <div
                      className={cn(
                        "size-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border",
                        isHomeLead
                          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/60"
                          : "bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border-indigo-200/60"
                      )}
                    >
                      {isHomeLead ? (
                        <Globe className="size-4.5" />
                      ) : (
                        <Building2 className="size-4.5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-foreground truncate">
                          {displayTitle}
                        </span>
                        <span className="text-[11px] text-muted-foreground shrink-0">
                          {formatRelative(conv.lastMessageAt)}
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground truncate">{subline}</p>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <p className="text-xs text-foreground/80 truncate">
                          {conv.lastMessagePreview || conv.subject}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-semibold border",
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                          {conv.unreadByAdmin > 0 && (
                            <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                              {toBengaliDigits(String(conv.unreadByAdmin))}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Right: Active Thread */}
        <div
          className={cn(
            "lg:col-span-8 flex flex-col min-h-0 bg-muted/15",
            mobileShowThread ? "flex" : "hidden lg:flex"
          )}
        >
          {!selectedId || !activeConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-3 p-8 text-center">
              <div className="size-14 rounded-2xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border border-indigo-100/80 flex items-center justify-center">
                <Headphones className="w-7 h-7" />
              </div>
              <div className="space-y-1 max-w-sm">
                <p className="text-base font-bold text-foreground">
                  কথোপকথন নির্বাচন করুন
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  বাম পাশের তালিকা থেকে যেকোনো একটি বার্তা নির্বাচন করে বিস্তারিত পড়ুন এবং উত্তর দিন।
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-border/80 bg-card flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setMobileShowThread(false)}
                    className="lg:hidden h-9 w-9 rounded-xl shrink-0"
                    title="তালিকায় ফিরুন"
                  >
                    <ArrowLeft className="size-4" />
                  </Button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {activeConversation.source === "HOME" && (
                        <Badge className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 text-[11px] font-semibold">
                          হোম ভিজিটর
                        </Badge>
                      )}
                      <h2 className="font-bold text-base text-foreground truncate">
                        {activeConversation.subject || "সাপোর্ট অনুরোধ"}
                      </h2>
                      <Badge variant="outline" className="text-xs font-medium">
                        {TOPIC_LABELS[activeConversation.topic] || activeConversation.topic}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {activeConversation.source === "HOME" ? (
                        <>
                          <span className="inline-flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-emerald-600" />
                            {activeConversation.guestInstitution || "পাবলিক পোর্টাল"}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5" />
                            {activeConversation.guestName || "ভিজিটর"}
                          </span>
                          {activeConversation.guestPhone && (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5" />
                              {activeConversation.guestPhone}
                            </span>
                          )}
                          {activeConversation.guestEmail && (
                            <span className="inline-flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5" />
                              {activeConversation.guestEmail}
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1.5 font-medium text-foreground/85">
                            <Building2 className="w-3.5 h-3.5 text-indigo-600 dark:text-primary" />
                            {activeConversation.tenant?.nameBn ||
                              activeConversation.tenant?.name ||
                              "প্রতিষ্ঠান"}{" "}
                            ({activeConversation.tenant?.slug})
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5" />
                            {activeConversation.user?.name || "ব্যবহারকারী"} (
                            {activeConversation.user?.email})
                          </span>
                        </>
                      )}
                    </div>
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
                        className="h-9 text-xs font-semibold gap-1.5 rounded-xl border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        সমাধান করুন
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
                        className="h-9 text-xs font-semibold gap-1.5 rounded-xl cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5 text-muted-foreground" />
                        বন্ধ করুন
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
                      className="h-9 text-xs font-semibold gap-1.5 rounded-xl cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      পুনরায় খুলুন
                    </Button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {threadQuery.isLoading ? (
                  <div className="flex items-center justify-center py-14 text-sm text-muted-foreground gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                    <span>বার্তা লোড হচ্ছে...</span>
                  </div>
                ) : (
                  messages.map((msg, index) => {
                    const prevMsg = index > 0 ? messages[index - 1] : null
                    const showDateDivider =
                      !prevMsg ||
                      new Date(prevMsg.createdAt).toDateString() !==
                        new Date(msg.createdAt).toDateString()

                    return (
                      <React.Fragment key={msg.id}>
                        {showDateDivider && (
                          <div className="flex items-center justify-center my-2">
                            <span className="px-3 py-1 rounded-full bg-card border border-border/80 text-[11px] font-medium text-muted-foreground shadow-2xs">
                              {formatDateDivider(msg.createdAt)}
                            </span>
                          </div>
                        )}

                        {msg.senderType === "SYSTEM" ? (
                          <div className="flex justify-center">
                            <span className="px-3.5 py-1.5 rounded-full bg-muted/80 text-xs text-muted-foreground border border-border/70">
                              {msg.body}
                            </span>
                          </div>
                        ) : (
                          (() => {
                            const isAi = msg.senderType === "AI"
                            const isAdmin = msg.senderType === "ADMIN" || isAi
                            return (
                              <div
                                className={cn(
                                  "flex gap-3 items-end",
                                  isAdmin ? "flex-row-reverse" : "flex-row"
                                )}
                              >
                                <div
                                  className={cn(
                                    "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white shadow-2xs",
                                    isAi
                                      ? "bg-purple-600"
                                      : isAdmin
                                      ? "bg-indigo-600"
                                      : "bg-slate-600"
                                  )}
                                >
                                  {isAi ? (
                                    <Bot className="w-4 h-4" />
                                  ) : isAdmin ? (
                                    <Headphones className="w-4 h-4" />
                                  ) : (
                                    <User className="w-4 h-4" />
                                  )}
                                </div>

                                <div
                                  className={cn(
                                    "flex flex-col gap-1 max-w-[82%] sm:max-w-[74%]",
                                    isAdmin ? "items-end" : "items-start"
                                  )}
                                >
                                  <div
                                    className={cn(
                                      "px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words shadow-2xs",
                                      isAi
                                        ? "bg-purple-50 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-800/40 text-foreground rounded-br-sm"
                                        : isAdmin
                                        ? "bg-indigo-600 text-white rounded-br-sm"
                                        : "bg-card border border-border/80 text-foreground rounded-bl-sm"
                                    )}
                                  >
                                    {msg.body}
                                  </div>
                                  <span className="text-[11px] text-muted-foreground px-1">
                                    {msg.senderName ||
                                      (isAi
                                        ? "AI সহায়ক"
                                        : isAdmin
                                        ? "সাপোর্ট টিম"
                                        : activeConversation.source === "HOME"
                                        ? "ভিজিটর"
                                        : "প্রতিষ্ঠান ব্যবহারকারী")}{" "}
                                    • {formatTime(msg.createdAt)}
                                  </span>
                                </div>
                              </div>
                            )
                          })()
                        )}
                      </React.Fragment>
                    )
                  })
                )}
              </div>

              {/* Quick Replies + Composer */}
              <div className="p-3.5 sm:p-4 border-t border-border/80 bg-card space-y-2.5 shrink-0">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground shrink-0 mr-1">
                    <Sparkles className="size-3 text-indigo-600 dark:text-primary" />
                    দ্রুত উত্তর:
                  </span>
                  {QUICK_REPLIES.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setReplyText(preset)}
                      className="px-2.5 py-1 rounded-lg bg-muted/60 hover:bg-indigo-50 dark:hover:bg-primary/10 hover:text-indigo-700 dark:hover:text-primary border border-border/70 text-xs text-muted-foreground whitespace-nowrap transition-colors cursor-pointer"
                    >
                      {preset.slice(0, 34)}...
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSendReply} className="flex items-end gap-2.5">
                  <Textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault()
                        void submitReply()
                      }
                    }}
                    placeholder={
                      activeConversation.source === "HOME"
                        ? "হোম ভিজিটরের জন্য সহজ ও স্পষ্ট ভাষায় উত্তর লিখুন... (Enter পাঠাতে, Shift+Enter নতুন লাইন)"
                        : "প্রতিষ্ঠানের জন্য উত্তর লিখুন (তাৎক্ষণিক Web Push নোটিফিকেশন যাবে)..."
                    }
                    disabled={sendReplyMutation.isPending}
                    className="flex-1 min-h-[46px] max-h-[120px] resize-none rounded-xl text-sm leading-relaxed bg-background border-border/80 py-2.5 px-3.5"
                  />
                  <Button
                    type="submit"
                    disabled={!replyText.trim() || sendReplyMutation.isPending}
                    className="h-11 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold gap-2 cursor-pointer shrink-0 shadow-xs"
                  >
                    {sendReplyMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>উত্তর পাঠান</span>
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
