"use client"

import React from "react"
import Image from "next/image"
import { ArrowRight, Headphones, X } from "lucide-react"

export interface WebPushToastProps {
  title: string
  body?: string
  isSupport?: boolean
  actionLabel?: string
  onAction?: () => void
  onDismiss: () => void
}

export const WebPushToast: React.FC<WebPushToastProps> = ({
  title,
  body,
  isSupport = false,
  actionLabel = "দেখুন",
  onAction,
  onDismiss,
}) => {
  return (
    <div className="relative w-[340px] sm:w-[370px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/[0.1] bg-white/95 dark:bg-[#0c111e]/95 backdrop-blur-xl shadow-2xl shadow-slate-900/15 dark:shadow-black/50 font-solaiman">
      {/* Top Neon Accent Hairline */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#2e268c] via-cyan-400 to-[#2fe6b5]" />

      <div className="p-3.5 flex items-start gap-3">
        {/* Icon / Brand Emblem */}
        {isSupport ? (
          <div className="relative size-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/20">
            <Headphones className="size-5" />
            <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-300 ring-2 ring-white dark:ring-[#0c111e]" />
          </div>
        ) : (
          <div className="relative p-0.5 rounded-xl bg-gradient-to-br from-[#3b38c4] via-cyan-400 to-[#2fe6b5] shrink-0 shadow-xs">
            <div className="relative size-9 rounded-[10px] overflow-hidden bg-white flex items-center justify-center">
              <Image
                src="/Logo.jpg"
                alt="শিখনারী"
                fill
                sizes="36px"
                className="object-contain p-0.5"
              />
            </div>
          </div>
        )}

        {/* Content */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {isSupport ? "সাপোর্ট বার্তা" : "শিখনারী বিজ্ঞপ্তি"}
            </span>
            <button
              type="button"
              onClick={onDismiss}
              className="p-0.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
              aria-label="বন্ধ করুন"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <p className="text-[13.5px] font-bold text-foreground leading-snug line-clamp-1">
            {title}
          </p>

          {body && (
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {body}
            </p>
          )}

          {onAction && (
            <div className="pt-1.5">
              <button
                type="button"
                onClick={() => {
                  onAction()
                  onDismiss()
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gradient-to-r from-[#2e268c] via-[#3446c8] to-[#12b886] hover:brightness-110 text-white text-[11px] font-bold shadow-xs cursor-pointer transition-all"
              >
                <span>{actionLabel}</span>
                <ArrowRight className="size-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
