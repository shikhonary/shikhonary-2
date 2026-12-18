"use client"

import React from "react"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { Sparkles, ArrowRight, Loader2 } from "lucide-react"
import {
  toBengaliDigits,
  formatBengaliPrice,
  naturalizePlanName,
} from "@/modules/subscription-plan/utils"
import { useChangeSubscriptionPlan } from "@/modules/subscription-plan/services/use-subscription"
import type {
  SubscriptionPlanItem,
  BillingCycle,
} from "@/modules/subscription-plan/types"

interface PlanChangeModalProps {
  selectedPlan: SubscriptionPlanItem | null
  currentPlanName?: string
  billingCycle: BillingCycle
  isOpen: boolean
  onClose: () => void
  pendingReferralBonus?: {
    bonusCredits: number
    referrerName: string
  } | null
}

export const PlanChangeModal: React.FC<PlanChangeModalProps> = ({
  selectedPlan,
  currentPlanName,
  billingCycle,
  isOpen,
  onClose,
  pendingReferralBonus,
}) => {
  const changePlanMutation = useChangeSubscriptionPlan()

  if (!selectedPlan) return null

  const price =
    billingCycle === "YEARLY"
      ? selectedPlan.yearlyPriceBDT
      : selectedPlan.monthlyPriceBDT
  const period = billingCycle === "YEARLY" ? "বছর" : "মাস"

  const handleConfirm = () => {
    changePlanMutation.mutate(
      {
        planId: selectedPlan.id,
        billingCycle,
      },
      {
        onSuccess: () => {
          onClose()
        },
      }
    )
  }

  return (
    <ModalShell
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      size="sm"
      tone="primary"
      icon={<Sparkles className="size-4.5" />}
      title="প্ল্যান পরিবর্তন নিশ্চিত করুন"
      description="আপনার প্রতিষ্ঠানের বর্তমান প্যাকেজ থেকে নতুন প্ল্যানে পরিবর্তন করা হচ্ছে"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={changePlanMutation.isPending}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={changePlanMutation.isPending}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {changePlanMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                <span>প্রসেসিং হচ্ছে...</span>
              </>
            ) : (
              <>
                <span>নিশ্চিত করুন</span>
                <ArrowRight className="size-3.5 ml-1.5" />
              </>
            )}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Flat Hairline Summary Table */}
        <div className="rounded-xl border border-border/70 divide-y divide-border/60 overflow-hidden">
          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="text-muted-foreground">বর্তমান প্ল্যান</span>
            <strong className="text-foreground font-semibold">
              {naturalizePlanName(currentPlanName) || "ফ্রি প্যাক"}
            </strong>
          </div>

          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="text-muted-foreground">নতুন প্ল্যান</span>
            <strong className="text-primary text-sm font-bold">
              {naturalizePlanName(selectedPlan.displayName)}
            </strong>
          </div>

          <div className="px-4 py-2.5 flex items-center justify-between">
            <span className="text-muted-foreground">বিলিং সাইকেল</span>
            <span className="font-semibold text-foreground">
              {billingCycle === "YEARLY" ? "বার্ষিক বিলিং" : "মাসিক বিলিং"}
            </span>
          </div>

          <div className="px-4 py-3 bg-muted/20 flex items-center justify-between">
            <span className="font-semibold text-foreground">নির্ধারিত মূল্য</span>
            <strong className="text-base font-bold text-primary tabular-nums">
              {formatBengaliPrice(price)} / {period}
            </strong>
          </div>
        </div>

        {pendingReferralBonus && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2.5 text-xs flex items-start gap-2.5">
            <Sparkles className="size-4 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">
                প্রথম সাবস্ক্রিপশন বোনাস: +
                {toBengaliDigits(pendingReferralBonus.bonusCredits || 100)}{" "}
                ক্রেডিট
              </p>
              <p className="text-muted-foreground leading-relaxed">
                {pendingReferralBonus.referrerName}-এর আমন্ত্রণে যুক্ত থাকায়
                সাবস্ক্রিপশন নিশ্চিত হলেই বোনাস ক্রেডিট ওয়ালেটে জমা হবে।
              </p>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  )
}
