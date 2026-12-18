"use client"

import React from "react"
import Link from "next/link"
import {
  Share2,
  Copy,
  Check,
  Coins,
  Building2,
  CheckCircle2,
  Clock,
  Sparkles,
  Send,
  Loader2,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  toBengaliDigits,
  formatReferralDateBn,
  getReferralStatusMeta,
  getInstitutionDisplayName,
  type ReferralFilter,
  type ReferralStatsData,
  type ReferralHistoryItem,
} from "./referral-helpers"

interface DesktopReferralViewProps {
  referralCode: string
  referralLink: string
  stats?: ReferralStatsData | null
  historyItems: ReferralHistoryItem[]
  activeFilter: ReferralFilter
  onFilterChange: (filter: ReferralFilter) => void
  isCodeLoading?: boolean
  isStatsLoading?: boolean
  isHistoryLoading?: boolean
  copiedCode: boolean
  copiedLink: boolean
  onCopyCode: () => void
  onCopyLink: () => void
  onOpenShareModal: () => void
  institutionName: string
  email: string
  phone: string
  onInstitutionNameChange: (v: string) => void
  onEmailChange: (v: string) => void
  onPhoneChange: (v: string) => void
  onInviteSubmit: (e: React.FormEvent) => void
  isInvitePending?: boolean
}

