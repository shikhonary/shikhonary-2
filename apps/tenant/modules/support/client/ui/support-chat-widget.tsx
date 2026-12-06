"use client"

import React, { useState, useRef, useEffect } from "react"
import {
  Headphones,
  MessageSquarePlus,
  Minimize2,
  Send,
  ArrowLeft,
  BellRing,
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
    className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  WAITING_ADMIN: {
    label: "অপেক্ষমাণ",
    className: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  WAITING_USER: {
    label: "উত্তর এসেছে",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  RESOLVED: {
    label: "সমাধান হয়েছে",
    className: "bg-muted text-muted-foreground border-border",
  },
  CLOSED: {
    label: "বন্ধ",
    className: "bg-muted text-muted-foreground border-border",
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
    setActiveConversationId,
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
      {/* ── FLOATING SUPPORT CHAT CARD ───────────────────────────────────── */}
      <aside
        className={cn(
          "fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 w-[84vw] max-w-[330px] md:max-w-none md:w-[410px] h-[580px] max-h-[82vh]",
          "backdrop-blur-xl bg-card/98 border border-border/80",
          "shadow-2xl rounded-3xl flex flex-col overflow-hidden font-sans origin-bottom-right",
          "transition-all duration-300 ease-out",
          isOpen
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-90 translate-y-4 pointer-events-none select-none"
        )}
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-600/12 via-primary/8 to-transparent border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {viewMode === "chat" && conversations.length > 0 && (
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="w-8 h-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="সকল কথোপকথন"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            <div className="relative w-9 h-9 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-600/20 shrink-0">
              <Headphones className="w-4 h-4" />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-background" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-bold text-sm text-foreground leading-tight truncate">
                  শিখনারী সহায়তা ডেস্ক
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                  লাইভ
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium truncate">
                {activeConversation?.subject || "সাপোর্ট টিম সরাসরি সহায়তার জন্য প্রস্তুত"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {conversations.length > 0 && viewMode === "chat" && (
              <button
                type="button"
                onClick={() => openNewChat("GENERAL")}
                className="w-8 h-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
                title="নতুন কথোপকথন"
              >
                <MessageSquarePlus className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
              title="মিনিমাইজ"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Web Push Opt-in Strip */}
        {showPushPrompt && (
          <div className="px-3.5 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <BellRing className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <p className="text-[11px] text-foreground/90 truncate">
                সাপোর্ট উত্তর এলে তাৎক্ষণিক পুশ নোটিফিকেশন পান
              </p>
            </div>
            <button
              type="button"
              onClick={() => void requestPushPermission()}
              disabled={isRegisteringPush}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isRegisteringPush ? "চালু হচ্ছে..." : "চালু করুন"}
            </button>
          </div>
        )}

        {/* ── BODY: THREAD LIST VIEW ─────────────────────────────────────── */}
        {viewMode === "list" ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="p-3 border-b border-border/60 flex items-center justify-between bg-muted/20">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <ListFilter className="w-3.5 h-3.5" />
                আপনার সাপোর্ট কথোপকথন ({toBengaliDigits(conversations.length)})
              </span>
              <button
                type="button"
                onClick={() => openNewChat("GENERAL")}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                নতুন চ্যাট
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {conversations.map((conv) => {
                const badge = STATUS_BADGE[conv.status] ?? STATUS_BADGE["OPEN"]!
                const isSelected = conv.id === activeConversationId
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => openThread(conv.id)}
                    className={cn(
                      "w-full text-left p-3 rounded-2xl border transition-all cursor-pointer",
                      isSelected
                        ? "bg-emerald-500/5 border-emerald-500/40"
                        : "bg-background hover:bg-muted/50 border-border/70"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-foreground truncate">
                        {conv.subject || "সহায়তা অনুরোধ"}
                      </span>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0",
                          badge.className
                        )}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-muted-foreground truncate">
                        {conv.lastMessagePreview || "কথোপকথন শুরু হয়েছে"}
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {conv.unreadByTenant > 0 && (
                          <span className="min-w-4 h-4 px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                            {toBengaliDigits(conv.unreadByTenant)}
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground">
                          {formatRelative(conv.lastMessageAt)}
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          /* ── BODY: ACTIVE CHAT / WELCOME STREAM ──────────────────────── */
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {/* Empty / New Chat Greeting (Chatbot-ready UX) */}
              {!activeConversationId && (
                <div className="space-y-4 my-1">
                  <div className="rounded-2xl border bg-gradient-to-br from-emerald-500/8 via-primary/4 to-transparent p-4 text-center space-y-2">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white mx-auto flex items-center justify-center shadow-md shadow-emerald-600/20">
                      <Headphones className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-xs text-foreground">
                      শিখনারী প্রাতিষ্ঠানিক সহায়তা কেন্দ্র
                    </h3>
                    <p className="text-[11px] text-muted-foreground leading-relaxed max-w-xs mx-auto">
                      আপনার প্রতিষ্ঠানের যেকোনো প্রশ্ন, বিলিং সহায়তা বা কারিগরি সমস্যার কথা জানান। আমাদের টিম রিয়েল-টাইমে উত্তর দেবে।
                    </p>
                  </div>

                  {/* Greeting Bubble */}
                  <div className="flex gap-2.5 text-xs flex-row">
                    <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-xs bg-gradient-to-tr from-emerald-600 to-teal-500 text-white">
                      <Headphones className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex flex-col gap-1 max-w-[85%] items-start">
                      <div className="p-3 rounded-2xl rounded-tl-sm text-xs leading-relaxed shadow-xs bg-background border text-foreground">
                        আসসালামু আলাইকুম! কীভাবে সাহায্য করতে পারি? নিচ থেকে বিষয় নির্বাচন করুন অথবা সরাসরি আপনার বার্তা লিখুন।
                      </div>
                      <span className="text-[10px] text-muted-foreground px-1">
                        সাপোর্ট ডেস্ক • সরাসরি সহায়তা
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Loading State */}
              {activeConversationId && isLoadingMessages && (
                <div className="flex items-center justify-center py-8 text-muted-foreground gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>বার্তা লোড হচ্ছে...</span>
                </div>
              )}

              {/* Message List */}
              {messages.map((msg) => {
                if (msg.senderType === "SYSTEM") {
                  return (
                    <div key={msg.id} className="flex justify-center my-1">
                      <span className="px-3 py-1 rounded-full bg-muted text-[10px] text-muted-foreground border border-border/60">
                        {msg.body}
                      </span>
                    </div>
                  )
                }

                const isUser =
                  msg.senderType === "TENANT_USER" || msg.senderType === "GUEST"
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
                      <div
                        className={cn(
                          "w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-xs text-white",
                          isAi
                            ? "bg-gradient-to-tr from-indigo-600 to-violet-500"
                            : "bg-gradient-to-tr from-emerald-600 to-teal-500"
                        )}
                      >
                        {isAi ? <Bot className="w-3.5 h-3.5" /> : <Headphones className="w-3.5 h-3.5" />}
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
                          "px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words shadow-2xs",
                          isUser
                            ? "bg-emerald-600 text-white rounded-tr-sm"
                            : "bg-background border border-border text-foreground rounded-tl-sm"
                        )}
                      >
                        {msg.body}
                      </div>

                      <div className="flex items-center gap-1 px-1 text-[10px] text-muted-foreground">
                        {!isUser && (
                          <span className="font-medium">
                            {isAi ? "AI সহকারী" : msg.senderName || "সাপোর্ট টিম"} •
                          </span>
                        )}
                        <span>{formatTime(msg.createdAt)}</span>
                        {isUser &&
                          (msg.isRead ? (
                            <CheckCheck className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Clock className="w-2.5 h-2.5 opacity-70" />
                          ))}
                      </div>
                    </div>
                  </div>
                )
              })}

              {/* Waiting Banner when user sent message and awaiting human agent */}
              {activeConversation?.status === "WAITING_ADMIN" && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/50 border border-border/60 text-[11px] text-muted-foreground">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>আপনার বার্তা সাপোর্ট টিমের কাছে পৌঁছেছে। উত্তর এলে এখানে ও পুশ নোটিফিকেশনে জানতে পারবেন।</span>
                </div>
              )}
            </div>

            {/* Topic Selector Chips (shown before creating thread) */}
            {!activeConversationId && (
              <div className="px-3.5 py-2 bg-muted/30 border-t border-border flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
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
                        "flex-shrink-0 px-2.5 py-1 rounded-xl border text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer",
                        active
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                          : "bg-background hover:bg-muted text-foreground/80 border-border"
                      )}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
            )}

            {/* Message Composer */}
            <div className="p-3 bg-card border-t border-border shrink-0">
              <form
                onSubmit={handleSubmit}
                className="relative flex items-center gap-1.5 bg-muted/60 rounded-2xl px-2.5 py-1.5 border border-border focus-within:border-emerald-600 focus-within:bg-background transition-all shadow-inner"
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
                  className="w-7 h-7 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white flex items-center justify-center transition-all shadow-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                  title="পাঠান"
                >
                  {isSending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </button>
              </form>

              <div className="flex items-center justify-between px-1.5 pt-1.5 text-[10px] text-muted-foreground">
                <span>রিয়েল-টাইম + ওয়েব পুশ সক্রিয়</span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  সাপোর্ট সংযুক্ত
                </span>
              </div>
            </div>
          </>
        )}
      </aside>

      {/* ── FLOATING LAUNCHER BUTTON ─────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-20 md:bottom-6 right-5 md:right-6 z-50 w-14 h-14 rounded-full text-white shadow-xl shadow-emerald-600/25",
          "bg-gradient-to-tr from-emerald-600 to-teal-500",
          "flex items-center justify-center hover:scale-105 active:scale-95 cursor-pointer",
          "ring-4 ring-emerald-500/15 origin-bottom-right transition-all duration-300 ease-out",
          !isOpen
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-75 translate-y-2 pointer-events-none select-none"
        )}
        title="শিখনারী সহায়তা ডেস্ক"
        aria-label="শিখনারী সহায়তা ডেস্ক"
      >
        <Headphones className="w-6 h-6" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-background">
            {toBengaliDigits(unreadCount)}
          </span>
        ) : (
          <span className="absolute top-0.5 right-0.5 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-300 border border-white" />
          </span>
        )}
      </button>
    </>
  )
}
