"use client"

import React, { useState } from "react"
import {
  useMySubscription,
  useAvailableSubscriptionPlans,
  useSubscriptionInvoices,
  useCreditTransactions,
} from "../../services/use-subscription"
import { SubscriptionHeader } from "../components/subscription-header"
import { SubscriptionKpiStats } from "../components/subscription-kpi-stats"
import { SubscriptionPlansGrid } from "../components/plans-grid/subscription-plans-grid"
import { ResourceQuotaMeters } from "../components/resource-usage/resource-quota-meters"
import { CreditTransactionsSection } from "../components/credits/credit-transactions-section"
import { InvoicesSection } from "../components/invoices/invoices-section"
import { TrustAndSupportSection } from "../components/trust-and-support/trust-and-support-section"
import { PlanChangeModal } from "../components/modals/plan-change-modal"
import { CreditRechargeModal } from "../components/credits/credit-recharge-modal"
import { MobileSubscriptionView } from "../components/mobile/mobile-subscription-view"
import { naturalizePlanName, naturalizePlanDescription, toBengaliDigits } from "../../utils"
import type { SubscriptionPlanItem, BillingCycle } from "../../types"
import { Sparkles } from "lucide-react"

export const SubscriptionPlansView: React.FC = () => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("MONTHLY")
  const [selectedPlanForModal, setSelectedPlanForModal] =
    useState<SubscriptionPlanItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false)

  // Fetch subscription details
  const { data: subscriptionDetails, isLoading: isSubLoading } =
    useMySubscription()

  // Fetch available plans
  const { data: plansData, isLoading: isPlansLoading } =
    useAvailableSubscriptionPlans()
  const rawPlans = (plansData?.plans as any[]) ?? []
  const plans: SubscriptionPlanItem[] = rawPlans
    .filter((p) => p.isActive && p.name !== "free" && p.monthlyPriceBDT > 0 && ["teacher", "academy", "campus"].includes(p.name))
    .sort((a, b) => a.monthlyPriceBDT - b.monthlyPriceBDT)
    .map((p) => ({
      id: p.id,
      name: p.name,
      displayName: naturalizePlanName(p.displayName),
      description: naturalizePlanDescription(p.name, p.description),
      monthlyPriceBDT: p.monthlyPriceBDT,
      yearlyPriceBDT: p.yearlyPriceBDT,
      features: p.features,
      isActive: p.isActive,
      isPopular: p.isPopular,
      defaultStudentLimit: p.defaultStudentLimit,
      defaultTeacherLimit: p.defaultTeacherLimit,
      defaultExamLimit: p.defaultExamLimit,
      defaultStorageLimit: p.defaultStorageLimit,
      defaultCreditLimit: p.defaultCreditLimit,
      canCreateExams: p.canCreateExams,
      canCollectFees: p.canCollectFees,
      canUseLms: p.canUseLms,
      canManageAttendance: p.canManageAttendance,
      canManageLibrary: p.canManageLibrary,
      canManageTransport: p.canManageTransport,
      canSendSms: p.canSendSms,
      canUseCustomDomain: p.canUseCustomDomain,
      canUseAiFeatures: p.canUseAiFeatures,
      canExportReports: p.canExportReports,
    }))

  // Fetch invoices
  const { data: invoicesData, isLoading: isInvoicesLoading } =
    useSubscriptionInvoices()
  const invoices = (invoicesData as any[]) ?? []

  // Fetch credit transactions
  const { data: creditTxData, isLoading: isCreditLoading } =
    useCreditTransactions(10)
  const creditTransactions = (creditTxData?.transactions as any[]) ?? []

  const currentPlanId = subscriptionDetails?.subscription?.planId
  const currentPlanName = naturalizePlanName(subscriptionDetails?.subscription?.plan?.displayName)

  const handleOpenPlanModal = (plan: SubscriptionPlanItem) => {
    setSelectedPlanForModal(plan)
    setIsModalOpen(true)
  }

  const handleHeaderUpgradeClick = () => {
    // Find next higher plan or standard/premium
    const higherPlan =
      plans.find((p) => p.id !== currentPlanId && p.name !== "free") ||
      plans[0]
    if (higherPlan) {
      setSelectedPlanForModal(higherPlan)
      setIsModalOpen(true)
    }
  }

  return (
    <>
      {/* ── Desktop View (Hidden on mobile) ───────────────────────── */}
      <div className="hidden md:block min-h-screen bg-slate-50/50 dark:bg-background relative isolate w-full min-w-0">
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-7xl relative z-10 space-y-8 w-full min-w-0">
          {/* Header Banner */}
          <SubscriptionHeader
            subscriptionDetails={subscriptionDetails as any}
            isLoading={isSubLoading}
            onOpenUpgradeModal={handleHeaderUpgradeClick}
          />

          {/* 4 KPI Metrics */}
          <SubscriptionKpiStats
            subscriptionDetails={subscriptionDetails as any}
            isLoading={isSubLoading}
            onOpenRechargeModal={() => setIsRechargeModalOpen(true)}
          />

          {/* Pending Referral Bonus Welcome Offer Banner */}
          {subscriptionDetails?.pendingReferralBonus && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs font-solaiman">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
                  <Sparkles className="size-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-foreground">
                    রেফারেল অফার: প্রথম সাবস্ক্রিপশনে ১০০ বোনাস ক্রেডিট!
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    {subscriptionDetails.pendingReferralBonus.referrerName}-এর আমন্ত্রণে যুক্ত থাকায় যেকোনো পেইড প্ল্যানে প্রথম সাবস্ক্রিপশন সম্পন্ন করলেই আপনার ওয়ালেটে ১০০ বোনাস ক্রেডিট স্বয়ংক্রিয়ভাবে জমা হবে।
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0 self-start sm:self-auto">
                +{toBengaliDigits(subscriptionDetails.pendingReferralBonus.bonusCredits || 100)} বোনাস ক্রেডিট
              </span>
            </div>
          )}

          {/* Available Subscription Plans Grid */}
          <section className="space-y-4 pt-4">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-bold font-headline text-foreground">
                উপলব্ধ সাবস্ক্রিপশন প্ল্যানসমূহ
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground font-body max-w-xl mx-auto">
                আপনার প্রতিষ্ঠানের চাহিদা অনুযায়ী সঠিক প্ল্যানটি বেছে নিন এবং যেকোনো সময় আপগ্রেড করুন
              </p>
            </div>

            <SubscriptionPlansGrid
              plans={plans}
              currentPlanId={currentPlanId}
              billingCycle={billingCycle}
              onBillingCycleChange={setBillingCycle}
              onSelectPlan={handleOpenPlanModal}
              isLoading={isPlansLoading}
            />
          </section>

          {/* Resource Usage & Quota Breakdown */}
          <section className="pt-4">
            <ResourceQuotaMeters
              subscriptionDetails={subscriptionDetails as any}
            />
          </section>



          {/* Frictionless Trust Badges, FAQ & Live Support Contact Bar */}
          <section className="pt-4">
            <TrustAndSupportSection context="subscription" />
          </section>
        </main>
      </div>

      {/* ── Mobile View (Hidden on desktop) ────────────────────────── */}
      <div className="md:hidden -m-4 sm:-m-6">
        <MobileSubscriptionView
          subscriptionDetails={subscriptionDetails as any}
          plans={plans}
          invoices={invoices}
          creditTransactions={creditTransactions}
          billingCycle={billingCycle}
          onBillingCycleChange={setBillingCycle}
          onSelectPlan={handleOpenPlanModal}
          isLoading={isSubLoading || isPlansLoading}
        />
      </div>

      {/* Plan Change Modal */}
      <PlanChangeModal
        selectedPlan={selectedPlanForModal}
        currentPlanName={currentPlanName}
        billingCycle={billingCycle}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedPlanForModal(null)
        }}
        pendingReferralBonus={subscriptionDetails?.pendingReferralBonus}
      />

      {/* Credit Recharge Top-up Modal */}
      <CreditRechargeModal
        isOpen={isRechargeModalOpen}
        onClose={() => setIsRechargeModalOpen(false)}
        currentBalance={subscriptionDetails?.usage?.credits}
      />
    </>
  )
}
