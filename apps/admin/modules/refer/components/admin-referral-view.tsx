"use client"

import React, { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Badge } from "@workspace/ui/components/badge"
import {
  Share2,
  Copy,
  Check,
  Building2,
  CheckCircle2,
  Clock,
  Sparkles,
  Loader2,
  Users,
  Layers,
  ArrowRight,
} from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"
import { SocialShareModal } from "./social-share-modal"

export function AdminReferralView() {
  const [copiedLink, setCopiedLink] = useState(false)
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)

  const { data, isLoading } = useQuery(trpc.referral.getAdminOverview.queryOptions())

  const baseDomain =
    process.env.NEXT_PUBLIC_TENANT_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== "undefined" && window.location.origin
      ? window.location.origin.replace(":3000", ":3001")
      : "http://localhost:3001")

  const effectiveLink =
    data?.platformInviteLink || `${baseDomain.replace(/\/$/, "")}/onboarding`

  const handleCopyLink = () => {
    navigator.clipboard.writeText(effectiveLink)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const stats = [
    {
      title: "মোট রেফারেল রেকর্ড",
      value: `${toBengaliDigits(data?.totalReferrals ?? 0)}টি`,
      subtitle: "প্ল্যাটফর্মজুড়ে নিবন্ধিত রেফারেল",
      icon: Users,
      iconColor: "text-indigo-600 dark:text-indigo-400",
      iconBg: "bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/40",
    },
    {
      title: "সফলভাবে সক্রিয়",
      value: `${toBengaliDigits(data?.activeReferrals ?? 0)}টি`,
      subtitle: "পুরস্কৃত ও চূড়ান্ত অনুমোদিত",
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/40",
    },
    {
      title: "অপেক্ষমাণ আবেদন",
      value: `${toBengaliDigits(data?.pendingReferrals ?? 0)}টি`,
      subtitle: "যাচাই বা অনুমোদনের প্রক্রিয়ায়",
      icon: Clock,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/40",
    },
    {
      title: "সক্রিয় প্রাতিষ্ঠানিক কোড",
      value: `${toBengaliDigits(data?.totalCodes ?? 0)}টি`,
      subtitle: "বিভিন্ন শিক্ষা প্রতিষ্ঠানের ইউনিক কোড",
      icon: Layers,
      iconColor: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-800/40",
    },
  ]

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 font-solaiman animate-in fade-in duration-200">
      {/* Page Header */}
      <PageHeader
        title="রেফারেল ও গ্রোথ সেন্টার (Referral & Growth Hub)"
        description="শিক্ষা প্রতিষ্ঠান ও শিক্ষকদের শিখনারীতে যুক্ত করতে অফিসিয়াল আমন্ত্রণ লিংক শেয়ার করুন। রেফারকারী পাবেন ৩০০ ক্রেডিট এবং নতুন প্রতিষ্ঠান প্রথম সাবস্ক্রিপশনে পাবে ১০০ বোনাস ক্রেডিট।"
        icon={Share2}
        badge={{
          label: "গ্রোথ প্রোগ্রাম",
          variant: "indigo",
        }}
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4.5 font-solaiman">
        {stats.map((s, idx) => {
          const Icon = s.icon
          return (
            <div
              key={idx}
              className="bg-card rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground font-solaiman">
                    {s.title}
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold font-solaiman text-foreground mt-1">
                    {s.value}
                  </h3>
                </div>
                <div
                  className={`size-9 sm:size-10 rounded-xl ${s.iconBg} ${s.iconColor} flex items-center justify-center shrink-0`}
                >
                  <Icon className="size-4 sm:size-5 stroke-[1.8]" />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mt-3 pt-2.5 border-t border-slate-100 dark:border-white/[0.04] font-solaiman truncate">
                {s.subtitle}
              </p>
            </div>
          )
        })}
      </div>

      {/* Share Studio Card */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card p-5 sm:p-7 shadow-xs space-y-6 font-solaiman">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20 font-solaiman">
            <Sparkles className="size-3.5" />
            <span>অফিসিয়াল প্ল্যাটফর্ম আমন্ত্রণ</span>
          </div>
          <h3 className="text-base sm:text-lg font-bold font-solaiman text-foreground">
            শিক্ষা প্রতিষ্ঠানের সাথে প্ল্যাটফর্ম ইনভাইটেশন লিংক শেয়ার করুন
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground font-solaiman leading-relaxed">
            এই লিংকের মাধ্যমে যুক্ত হয়ে নতুন প্রতিষ্ঠান প্রথম সাবস্ক্রিপশনে ১০০টি বোনাস ক্রেডিট পাবে এবং তাদের জন্য স্বয়ংক্রিয় ক্লাউড ডেটাবেজ ও প্রশ্নব্যাংক প্রস্তুত হবে। এছাড়া রেফারকারী প্রতিষ্ঠান পাবে ৩০০ ক্রেডিট।
          </p>
        </div>

        {/* Link Input Row with Copy & Share */}
        <div className="space-y-1.5 font-solaiman">
          <Label className="text-xs font-bold text-foreground font-solaiman">
            সরাসরি প্রতিষ্ঠান নিবন্ধন লিংক:
          </Label>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={effectiveLink}
              className="h-10.5 rounded-xl bg-muted/30 border-border text-xs sm:text-sm font-mono truncate"
            />
            <Button
              variant="outline"
              onClick={handleCopyLink}
              className="h-10.5 px-3.5 rounded-xl border-border bg-card hover:bg-muted text-xs font-bold font-solaiman shrink-0 gap-1.5 cursor-pointer shadow-2xs"
            >
              {copiedLink ? (
                <Check className="size-4 text-emerald-500" />
              ) : (
                <Copy className="size-4 text-muted-foreground" />
              )}
              <span>{copiedLink ? "কপি হয়েছে" : "লিংক কপি"}</span>
            </Button>
            <Button
              onClick={() => setIsShareModalOpen(true)}
              className="h-10.5 px-4 rounded-xl bg-primary hover:bg-primary/95 text-white text-xs font-bold font-solaiman shrink-0 gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
            >
              <Share2 className="size-4" />
              <span>শেয়ার করুন</span>
            </Button>
          </div>
        </div>

        {/* Quick Modal Trigger Banner */}
        <div className="pt-3 border-t border-border/50 flex items-center justify-between flex-wrap gap-2.5">
          <span className="text-xs text-muted-foreground font-solaiman">
            মেসেঞ্জার, হোয়াটসঅ্যাপ, এক্স বা অন্য মাধ্যমে এক ক্লিকে লিংক পাঠাতে চান?
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsShareModalOpen(true)}
            className="rounded-xl border border-indigo-200/80 dark:border-primary/30 bg-indigo-50/50 dark:bg-primary/10 text-indigo-700 dark:text-primary text-xs font-bold font-solaiman gap-1.5 h-8.5 px-3 cursor-pointer shadow-2xs"
          >
            <Share2 className="size-3.5" />
            <span>সোশ্যাল অপশন দেখুন</span>
          </Button>
        </div>

        {/* Social Share Modal */}
        <SocialShareModal
          open={isShareModalOpen}
          onOpenChange={setIsShareModalOpen}
          referralLink={effectiveLink}
          title="প্ল্যাটফর্ম ইনভাইটেশন লিংক শেয়ার করুন"
        />
      </div>

      {/* Recent Referral Activity */}
      {data?.recentReferrals && data.recentReferrals.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card p-5 sm:p-6 shadow-xs space-y-4 font-solaiman">
          <div className="flex items-center justify-between">
            <h4 className="text-sm sm:text-base font-bold font-solaiman text-foreground">
              সাম্প্রতিক রেফারেল রূপান্তরসমূহ
            </h4>
            <Badge variant="outline" className="text-xs font-solaiman">
              সর্বশেষ {toBengaliDigits(data.recentReferrals.length)}টি রেকর্ড
            </Badge>
          </div>

          <div className="divide-y divide-border/60">
            {data.recentReferrals.map((item: any) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-solaiman text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary flex items-center justify-center shrink-0">
                    <Building2 className="size-4" />
                  </div>
                  <div>
                    <span className="font-bold text-foreground font-solaiman block">
                      {item.referredTenant?.nameBn || item.referredTenant?.name || "নতুন প্রতিষ্ঠান"}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-solaiman">
                      রেফারকারী: {item.referrerTenant?.nameBn || item.referrerTenant?.name || "সিস্টেম"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge
                    className={
                      item.status === "REWARDED"
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                    }
                  >
                    {item.status === "REWARDED" ? "পুরস্কৃত" : "যাচাই চলছে"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