export const DesktopReferralView: React.FC<DesktopReferralViewProps> = ({
  referralCode,
  referralLink,
  stats,
  historyItems,
  activeFilter,
  onFilterChange,
  isCodeLoading,
  isStatsLoading,
  isHistoryLoading,
  copiedCode,
  copiedLink,
  onCopyCode,
  onCopyLink,
  onOpenShareModal,
  institutionName,
  email,
  phone,
  onInstitutionNameChange,
  onEmailChange,
  onPhoneChange,
  onInviteSubmit,
  isInvitePending,
}) => {
  const filters: { id: ReferralFilter; label: string }[] = [
    { id: "ALL", label: "সবগুলো" },
    { id: "REWARDED", label: "রিওয়ার্ড অর্জিত" },
    { id: "PENDING", label: "অপেক্ষমাণ" },
  ]

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full min-w-0">
      {/* 1. Editorial Header */}
      <header className="flex items-end justify-between gap-4 pb-1">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-foreground tracking-normal">
              রেফারেল ও রিওয়ার্ডস
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/25">
              <Sparkles className="size-3.5" />
              <span>আপনি +৩০০ ক্রেডিট • নতুন প্রতিষ্ঠান +১০০ ক্রেডিট</span>
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            সহকর্মী শিক্ষা প্রতিষ্ঠানকে শিখনারীতে আমন্ত্রণ জানান এবং প্রথম
            সাবস্ক্রিপশনে বোনাস ক্রেডিট অর্জন করুন
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            asChild
            className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Link href="/resource-pricing">
              <Coins className="size-4 mr-1.5 text-amber-500" />
              <span>ক্রেডিট রেট</span>
            </Link>
          </Button>

          <Button
            type="button"
            onClick={onOpenShareModal}
            disabled={isCodeLoading}
            className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Share2 className="size-4 mr-1.5" />
            <span>শেয়ার করুন</span>
          </Button>
        </div>
      </header>

      {/* 2. Unified 4-Cell Hairline Status Strip */}
      {isStatsLoading ? (
        <div className="grid grid-cols-4 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-card p-5 space-y-2 animate-pulse">
              <div className="h-3 w-20 bg-muted rounded" />
              <div className="h-6 w-24 bg-muted rounded" />
              <div className="h-3 w-28 bg-muted/70 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <section className="grid grid-cols-4 divide-x divide-border/60 rounded-2xl border border-border/70 bg-card overflow-hidden">
          <div className="p-5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Building2 className="size-3.5 text-muted-foreground" />
              <span>মোট রেফারেল</span>
            </div>
            <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
              {toBengaliDigits(stats?.totalReferrals ?? 0)}টি
            </p>
            <p className="text-xs text-muted-foreground">
              আমন্ত্রিত শিক্ষা প্রতিষ্ঠান
            </p>
          </div>

          <div className="p-5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-primary" />
              <span>সফল রূপান্তর</span>
            </div>
            <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
              {toBengaliDigits(stats?.activeInstitutions ?? 0)}টি
            </p>
            <p className="text-xs text-muted-foreground">
              সাবস্ক্রিপশন সম্পন্ন করেছে
            </p>
          </div>

          <div className="p-5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Coins className="size-3.5 text-amber-500" />
              <span>অর্জিত ক্রেডিট</span>
            </div>
            <p className="text-xl font-bold text-primary tabular-nums tracking-normal">
              {toBengaliDigits(stats?.totalEarnedCredits ?? 0)}{" "}
              <span className="text-xs font-medium text-muted-foreground">
                ক্রেডিট
              </span>
            </p>
            <p className="text-xs text-muted-foreground">
              প্রতি সফল রেফারেলে +৩০০
            </p>
          </div>

          <div className="p-5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="size-3.5 text-amber-500" />
              <span>অপেক্ষমাণ</span>
            </div>
            <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
              {toBengaliDigits(stats?.pendingReferrals ?? 0)}টি
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              সম্ভাব্য +{toBengaliDigits(stats?.potentialBonusCredits ?? 0)}{" "}
              ক্রেডিট
            </p>
          </div>
        </section>
      )}

      {/* 3. Unified Split Action Surface (Share & Direct Peer Invite — zero nested cards) */}
      <section className="grid grid-cols-12 divide-x divide-border/60 rounded-2xl border border-border/70 bg-card overflow-hidden">
        {/* Left: Code & Link Share */}
        <div className="col-span-6 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground tracking-normal">
              রেফারেল কোড ও লিংক শেয়ার
            </h2>
            <p className="text-xs text-muted-foreground">
              কোড বা সরাসরি লিংক শেয়ার করে অন্য প্রতিষ্ঠানকে যুক্ত করুন
            </p>
          </div>

          {/* Monospace Code Row */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground">
              প্রাতিষ্ঠানিক রেফারেল কোড
            </Label>
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-muted/40 border border-border/60">
              <span className="text-2xl font-bold font-mono tracking-widest text-primary select-all">
                {isCodeLoading ? "..." : referralCode}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onCopyCode}
                disabled={isCodeLoading}
                className="h-9 px-3.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0"
              >
                {copiedCode ? (
                  <Check className="size-3.5 mr-1.5 text-primary" />
                ) : (
                  <Copy className="size-3.5 mr-1.5" />
                )}
                <span>{copiedCode ? "কপি হয়েছে" : "কোড কপি"}</span>
              </Button>
            </div>
          </div>

          {/* Direct Invite Link Row */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground">
              সরাসরি ইনভাইটেশন লিংক
            </Label>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={referralLink}
                className="h-10 rounded-xl bg-background border-border/70 text-xs font-mono truncate"
              />
              <Button
                type="button"
                variant="outline"
                onClick={onCopyLink}
                disabled={isCodeLoading}
                className="h-10 px-3.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
              >
                {copiedLink ? (
                  <Check className="size-3.5 mr-1.5 text-primary" />
                ) : (
                  <Copy className="size-3.5 mr-1.5" />
                )}
                <span>{copiedLink ? "কপি হয়েছে" : "কপি"}</span>
              </Button>
            </div>
          </div>

          <div className="pt-2 border-t border-border/50 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>হোয়াটসঅ্যাপ, মেসেঞ্জার বা ইমেইলে পাঠাতে চান?</span>
            <button
              type="button"
              onClick={onOpenShareModal}
              disabled={isCodeLoading}
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline cursor-pointer shrink-0"
            >
              <Share2 className="size-3.5" />
              <span>সোশ্যাল শেয়ার</span>
            </button>
          </div>
        </div>

        {/* Right: Direct Peer Invite Form */}
        <div className="col-span-6 p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground tracking-normal">
              সরাসরি প্রতিষ্ঠানকে আমন্ত্রণ পাঠান
            </h2>
            <p className="text-xs text-muted-foreground">
              পরিচিত কোনো প্রতিষ্ঠানের প্রধানের তথ্য দিলে আমাদের সিস্টেম আপনার
              রেফারেন্সে আমন্ত্রণপত্র পাঠিয়ে দেবে
            </p>
          </div>

          <form onSubmit={onInviteSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                শিক্ষা প্রতিষ্ঠানের নাম{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                value={institutionName}
                onChange={(e) => onInstitutionNameChange(e.target.value)}
                placeholder="যেমন: মতিঝিল আইডিয়াল স্কুল"
                disabled={isInvitePending}
                className="h-10 rounded-xl bg-background border-border/70 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  প্রধানের ইমেইল <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => onEmailChange(e.target.value)}
                  placeholder="principal@school.edu.bd"
                  disabled={isInvitePending}
                  className="h-10 rounded-xl bg-background border-border/70 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">
                  মোবাইল নম্বর (ঐচ্ছিক)
                </Label>
                <Input
                  value={phone}
                  onChange={(e) => onPhoneChange(e.target.value)}
                  placeholder="০১৭xxxxxxxx"
                  disabled={isInvitePending}
                  className="h-10 rounded-xl bg-background border-border/70 text-xs"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isInvitePending}
              className="w-full h-10 rounded-xl text-xs font-semibold cursor-pointer"
            >
              {isInvitePending ? (
                <>
                  <Loader2 className="size-4 mr-1.5 animate-spin" />
                  <span>আমন্ত্রণ পাঠানো হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Send className="size-4 mr-1.5" />
                  <span>আমন্ত্রণপত্র পাঠান</span>
                </>
              )}
            </Button>
          </form>
        </div>
      </section>

      {/* 4. Unified Flat Referral Ledger */}
      <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border/60 bg-muted/20 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-base font-bold text-foreground tracking-normal">
              রেফারেল ইতিহাস
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              পাঠানো আমন্ত্রণ ও রিওয়ার্ডের বর্তমান অবস্থা
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-xl bg-muted/60 border border-border/70"
            role="tablist"
          >
            {filters.map((f) => {
              const isActive = activeFilter === f.id
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onFilterChange(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? "bg-card text-foreground shadow-2xs border border-border/60"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  }`}
                >
                  {f.label}
                </button>
              )
            })}
          </div>
        </div>

        {isHistoryLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-12 rounded-xl bg-muted/40 animate-pulse"
              />
            ))}
          </div>
        ) : historyItems.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-1.5">
            <Building2 className="size-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm font-semibold text-foreground">
              কোনো রেফারেল রেকর্ড পাওয়া যায়নি
            </p>
            <p className="text-xs text-muted-foreground">
              উপরের কোড বা লিংক শেয়ার করে প্রথম প্রতিষ্ঠানকে আমন্ত্রণ জানান।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border/60 bg-muted/10 text-muted-foreground font-semibold">
                  <th className="py-3 pl-6 pr-3">শিক্ষা প্রতিষ্ঠান</th>
                  <th className="py-3 px-3">যোগাযোগ</th>
                  <th className="py-3 px-3 text-center">তারিখ</th>
                  <th className="py-3 px-3 text-center">স্ট্যাটাস</th>
                  <th className="py-3 pl-3 pr-6 text-right">রিওয়ার্ড</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {historyItems.map((ref) => {
                  const statusMeta = getReferralStatusMeta(ref.status)
                  return (
                    <tr
                      key={ref.id}
                      className="hover:bg-muted/20 transition-colors"
                    >
                      <td className="py-3.5 pl-6 pr-3 font-semibold text-sm text-foreground">
                        {getInstitutionDisplayName(ref)}
                      </td>
                      <td className="py-3.5 px-3 text-muted-foreground">
                        {ref.referredEmail ||
                          ref.referredPhone ||
                          "লিংকের মাধ্যমে যুক্ত"}
                      </td>
                      <td className="py-3.5 px-3 text-center text-muted-foreground">
                        {formatReferralDateBn(ref.createdAt)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.tone === "rewarded" ? (
                            <CheckCircle2 className="size-3" />
                          ) : statusMeta.tone === "activated" ? (
                            <Check className="size-3" />
                          ) : (
                            <Clock className="size-3" />
                          )}
                          <span>{statusMeta.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right font-bold tabular-nums">
                        {ref.status === "REWARDED" ? (
                          <span className="text-primary">
                            +
                            {toBengaliDigits(ref.referrerBonusCredits || 300)}{" "}
                            ক্রেডিট
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400 font-medium">
                            অপেক্ষায় (+৩০০)
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
