"use client"

import React, { useState } from "react"
import {
  useMySubscription,
  useAvailableSubscriptionPlans,
  useSubscriptionInvoices,
  useCreditTransactions,
} from "../../services/use-subscription"
import { DesktopSubscriptionView } from "../components/desktop/desktop-subscription-view"
import { MobileSubscriptionView } from "../components/mobile/mobile-subscription-view"
import { PlanChangeModal } from "../components/modals/plan-change-modal"
import { CreditRechargeModal } from "../components/credits/credit-recharge-modal"
import {
  naturalizePlanName,
  naturalizePlanDescription,
} from "../../utils"
import type { SubscriptionPlanItem, BillingCycle } from "../../types"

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
    .filter(
      (p) =>
        p.isActive &&
        p.name !== "free" &&
        p.monthlyPriceBDT > 0 &&
        ["teacher", "academy", "campus"].includes(p.name)
    )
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
  const currentPlanName = naturalizePlanName(
    subscriptionDetails?.subscription?.plan?.displayName
  )

  const handleOpenPlanModal = (plan: SubscriptionPlanItem) => {
    setSelectedPlanForModal(plan)
    setIsModalOpen(true)
  }

  return (
    <>
      {/* ── Desktop View (Hidden on mobile) ───────────────────────── */}
      <div className="hidden md:block w-full min-w-0">
        <DesktopSubscriptionView
          subscriptionDetails={subscriptionDetails as any}
          plans={plans}
          invoices={invoices}
          creditTransactions={creditTransactions}
          currentPlanId={currentPlanId}
          billingCycle={billingCycle}
          onBillingCycleChange={setBillingCycle}
          onSelectPlan={handleOpenPlanModal}
          onOpenRechargeModal={() => setIsRechargeModalOpen(true)}
          isSubLoading={isSubLoading}
          isPlansLoading={isPlansLoading}
          isInvoicesLoading={isInvoicesLoading}
          isCreditLoading={isCreditLoading}
        />
      </div>

      {/* ── Mobile View (Hidden on desktop) ────────────────────────── */}
      <div className="md:hidden w-full min-w-0">
        <MobileSubscriptionView
          subscriptionDetails={subscriptionDetails as any}
          plans={plans}
          invoices={invoices}
          creditTransactions={creditTransactions}
          billingCycle={billingCycle}
          onBillingCycleChange={setBillingCycle}
          onSelectPlan={handleOpenPlanModal}
          onOpenRechargeModal={() => setIsRechargeModalOpen(true)}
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
