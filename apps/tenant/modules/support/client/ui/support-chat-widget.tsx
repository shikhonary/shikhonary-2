"use client"

import React, { useState, useRef, useEffect } from "react"
import {
  Headphones,
  MessageSquarePlus,
  Minimize2,
  Send,
  ArrowLeft,
  Bot,
  CheckCheck,
  Clock,
  Loader2,
  ListFilter,
  Sparkles,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { toBengaliDigits } from "@workspace/utils"
import { useNotifications } from "@/modules/notification/hooks/use-notifications"
import { PushPermissionBanner } from "@/modules/notification/ui/push-permission-banner"
import { useSupport } from "../support-provider"
import type { SupportTopic } from "../use-support-store"

const TOPIC_OPTIONS: { value: SupportTopic; label: string }[] = [
  { value: "BILLING", label: "বিলিং ও ক্রেডিট" },
  { value: "QUESTION_PAPER", label: "প্রশ্নপত্র ও প্রিন্ট" },
  { value: "OMR", label: "OMR ভেরিফায়ার" },
  { value: "ONLINE_EXAM", label: "অনলাইন পরীক্ষা" },
  { value: "TECHNICAL", label: "কারিগরি সমস্যা" },
  { value: "GENERAL", label: "সাধারণ জিজ্ঞাসা" },
]

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  OPEN: {
    label: "সক্রিয়",
    className: "bg-primary/15 text-primary border-primary/25",
  },
  WAITING_ADMIN: {
    label: "অপেক্ষমাণ",
    className:
      "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25",
  },
  WAITING_USER: {
    label: "উত্তর এসেছে",
    className: "bg-primary/15 text-primary border-primary/25",
  },
  RESOLVED: {
    label: "সমাধান হয়েছে",
    className: "bg-muted text-muted-foreground border-border/70",
  },
  CLOSED: {
    label: "বন্ধ",
    className: "bg-muted text-muted-foreground border-border/70",
  },
}

