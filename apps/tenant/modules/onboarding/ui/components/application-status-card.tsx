"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@workspace/auth/client"
import { Button } from "@workspace/ui/components/button"
import {
  Clock,
  CheckCircle2,
  Building2,
  Phone,
  PhoneCall,
  MapPin,
  Share2,
  RefreshCw,
  LogOut,
  Calendar,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  Edit3,
  GraduationCap,
  Headphones,
  BellRing,
  Loader2,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { toBengaliDigits } from "@workspace/utils"
import { useNotifications } from "@/modules/notification/hooks/use-notifications"

export const TYPE_LABEL_MAP: Record<string, string> = {
  SCHOOL: "বিদ্যালয়",
  COACHING: "কোচিং সেন্টার",
  TUTOR: "ব্যক্তিগত টিউটর / গৃহশিক্ষক",
  COLLEGE: "কলেজ",
  MADRASAH: "মাদরাসা",
  OTHER: "অন্যান্য",
}

interface ApplicationStatusCardProps {
  application: {
    id: string
    type?: string
    name: string
    phone: string
    division?: { id: string; name: string; nameBn?: string | null } | null
    district?: { id: string; name: string; nameBn?: string | null } | null
    referralCode?: string | null
    status: "PENDING" | "APPROVED" | "REJECTED"
    rejectionReason?: string | null
    createdAt: string | Date
  }
  onEdit?: () => void
  onReapply: () => void
  onRefresh: () => void
  isRefreshing?: boolean
}

export function ApplicationStatusCard({
  application,
  onEdit,
  onReapply,
  onRefresh,
  isRefreshing = false,
}: ApplicationStatusCardProps) {
  const router = useRouter()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const {
    isPushSupported,
    pushPermission,
    isRegisteringPush,
    requestPushPermission,
  } = useNotifications()

  const handleSignOut = async () => {
    try {
      setIsLoggingOut(true)
      if (typeof window !== "undefined") {
        sessionStorage.setItem("shikhonary_signing_out", "true")
        localStorage.removeItem("shikhonary_fcm_token")
      }
      await authClient.signOut()
      window.location.href = "/auth/sign-in"
    } catch {
      setIsLoggingOut(false)
    }
  }

  const formattedDate = new Date(application.createdAt).toLocaleDateString("bn-BD", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  const typeLabel = TYPE_LABEL_MAP[application.type || "SCHOOL"] || application.type || "শিক্ষা প্রতিষ্ঠান"

  // 1. Pending View
  if (application.status === "PENDING") {
    return (
      <div className="bg-card rounded-2xl border border-border/80 shadow-xs overflow-hidden font-solaiman animate-in fade-in">
        {/* Banner Top */}
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 sm:px-6 py-3.5 sm:py-5 flex items-center justify-between flex-wrap gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="size-8 sm:size-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
              <Clock className="h-4 w-4 sm:h-5 sm:w-5 animate-pulse" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.2 sm:px-2.5 sm:py-0.5 rounded-full text-[10px] sm:text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 font-solaiman">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping" />
                যাচাই চলছে
              </div>
              <h2 className="text-sm sm:text-base font-bold font-solaiman text-foreground mt-0.5 sm:mt-1">
                আপনার প্রতিষ্ঠানের নিবন্ধন আবেদন যাচাই করা হচ্ছে
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onEdit}
                className="rounded-xl border-border/70 bg-card hover:bg-muted text-foreground text-[11px] sm:text-xs font-solaiman font-bold h-8 sm:h-9 px-2.5 sm:px-3 gap-1.5 cursor-pointer shadow-xs"
              >
                <Edit3 className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-primary" />
                <span>তথ্য সংশোধন</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="rounded-xl border-border/70 bg-card hover:bg-muted text-foreground text-[11px] sm:text-xs font-solaiman font-bold h-8 sm:h-9 px-2.5 sm:px-3 gap-1.5 cursor-pointer shadow-xs"
            >
              <RefreshCw className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${isRefreshing ? "animate-spin text-primary" : ""}`} />
              <span>রিফ্রেশ</span>
            </Button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-7 space-y-4 sm:space-y-6">
          {/* Push Notification Opt-in Prompt */}
          {isPushSupported && (
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-primary/5 border border-indigo-200/80 dark:border-primary/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs font-solaiman">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "size-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs",
                    pushPermission === "granted"
                      ? "bg-emerald-600 text-white"
                      : "bg-indigo-600 text-white"
                  )}
                >
                  {pushPermission === "granted" ? (
                    <CheckCircle2 className="size-5" />
                  ) : (
                    <BellRing className="size-5" />
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-foreground font-solaiman">
                    {pushPermission === "granted"
                      ? "ব্রাউজার পুশ নোটিফিকেশন সক্রিয় রয়েছে"
                      : "অনুমোদনের তাৎক্ষণিক নোটিফিকেশন সক্রিয় করুন"}
                  </h4>
                  <p className="text-xs text-muted-foreground font-solaiman leading-relaxed">
                    {pushPermission === "granted"
                      ? "আবেদনটি অনুমোদিত বা পর্যালোচনা সম্পন্ন হওয়ার সাথে সাথে সরাসরি আপনার ডিভাইসে পুশ বিজ্ঞপ্তি পাঠানো হবে।"
                      : "আপনার আবেদনটি অনুমোদিত হওয়ার সাথে সাথে ব্রাউজারে রিয়েল-টাইম পুশ অ্যালার্ট পেতে নোটিফিকেশন অন করুন।"}
                  </p>
                </div>
              </div>

              {pushPermission !== "granted" && (
                <Button
                  type="button"
                  size="sm"
                  onClick={requestPushPermission}
                  disabled={isRegisteringPush}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold font-solaiman text-xs gap-1.5 shadow-xs cursor-pointer shrink-0"
                >
                  {isRegisteringPush && <Loader2 className="size-3.5 animate-spin" />}
                  <span>নোটিফিকেশন চালু করুন</span>
                </Button>
              )}
            </div>
          )}

          {/* Details block */}
          <div className="bg-muted/20 rounded-xl p-3.5 sm:p-5 border border-border/60 space-y-3 sm:space-y-4 font-solaiman">
            <h3 className="text-[11px] sm:text-xs font-bold font-solaiman text-muted-foreground uppercase tracking-wider">
              আবেদনে প্রদত্ত বিবরণসমূহ:
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm font-solaiman">
              <div className="flex items-start gap-2.5">
                <GraduationCap className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] sm:text-xs text-muted-foreground block font-solaiman">প্রতিষ্ঠানের ধরন:</span>
                  <span className="font-bold text-foreground font-solaiman">{typeLabel}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Building2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] sm:text-xs text-muted-foreground block font-solaiman">প্রতিষ্ঠানের নাম:</span>
                  <span className="font-bold text-foreground font-solaiman">{application.name}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] sm:text-xs text-muted-foreground block font-solaiman">যোগাযোগের নম্বর:</span>
                  <span className="font-bold text-foreground font-solaiman">{toBengaliDigits(application.phone)}</span>
                </div>
              </div>

              {(application.division || application.district) && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[11px] sm:text-xs text-muted-foreground block font-solaiman">অবস্থান:</span>
                    <span className="font-bold text-foreground font-solaiman">
                      {[
                        application.district?.nameBn || application.district?.name,
                        application.division?.nameBn || application.division?.name,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>
                </div>
              )}

              {application.referralCode && (
                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <Share2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[11px] sm:text-xs text-muted-foreground block font-solaiman">রেফারেল কোড:</span>
                    <span className="font-bold text-primary tracking-wider font-solaiman">
                      {application.referralCode} (+১০০ ফ্রি ক্রেডিট উপহার)
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Contact Notice */}
          <div className="rounded-2xl border-2 border-primary/40 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-4 sm:p-5 relative overflow-hidden shadow-xs font-solaiman">
            <div className="flex items-start gap-3 sm:gap-3.5">
              <div className="size-9 sm:size-11 rounded-xl bg-primary/20 text-primary border border-primary/30 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                <Headphones className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-bold text-sm sm:text-base text-foreground flex items-center gap-1.5 font-solaiman">
                    <span>শিখনারী টিম খুব দ্রুত আপনার সাথে যোগাযোগ করবে</span>
                  </h4>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground font-solaiman shadow-2xs">
                    জরুরি বিজ্ঞপ্তি
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-foreground/85 font-solaiman leading-relaxed">
                  আপনার দেওয়া মোবাইল নম্বরে (<span className="font-bold text-primary font-solaiman">{toBengaliDigits(application.phone)}</span>) আমাদের ডেডিকেটেড সাপোর্ট টিম খুব দ্রুত কল করে তথ্য নিশ্চিত করবেন এবং আপনার প্রতিষ্ঠানের জন্য সম্পূর্ণ ডেটাবেজ ও প্রশ্নব্যাংক বুঝিয়ে দেবেন।
                </p>
                <div className="pt-1 flex items-center gap-2 text-[11px] sm:text-xs text-muted-foreground font-solaiman">
                  <span className="inline-block size-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>অনুগ্রহ করে আপনার ফোনটি সচল রাখুন। খুব অল্প সময়ের মধ্যেই ভেরিফিকেশন কল সম্পন্ন হবে।</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="pt-2 flex items-center justify-between border-t border-border/60 text-[11px] sm:text-xs font-solaiman">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              disabled={isLoggingOut}
              className="text-muted-foreground hover:text-foreground text-[11px] sm:text-xs h-8 gap-1.5 cursor-pointer px-2 font-solaiman font-bold"
            >
              <LogOut className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span>লগআউট</span>
            </Button>

            <span className="text-muted-foreground flex items-center gap-1.5 font-solaiman">
              <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
              <span>নিবন্ধনের তারিখ: {formattedDate}</span>
            </span>
          </div>
        </div>
      </div>
    )
  }

  // 2. Approved View
  if (application.status === "APPROVED") {
    return (
      <div className="bg-card rounded-2xl border border-emerald-500/30 shadow-xs overflow-hidden font-solaiman animate-in fade-in">
        <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-4 sm:px-6 py-3.5 sm:py-5 flex items-center gap-2.5 sm:gap-3">
          <div className="size-8 sm:size-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 shrink-0">
            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.2 sm:px-2.5 sm:py-0.5 rounded-full text-[10px] sm:text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-solaiman">
              অনুমোদিত
            </div>
            <h2 className="text-sm sm:text-base font-bold font-solaiman text-foreground mt-0.5 sm:mt-1">
              অভিনন্দন! আপনার প্রতিষ্ঠানের নিবন্ধন সফলভাবে অনুমোদিত হয়েছে
            </h2>
          </div>
        </div>

        <div className="p-4 sm:p-7 space-y-4 sm:space-y-6 font-solaiman">
          <p className="text-xs sm:text-sm text-foreground/85 leading-relaxed font-solaiman">
            আপনার প্রতিষ্ঠান <strong className="text-primary font-bold">{application.name}</strong> সফলভাবে অনুমোদন দেওয়া হয়েছে। আপনার নিজস্ব ডেটাবেজ ও ক্লাউড পোর্টাল ব্যবহারের জন্য প্রস্তুত।
          </p>

          <Button
            type="button"
            onClick={() => router.push("/")}
            className="w-full h-10 sm:h-11 rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground font-solaiman font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
          >
            <span>পোর্টাল ড্যাশবোর্ডে প্রবেশ করুন</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    )
  }

  // 3. Rejected View
  return (
    <div className="bg-card rounded-2xl border border-rose-500/30 shadow-xs overflow-hidden font-solaiman animate-in fade-in">
      <div className="bg-rose-500/10 border-b border-rose-500/20 px-4 sm:px-6 py-3.5 sm:py-5 flex items-center gap-2.5 sm:gap-3">
        <div className="size-8 sm:size-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 shrink-0">
          <ShieldAlert className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        <div>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.2 sm:px-2.5 sm:py-0.5 rounded-full text-[10px] sm:text-xs font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-solaiman">
            অননুমোদিত
          </div>
          <h2 className="text-sm sm:text-base font-bold font-solaiman text-foreground mt-0.5 sm:mt-1">
            দুঃখিত, তথ্যটি গ্রহণ করা সম্ভব হয়নি
          </h2>
        </div>
      </div>

      <div className="p-4 sm:p-7 space-y-4 sm:space-y-6 font-solaiman">
        {application.rejectionReason && (
          <div className="bg-rose-500/5 rounded-xl p-3.5 sm:p-4 border border-rose-500/20 text-xs sm:text-sm text-rose-700 dark:text-rose-300 font-solaiman leading-relaxed">
            <span className="font-bold block mb-1">কারণ:</span>
            {application.rejectionReason}
          </div>
        )}

        <Button
          type="button"
          onClick={onReapply}
          className="w-full h-10 sm:h-11 rounded-xl bg-primary text-primary-foreground font-solaiman font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
        >
          <span>সংশোধন করে পুনরায় জমা দিন</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}
