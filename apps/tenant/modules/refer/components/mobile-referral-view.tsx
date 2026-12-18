"use client"

import React, { useState } from "react"
import {
  Share2,
  Copy,
  Check,
  Building2,
  CheckCircle2,
  Clock,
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

interface MobileReferralViewProps {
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

type MobileTab = "share" | "invite" | "history"

export const MobileReferralView: React.FC<MobileReferralViewProps> = ({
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
  const [activeTab, setActiveTab] = useState<MobileTab>("share")

  const filters: { id: ReferralFilter; label: string }[] = [
    { id: "ALL", label: "সব" },
    { id: "REWARDED", label: "অর্জিত" },
    { id: "PENDING", label: "অপেক্ষমাণ" },
  ]

  return (
    <div className="space-y-4 pb-6 w-full min-w-0">
      {/* 1. Compact Mobile Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-foreground truncate tracking-normal">
            রেফারেল ও রিওয়ার্ডস
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            প্রতি সফল রেফারেলে +৩০০ ক্রেডিট
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={onOpenShareModal}
          disabled={isCodeLoading}
          className="h-9 px-3 rounded-xl font-semibold text-xs shrink-0 cursor-pointer"
        >
          <Share2 className="size-3.5 mr-1" />
          <span>শেয়ার</span>
        </Button>
      </header>

      {/* 2. Compact Unified 2×2 Status Grid (~58px/row, gap-px hairline) */}
      {isStatsLoading ? (
        <div className="grid grid-cols-2 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-card px-3.5 py-3 space-y-1.5 animate-pulse">
              <div className="h-3 w-16 bg-muted rounded" />
              <div className="h-4 w-20 bg-muted rounded" />
            </div>
          ))}
        </div>
      ) : (
        <section className="grid grid-cols-2 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
          <div className="bg-card px-3.5 py-2.5">
            <span className="text-xs text-muted-foreground block">
              মোট রেফারেল
            </span>
            <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
              {toBengaliDigits(stats?.totalReferrals ?? 0)}টি
            </span>
          </div>

          <div className="bg-card px-3.5 py-2.5">
            <span className="text-xs text-muted-foreground block">
              সফল রূপান্তর
            </span>
            <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
              {toBengaliDigits(stats?.activeInstitutions ?? 0)}টি
            </span>
          </div>

          <div className="bg-card px-3.5 py-2.5">
            <span className="text-xs text-muted-foreground block">
              অর্জিত ক্রেডিট
            </span>
            <span className="text-sm font-bold text-primary tabular-nums block mt-0.5">
              {toBengaliDigits(stats?.totalEarnedCredits ?? 0)} ক্রেডিট
            </span>
          </div>

          <div className="bg-card px-3.5 py-2.5">
            <span className="text-xs text-muted-foreground block">
              অপেক্ষমাণ
            </span>
            <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
              {toBengaliDigits(stats?.pendingReferrals ?? 0)}টি
            </span>
          </div>
        </section>
      )}

      {/* 3. 3-Tab Segmented Switcher */}
      <div
        className="grid grid-cols-3 p-1 rounded-xl bg-muted/60 border border-border/70"
        role="tablist"
      >
        {(
          [
            { id: "share", label: "শেয়ার" },
            { id: "invite", label: "আমন্ত্রণ" },
            { id: "history", label: "ইতিহাস" },
          ] as { id: MobileTab; label: string }[]
        ).map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? "bg-card text-foreground shadow-xs border border-border/60"
                  : "text-muted-foreground border border-transparent"
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab 1: Share Code & Link (flat hairline surface) */}
      {activeTab === "share" && (
        <section className="rounded-2xl border border-border/70 bg-card divide-y divide-border/60 overflow-hidden">
          <div className="p-4 space-y-2">
            <span className="text-xs text-muted-foreground block">
              প্রাতিষ্ঠানিক রেফারেল কোড
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xl font-bold font-mono tracking-widest text-primary select-all">
                {isCodeLoading ? "..." : referralCode}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onCopyCode}
                disabled={isCodeLoading}
                className="h-9 px-3 rounded-lg text-xs font-semibold cursor-pointer shrink-0"
              >
                {copiedCode ? (
                  <Check className="size-3.5 mr-1 text-primary" />
                ) : (
                  <Copy className="size-3.5 mr-1" />
                )}
                <span>{copiedCode ? "কপি হয়েছে" : "কোড কপি"}</span>
              </Button>
            </div>
          </div>

          <div className="p-4 space-y-2.5">
            <span className="text-xs text-muted-foreground block">
              ইনভাইটেশন লিংক
            </span>
            <Input
              readOnly
              value={referralLink}
              className="h-9 rounded-xl bg-background border-border/70 text-xs font-mono truncate"
            />
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onCopyLink}
                disabled={isCodeLoading}
                className="h-9 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {copiedLink ? (
                  <Check className="size-3.5 mr-1 text-primary" />
                ) : (
                  <Copy className="size-3.5 mr-1" />
                )}
                <span>{copiedLink ? "কপি হয়েছে" : "লিংক কপি"}</span>
              </Button>
              <Button
                type="button"
                onClick={onOpenShareModal}
                disabled={isCodeLoading}
                className="h-9 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <Share2 className="size-3.5 mr-1" />
                <span>সোশ্যাল শেয়ার</span>
              </Button>
            </div>
          </div>

          <div className="px-4 py-3 bg-muted/20 text-xs text-muted-foreground leading-relaxed">
            আমন্ত্রিত প্রতিষ্ঠান প্রথম সাবস্ক্রিপশন করলেই তারা পাবে +১০০ এবং আপনি
            পাবেন +৩০০ বোনাস ক্রেডিট।
          </div>
        </section>
      )}

      {/* Tab 2: Direct Peer Invite Form */}
      {activeTab === "invite" && (
        <section className="rounded-2xl border border-border/70 bg-card p-4 space-y-3.5">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              সরাসরি প্রতিষ্ঠান আমন্ত্রণ
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              তথ্য দিলে আপনার রেফারেন্সে আনুষ্ঠানিক আমন্ত্রণপত্র পাঠানো হবে
            </p>
          </div>

          <form onSubmit={onInviteSubmit} className="space-y-3">
            <div className="space-y-1">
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

            <div className="space-y-1">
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

            <div className="space-y-1">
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

            <Button
              type="submit"
              disabled={isInvitePending}
              className="w-full h-10 rounded-xl text-xs font-semibold cursor-pointer"
            >
              {isInvitePending ? (
                <>
                  <Loader2 className="size-4 mr-1.5 animate-spin" />
                  <span>পাঠানো হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Send className="size-4 mr-1.5" />
                  <span>আমন্ত্রণপত্র পাঠান</span>
                </>
              )}
            </Button>
          </form>
        </section>
      )}

      {/* Tab 3: Referral History (flat hairline rows) */}
      {activeTab === "history" && (
        <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
          <div className="grid grid-cols-3 border-b border-border/60 bg-muted/20">
            {filters.map((f) => {
              const isActive = activeFilter === f.id
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onFilterChange(f.id)}
                  className={`py-2.5 text-xs font-semibold transition-colors cursor-pointer border-b-2 ${
                    isActive
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground"
                  }`}
                >
                  {f.label}
                </button>
              )
            })}
          </div>

          {isHistoryLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-muted/40 animate-pulse"
                />
              ))}
            </div>
          ) : historyItems.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-1.5">
              <Building2 className="size-7 mx-auto text-muted-foreground/40" />
              <p className="text-xs font-semibold text-foreground">
                কোনো রেফারেল রেকর্ড পাওয়া যায়নি
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {historyItems.map((ref) => {
                const statusMeta = getReferralStatusMeta(ref.status)
                return (
                  <div key={ref.id} className="px-4 py-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {getInstitutionDisplayName(ref)}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border shrink-0 ${statusMeta.badgeClass}`}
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
                    </div>

                    <p className="text-xs text-muted-foreground truncate">
                      {ref.referredEmail ||
                        ref.referredPhone ||
                        "লিংকের মাধ্যমে যুক্ত"}
                    </p>

                    <div className="flex items-center justify-between text-xs pt-0.5">
                      <span className="text-muted-foreground">
                        {formatReferralDateBn(ref.createdAt)}
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          ref.status === "REWARDED"
                            ? "text-primary"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {ref.status === "REWARDED"
                          ? `+${toBengaliDigits(ref.referrerBonusCredits || 300)} ক্রেডিট`
                          : "অপেক্ষায় (+৩০০)"}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
