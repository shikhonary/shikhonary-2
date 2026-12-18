"use client"

import React from "react"
import { BellRing, BellOff, CheckCircle2, Loader2, Sparkles, X } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

export interface PushPermissionBannerProps {
  permission: NotificationPermission
  isSupported: boolean
  isRegistering: boolean
  onRequestPermission: () => void
  variant?: "card" | "compact" | "strip"
  showWhenGranted?: boolean
  title?: string
  description?: string
  grantedTitle?: string
  grantedDescription?: string
  ctaLabel?: string
  onDismiss?: () => void
  className?: string
}

export const PushPermissionBanner: React.FC<PushPermissionBannerProps> = ({
  permission,
  isSupported,
  isRegistering,
  onRequestPermission,
  variant = "card",
  showWhenGranted = false,
  title = "ব্রাউজার পুশ নোটিফিকেশন চালু করুন",
  description = "ট্যাব বন্ধ থাকলেও জরুরি নোটিশ, সাপোর্ট উত্তর ও আপডেটের তাৎক্ষণিক অ্যালার্ট পান।",
  grantedTitle = "ব্রাউজার পুশ নোটিফিকেশন সক্রিয় রয়েছে",
  grantedDescription = "যেকোনো গুরুত্বপূর্ণ আপডেট সরাসরি আপনার ডিভাইসে তাৎক্ষণিক পুশ বিজ্ঞপ্তি হিসেবে পাঠানো হবে।",
  ctaLabel = "চালু করুন",
  onDismiss,
  className,
}) => {
  if (!isSupported) return null
  if (permission === "granted" && !showWhenGranted) return null

  const isGranted = permission === "granted"
  const isDenied = permission === "denied"

  // ── Strip Variant (e.g., Support Chat top strip) ──
  if (variant === "strip") {
    if (isDenied) {
      return (
        <div
          className={cn(
            "px-3.5 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2 shrink-0 font-solaiman",
            className
          )}
        >
          <BellOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-[11px] text-amber-900 dark:text-amber-200 leading-snug flex-1">
            নোটিফিকেশন ব্লক করা আছে — ব্রাউজার সেটিংস থেকে Allow করুন।
          </p>
        </div>
      )
    }

    return (
      <div
        className={cn(
          "relative px-3.5 py-2.5 bg-gradient-to-r from-[#2e268c]/[0.08] via-cyan-500/[0.06] to-[#12b886]/[0.1] dark:from-[#2e268c]/25 dark:via-cyan-500/10 dark:to-[#12b886]/15 border-b border-indigo-200/70 dark:border-emerald-400/20 flex items-center justify-between gap-2 shrink-0 font-solaiman",
          className
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative size-6 rounded-lg bg-gradient-to-br from-[#2e268c] to-[#12b886] text-white flex items-center justify-center shrink-0 shadow-xs">
            <BellRing className="w-3.5 h-3.5" />
            <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-900" />
          </div>
          <p className="text-[11.5px] font-semibold text-foreground/90 truncate">
            {title}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRequestPermission}
            disabled={isRegistering}
            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#2e268c] via-[#3446c8] to-[#12b886] hover:brightness-110 text-white text-[10.5px] font-bold shrink-0 cursor-pointer disabled:opacity-50 shadow-xs transition-all flex items-center gap-1"
          >
            {isRegistering && <Loader2 className="w-3 h-3 animate-spin" />}
            <span>{isRegistering ? "চালু হচ্ছে..." : ctaLabel}</span>
          </button>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="বন্ধ করুন"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    )
  }

  // ── Compact Variant (e.g., NotificationBell Popover) ──
  if (variant === "compact") {
    if (isDenied) {
      return (
        <div
          className={cn(
            "p-3 bg-amber-50/80 dark:bg-amber-950/25 border-b border-amber-200/70 dark:border-amber-800/40 flex items-start gap-2.5 font-solaiman",
            className
          )}
        >
          <div className="size-8 rounded-xl bg-amber-500/15 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <BellOff className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-amber-900 dark:text-amber-200 leading-tight">
              ব্রাউজারে নোটিফিকেশন ব্লক করা আছে
            </p>
            <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed mt-0.5">
              অ্যাড্রেস বারের সেটিংস/লক আইকনে ক্লিক করে Notifications → Allow চালু করুন।
            </p>
          </div>
        </div>
      )
    }

    return (
      <div
        className={cn(
          "relative p-3 bg-gradient-to-r from-[#2e268c]/[0.07] via-cyan-500/[0.04] to-[#12b886]/[0.08] dark:from-[#2e268c]/25 dark:via-cyan-500/10 dark:to-[#12b886]/15 border-b border-indigo-200/60 dark:border-emerald-400/20 flex items-center justify-between gap-2.5 font-solaiman",
          className
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative size-8 rounded-xl bg-gradient-to-br from-[#2e268c] via-[#3446c8] to-[#12b886] text-white flex items-center justify-center shrink-0 shadow-xs">
            <BellRing className="size-4" />
            <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-900 animate-pulse" />
          </div>
          <div className="min-w-0">
            <p className="text-[12.5px] font-bold text-foreground leading-tight truncate">
              {title}
            </p>
            <p className="text-[11px] text-muted-foreground leading-snug line-clamp-1 mt-0.5">
              {description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestPermission}
          disabled={isRegistering}
          className="h-7.5 px-3 rounded-lg text-[11.5px] font-bold bg-gradient-to-r from-[#2e268c] via-[#3446c8] to-[#12b886] hover:brightness-110 text-white shrink-0 cursor-pointer shadow-xs transition-all disabled:opacity-50 flex items-center gap-1"
        >
          {isRegistering ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <span>{ctaLabel}</span>
          )}
        </button>
      </div>
    )
  }

  // ── Full Card Variant (Notification List Page & Onboarding Status Card) ──
  if (isGranted) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-emerald-200/80 dark:border-emerald-500/25 bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-white dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-card p-4 flex items-center gap-3.5 shadow-xs font-solaiman",
          className
        )}
      >
        <div className="size-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/20">
          <CheckCircle2 className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-bold text-sm text-foreground leading-tight">
              {grantedTitle}
            </h4>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-bold">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              সক্রিয়
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
            {grantedDescription}
          </p>
        </div>
      </div>
    )
  }

  if (isDenied) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-amber-200/90 dark:border-amber-500/25 bg-amber-50/70 dark:bg-amber-950/25 p-4 flex items-start gap-3.5 shadow-xs font-solaiman",
          className
        )}
      >
        <div className="size-10 rounded-xl bg-amber-500/15 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
          <BellOff className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="font-bold text-sm text-amber-950 dark:text-amber-200 leading-tight">
            ব্রাউজারে পুশ নোটিফিকেশন ব্লক করা আছে
          </h4>
          <p className="text-xs text-amber-900/80 dark:text-amber-300/85 leading-relaxed mt-0.5">
            তাৎক্ষণিক অ্যালার্ট পেতে ব্রাউজারের অ্যাড্রেস বারের বাম দিকের লক/সেটিংস আইকনে ক্লিক করে <strong>Notifications → Allow</strong> নির্বাচন করুন এবং পেজটি রিলোড দিন।
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-indigo-200/80 dark:border-emerald-400/20 bg-white dark:bg-[#0e1320] shadow-sm font-solaiman",
        className
      )}
    >
      {/* Top Neon Accent Hairline */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#2e268c] via-cyan-400 to-[#2fe6b5]" />

      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-[#2fe6b5]/15 blur-2xl" />
      <div className="pointer-events-none absolute -left-10 -bottom-10 size-36 rounded-full bg-[#3b38c4]/12 blur-2xl" />

      <div className="relative z-10 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="relative size-11 rounded-2xl bg-gradient-to-br from-[#2e268c] via-[#3446c8] to-[#12b886] text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/20">
            <BellRing className="size-5" />
            <span className="absolute -top-1 -right-1 size-3 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#0e1320] animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-bold text-sm sm:text-[15px] text-foreground leading-tight">
                {title}
              </h4>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-emerald-400/10 text-indigo-700 dark:text-emerald-300 border border-indigo-200/70 dark:border-emerald-400/20 px-2 py-0.5 text-[10px] font-bold">
                <Sparkles className="size-2.5" />
                রিয়েল-টাইম
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
              {description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestPermission}
          disabled={isRegistering}
          className="w-full sm:w-auto h-9.5 px-4 rounded-xl bg-gradient-to-r from-[#2e268c] via-[#3446c8] to-[#12b886] hover:brightness-110 text-white font-bold text-xs gap-1.5 shadow-md shadow-indigo-500/20 cursor-pointer shrink-0 transition-all active:scale-[0.98] disabled:opacity-50 inline-flex items-center justify-center"
        >
          {isRegistering ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <BellRing className="size-3.5" />
          )}
          <span>{isRegistering ? "সক্রিয় হচ্ছে..." : ctaLabel}</span>
        </button>
      </div>
    </div>
  )
}