function formatTime(dateInput: Date | string): string {
  const date = new Date(dateInput)
  return date.toLocaleTimeString("bn-BD", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatRelative(dateInput: Date | string): string {
  const date = new Date(dateInput)
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60) return "এইমাত্র"
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${toBengaliDigits(diffMin)} মি. আগে`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${toBengaliDigits(diffHr)} ঘ. আগে`
  return date.toLocaleDateString("bn-BD", { month: "short", day: "numeric" })
}

export const SupportChatWidget: React.FC = () => {
  const {
    isOpen,
    setIsOpen,
    viewMode,
    setViewMode,
    activeConversationId,
    selectedTopic,
    setSelectedTopic,
    openNewChat,
    openThread,
    conversations,
    activeConversation,
    messages,
    unreadCount,
    isLoadingMessages,
    isSending,
    sendMessageText,
  } = useSupport()

  const {
    isPushSupported,
    pushPermission,
    isRegisteringPush,
    requestPushPermission,
  } = useNotifications()

  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (scrollRef.current && viewMode === "chat") {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages.length, isOpen, viewMode])

  useEffect(() => {
    if (isOpen && viewMode === "chat") {
      const timer = setTimeout(() => inputRef.current?.focus(), 160)
      return () => clearTimeout(timer)
    }
  }, [isOpen, viewMode, activeConversationId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isSending) return
    const text = input
    setInput("")
    try {
      await sendMessageText(text)
    } catch {
      setInput(text)
    }
  }

  const showPushPrompt = isPushSupported && pushPermission === "default"

  return (
    <>
      {/* ── FLOATING SUPPORT CHAT PANEL ──────────────────────────────────── */}
      <aside
        className={cn(
          "fixed bottom-[76px] inset-x-3 md:inset-x-auto md:bottom-6 md:right-6 z-50",
          "md:w-[400px] h-[min(540px,calc(100dvh-108px))] md:h-[min(560px,80dvh)]",
          "bg-card border border-border/70 shadow-2xl rounded-2xl flex flex-col overflow-hidden origin-bottom-right",
          "transition-all duration-200 ease-out",
          isOpen
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-95 translate-y-3 pointer-events-none select-none"
        )}
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-muted/20 border-b border-border/60 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {viewMode === "chat" && conversations.length > 0 && (
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="size-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="সকল কথোপকথন"
                aria-label="সকল কথোপকথন"
              >
                <ArrowLeft className="size-4" />
              </button>
            )}

            <div className="relative size-9 rounded-xl bg-primary/15 border border-primary/25 text-primary flex items-center justify-center shrink-0">
              <Headphones className="size-4.5" />
              <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-primary ring-2 ring-card" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-bold text-sm text-foreground leading-tight truncate tracking-normal">
                  শিখনারী সহায়তা ডেস্ক
                </h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary shrink-0">
                  লাইভ
                </span>
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {activeConversation?.subject || "সরাসরি সহায়তার জন্য প্রস্তুত"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {conversations.length > 0 && viewMode === "chat" && (
              <button
                type="button"
                onClick={() => openNewChat("GENERAL")}
                className="size-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
                title="নতুন কথোপকথন"
                aria-label="নতুন কথোপকথন"
              >
                <MessageSquarePlus className="size-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="size-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
              title="মিনিমাইজ"
              aria-label="মিনিমাইজ"
            >
              <Minimize2 className="size-4" />
            </button>
          </div>
        </div>

        {/* Web Push Opt-in Strip */}
        {showPushPrompt && (
          <PushPermissionBanner
            variant="strip"
            permission={pushPermission}
            isSupported={isPushSupported}
            isRegistering={isRegisteringPush}
            onRequestPermission={() => void requestPushPermission()}
            title="সাপোর্ট উত্তর এলে তাৎক্ষণিক পুশ নোটিফিকেশন পান"
            ctaLabel="চালু করুন"
          />
        )}

        {/* ── BODY: THREAD LIST VIEW (Flat Hairline List) ────────────────── */}
        {viewMode === "list" ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-4 py-2.5 border-b border-border/60 flex items-center justify-between bg-muted/10 shrink-0">
              <span className="text-xs font-semibold text-muted-foreground inline-flex items-center gap-1.5 tabular-nums">
                <ListFilter className="size-3.5" />
                <span>কথোপকথন ({toBengaliDigits(conversations.length)})</span>
              </span>
              <button
                type="button"
                onClick={() => openNewChat("GENERAL")}
                className="h-8 px-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <MessageSquarePlus className="size-3.5" />
                <span>নতুন চ্যাট</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/50">
              {conversations.map((conv) => {
                const badge =
                  STATUS_BADGE[conv.status] ?? STATUS_BADGE["OPEN"]!
                const isSelected = conv.id === activeConversationId
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => openThread(conv.id)}
                    className={cn(
                      "w-full text-left px-4 py-3 transition-colors cursor-pointer",
                      isSelected ? "bg-primary/10" : "hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-foreground truncate">
                        {conv.subject || "সহায়তা অনুরোধ"}
                      </span>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-xs font-semibold border shrink-0",
                          badge.className
                        )}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <p className="truncate">
                        {conv.lastMessagePreview || "কথোপকথন শুরু হয়েছে"}
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                        {conv.unreadByTenant > 0 && (
                          <span className="min-w-4.5 h-4.5 px-1 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                            {toBengaliDigits(conv.unreadByTenant)}
                          </span>
                        )}
                        <span>{formatRelative(conv.lastMessageAt)}</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          /* ── BODY: ACTIVE CHAT STREAM ────────────────────────────────── */
          <>
            <div
              ref={scrollRef}
              className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3"
            >
              {/* Clean Welcome Greeting (single bubble, no nested welcome card) */}
              {!activeConversationId && (
                <div className="flex gap-2.5 text-xs">
                  <div className="size-7 rounded-xl bg-primary/15 border border-primary/25 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Headphones className="size-3.5" />
                  </div>
                  <div className="flex flex-col gap-1 max-w-[85%] items-start">
                    <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm text-xs leading-relaxed bg-muted/40 border border-border/60 text-foreground">
                      আসসালামু আলাইকুম! কীভাবে সাহায্য করতে পারি? নিচ থেকে বিষয়
                      নির্বাচন করুন অথবা সরাসরি আপনার বার্তা লিখুন।
                    </div>
                    <span className="text-xs text-muted-foreground px-1">
                      সাপোর্ট ডেস্ক
                    </span>
                  </div>
                </div>
              )}

              {/* Loading State */}
              {activeConversationId && isLoadingMessages && (
                <div className="flex items-center justify-center py-8 text-muted-foreground gap-2 text-xs">
                  <Loader2 className="size-4 animate-spin text-primary" />
                  <span>বার্তা লোড হচ্ছে...</span>
                </div>
              )}

              {/* Message List */}
              {messages.map((msg) => {
                if (msg.senderType === "SYSTEM") {
                  return (
                    <div key={msg.id} className="flex justify-center my-1">
                      <span className="px-3 py-1 rounded-full bg-muted text-xs text-muted-foreground border border-border/60">
                        {msg.body}
                      </span>
                    </div>
                  )
                }

                const isUser =
                  msg.senderType === "TENANT_USER" ||
                  msg.senderType === "GUEST"
                const isAi = msg.senderType === "AI"

                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex gap-2 text-xs",
                      isUser ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    {!isUser && (
                      <div className="size-7 rounded-xl bg-primary/15 border border-primary/25 text-primary flex items-center justify-center shrink-0 mt-0.5">
                        {isAi ? (
                          <Bot className="size-3.5" />
                        ) : (
                          <Headphones className="size-3.5" />
                        )}
                      </div>
                    )}

                    <div
                      className={cn(
                        "flex flex-col gap-1 max-w-[82%]",
                        isUser ? "items-end" : "items-start"
                      )}
                    >
                      <div
                        className={cn(
                          "px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words",
                          isUser
                            ? "bg-primary text-primary-foreground rounded-tr-sm"
                            : "bg-muted/40 border border-border/60 text-foreground rounded-tl-sm"
                        )}
                      >
                        {msg.body}
                      </div>

                      <div className="flex items-center gap-1 px-1 text-xs text-muted-foreground">
                        {!isUser && (
                          <span className="font-medium">
                            {isAi
                              ? "AI সহকারী"
                              : msg.senderName || "সাপোর্ট টিম"}{" "}
                            •
                          </span>
                        )}
                        <span className="tabular-nums">
                          {formatTime(msg.createdAt)}
                        </span>
                        {isUser &&
                          (msg.isRead ? (
                            <CheckCheck className="size-3.5 text-primary" />
                          ) : (
                            <Clock className="size-3 opacity-70" />
                          ))}
                      </div>
                    </div>
                  </div>
                )
              })}

              {/* Waiting Banner */}
              {activeConversation?.status === "WAITING_ADMIN" && (
                <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground">
                  <Sparkles className="size-3.5 text-primary shrink-0 mt-0.5" />
                  <span className="leading-relaxed">
                    আপনার বার্তা সাপোর্ট টিমের কাছে পৌঁছেছে। উত্তর এলে এখানে
                    জানতে পারবেন।
                  </span>
                </div>
              )}
            </div>

            {/* Topic Selector Chips (shown before creating thread) */}
            {!activeConversationId && (
              <div className="px-3.5 py-2 bg-muted/20 border-t border-border/60 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 touch-pan-x">
                {TOPIC_OPTIONS.map((t) => {
                  const active = selectedTopic === t.value
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => {
                        setSelectedTopic(t.value)
                        inputRef.current?.focus()
                      }}
                      className={cn(
                        "shrink-0 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                        active
                          ? "bg-primary/15 text-primary border-primary/35"
                          : "bg-background hover:bg-muted text-muted-foreground border-border/70"
                      )}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
            )}

            {/* Message Composer */}
            <div className="p-3 bg-card border-t border-border/60 shrink-0">
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-1.5 bg-background rounded-xl px-2.5 py-1.5 border border-border/70 focus-within:border-primary transition-colors"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="আপনার প্রশ্ন বা সমস্যার কথা লিখুন..."
                  disabled={isSending}
                  className="flex-1 bg-transparent text-foreground text-xs placeholder:text-muted-foreground focus:outline-none px-1 py-1"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || isSending}
                  className="size-8 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                  title="পাঠান"
                  aria-label="পাঠান"
                >
                  {isSending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Send className="size-3.5" />
                  )}
                </button>
              </form>
            </div>
          </>
        )}
      </aside>

      {/* ── FLOATING LAUNCHER BUTTON ─────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-[76px] right-4 md:bottom-6 md:right-6 z-50 size-12 md:size-13 rounded-full bg-primary text-primary-foreground shadow-lg",
          "flex items-center justify-center hover:bg-primary/90 active:scale-95 cursor-pointer",
          "ring-4 ring-primary/15 origin-bottom-right transition-all duration-200 ease-out",
          !isOpen
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-75 translate-y-2 pointer-events-none select-none"
        )}
        title="শিখনারী সহায়তা ডেস্ক"
        aria-label="শিখনারী সহায়তা ডেস্ক"
      >
        <Headphones className="size-5 md:size-5.5" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-destructive text-destructive-foreground text-xs font-bold flex items-center justify-center ring-2 ring-background tabular-nums">
            {toBengaliDigits(unreadCount)}
          </span>
        ) : (
          <span className="absolute top-0.5 right-0.5 size-2.5 rounded-full bg-emerald-300 ring-2 ring-primary" />
        )}
      </button>
    </>
  )
}
