"use client"

import * as React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Bell,
  CheckCheck,
  Inbox,
  Clock,
  Sparkles,
  Shield,
  GraduationCap,
  Coins,
  FileCheck,
  BellRing,
  ExternalLink,
  Loader2,
  Headphones,
} from "lucide-react"
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@workspace/ui/components/popover"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { cn } from "@workspace/ui/lib/utils"
import { toBengaliDigits } from "@workspace/utils"
import { useNotifications } from "../hooks/use-notifications"

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return "এইমাত্র"
  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) return `${toBengaliDigits(diffInMinutes)} মিনিট আগে`
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${toBengaliDigits(diffInHours)} ঘণ্টা আগে`
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) return `${toBengaliDigits(diffInDays)} দিন আগে`
  return date.toLocaleDateString("bn-BD", { month: "short", day: "numeric" })
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "ONBOARDING":
      return <Inbox className="size-4 text-indigo-600 dark:text-primary" />
    case "ACADEMIC":
      return <GraduationCap className="size-4 text-blue-600 dark:text-blue-400" />
    case "ATTENDANCE":
      return <Clock className="size-4 text-amber-600 dark:text-amber-400" />
    case "FEE_PAYMENT":
      return <Coins className="size-4 text-emerald-600 dark:text-emerald-400" />
    case "EXAM_RESULT":
      return <FileCheck className="size-4 text-purple-600 dark:text-purple-400" />
    case "SECURITY":
      return <Shield className="size-4 text-rose-600 dark:text-rose-400" />
    case "SUPPORT":
      return <Headphones className="size-4 text-emerald-600 dark:text-emerald-400" />
    default:
      return <Sparkles className="size-4 text-slate-600 dark:text-slate-400" />
  }
}

export function NotificationBell() {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [mobileCollisionPadding, setMobileCollisionPadding] = useState<number | undefined>(undefined)

  React.useEffect(() => {
    const update = () => {
      if (window.innerWidth < 768) {
        const dropdownWidth = Math.min(Math.round(window.innerWidth * 0.84), 320)
        setMobileCollisionPadding(Math.max(12, Math.floor((window.innerWidth - dropdownWidth) / 2)))
      } else {
        setMobileCollisionPadding(undefined)
      }
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])
  const {
    isAuthenticated,
    unreadCount,
    isUnreadLoading,
    notifications,
    isListLoading,
    markAsRead,
    markAllAsRead,
    isMarkingAllAsRead,
    isPushSupported,
    pushPermission,
    isRegisteringPush,
    requestPushPermission,
  } = useNotifications()

  const handleNotificationClick = (item: any) => {
    if (!item.isRead) {
      markAsRead(item.id)
    }
    setIsOpen(false)
    if (item.actionUrl) {
      router.push(item.actionUrl)
    }
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary-container hover:bg-muted/60 transition-colors cursor-pointer active:opacity-80"
          title="বিজ্ঞপ্তি কেন্দ্র (Notifications)"
        >
          <Bell className="size-5" />

          {/* Unread Badge & Pulse Dot */}
          {unreadCount > 0 && (
            <>
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[11px] font-bold font-solaiman flex items-center justify-center shadow-xs">
                {toBengaliDigits(unreadCount > 99 ? 99 : unreadCount)}
              </span>
              <span className="absolute -top-0.5 -right-0.5 w-[18px] h-[18px] rounded-full bg-rose-500 animate-ping opacity-75 pointer-events-none" />
            </>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align={mobileCollisionPadding !== undefined ? "center" : "end"}
        collisionPadding={mobileCollisionPadding ?? 8}
        sideOffset={8}
        className="w-[84vw] max-w-[320px] md:max-w-none md:w-[380px] p-0 rounded-2xl border border-slate-200 dark:border-white/[0.08] shadow-2xl bg-card text-foreground overflow-hidden font-solaiman"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-sm text-foreground font-solaiman">বিজ্ঞপ্তিসমূহ</h4>
            {unreadCount > 0 && (
              <Badge
                variant="secondary"
                className="bg-indigo-50 dark:bg-primary/10 text-indigo-700 dark:text-primary border-indigo-100 dark:border-primary/20 text-xs font-bold font-solaiman px-2 py-0.2"
              >
                {toBengaliDigits(unreadCount)}টি অপঠিত
              </Badge>
            )}
          </div>

          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllAsRead()}
              disabled={isMarkingAllAsRead}
              className="text-xs h-7 px-2 text-muted-foreground hover:text-foreground gap-1 cursor-pointer font-solaiman font-bold"
            >
              <CheckCheck className="size-3.5" />
              <span>সব পঠিত চিহ্নিত করুন</span>
            </Button>
          )}
        </div>

        {/* Push Notification Opt-in Banner (if not granted and authenticated) */}
        {isAuthenticated && isPushSupported && pushPermission !== "granted" && (
          <div className="p-3 bg-indigo-50/60 dark:bg-primary/5 border-b border-indigo-100/60 dark:border-primary/10 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-indigo-100 dark:bg-primary/20 text-indigo-700 dark:text-primary flex items-center justify-center shrink-0">
                <BellRing className="size-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-foreground font-solaiman leading-tight truncate">
                  পুশ নোটিফিকেশন চালু করুন
                </p>
                <p className="text-xs text-muted-foreground font-solaiman leading-tight truncate">
                  ট্যাব বন্ধ থাকলেও তাৎক্ষণিক নোটিশ পেতে সক্রিয় করুন
                </p>
              </div>
            </div>

            <Button
              size="sm"
              onClick={requestPushPermission}
              disabled={isRegisteringPush}
              className="h-7 px-2.5 rounded-lg text-xs font-bold font-solaiman bg-indigo-600 hover:bg-indigo-700 text-white shrink-0 cursor-pointer shadow-xs"
            >
              {isRegisteringPush ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <span>অনুমতি দিন</span>
              )}
            </Button>
          </div>
        )}

        {/* Notification List */}
        <ScrollArea className="max-h-[360px] divide-y divide-slate-100 dark:divide-white/[0.04]">
          {isListLoading ? (
            <div className="p-8 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <Loader2 className="size-5 animate-spin text-indigo-600" />
              <span className="text-xs font-solaiman">বিজ্ঞপ্তি লোড হচ্ছে...</span>
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-12 px-4 text-center select-none space-y-2">
              <div className="size-10 rounded-2xl bg-slate-100 dark:bg-white/[0.05] text-muted-foreground mx-auto flex items-center justify-center">
                <Bell className="size-5" />
              </div>
              <p className="text-[13px] font-bold text-foreground font-solaiman">
                কোনো নতুন বিজ্ঞপ্তি নেই
              </p>
              <p className="text-xs text-muted-foreground font-solaiman leading-relaxed">
                প্রতিষ্ঠান বা অ্যাকাডেমিক কার্যক্রমের সর্বশেষ আপডেট এখানে দেখতে পাবেন।
              </p>
            </div>
          ) : (
            notifications.map((item: any) => {
              const title = item.titleBn || item.title
              const message = item.messageBn || item.message

              return (
                <div
                  key={item.id}
                  onClick={() => handleNotificationClick(item)}
                  className={cn(
                    "p-3.5 transition-colors cursor-pointer flex items-start gap-3 select-none hover:bg-slate-50/80 dark:hover:bg-white/[0.03]",
                    !item.isRead && "bg-indigo-50/20 dark:bg-primary/[0.03]"
                  )}
                >
                  <div className="size-8 rounded-xl bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center shrink-0 mt-0.5">
                    {getCategoryIcon(item.category)}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={cn(
                          "text-[13px] font-solaiman truncate",
                          item.isRead ? "font-semibold text-foreground/85" : "font-bold text-foreground"
                        )}
                      >
                        {title}
                      </p>
                      <span className="text-[11px] text-muted-foreground shrink-0 font-solaiman">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground font-solaiman line-clamp-2 leading-relaxed">
                      {message}
                    </p>

                    {item.actionUrl && (
                      <div className="flex items-center gap-1 text-[11px] font-bold font-solaiman text-indigo-600 dark:text-primary pt-0.5">
                        <span>বিস্তারিত দেখুন</span>
                        <ExternalLink className="size-2.5" />
                      </div>
                    )}
                  </div>

                  {/* Unread indicator dot */}
                  {!item.isRead && (
                    <span className="size-2 rounded-full bg-indigo-600 dark:bg-primary shrink-0 mt-1.5" />
                  )}
                </div>
              )
            })
          )}
        </ScrollArea>

        {/* Footer: View all notifications */}
        <div className="p-2 border-t border-slate-100 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.02] text-center">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              router.push("/notifications")
            }}
            className="text-xs font-bold text-indigo-600 dark:text-primary hover:underline font-solaiman cursor-pointer inline-flex items-center gap-1.5 py-0.5"
          >
            <span>সকল বিজ্ঞপ্তি কেন্দ্র দেখুন</span>
            <ExternalLink className="size-3" />
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
