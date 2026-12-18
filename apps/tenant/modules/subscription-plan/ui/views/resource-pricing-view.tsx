"use client"

import React, { useState, useMemo } from "react"
import {
  useCreditBalance,
  useQuestionTypePricing,
} from "../../services/use-subscription"
import { CreditRechargeModal } from "../components/credits/credit-recharge-modal"
import { DesktopResourcePricingView } from "../components/resource-pricing/desktop-resource-pricing-view"
import { MobileResourcePricingView } from "../components/resource-pricing/mobile-resource-pricing-view"
import {
  getQuestionCategory,
  computeEstimate,
  type QuestionTypePricingItem,
  type PricingCategory,
} from "../components/resource-pricing/pricing-helpers"

export const ResourcePricingView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState<PricingCategory>("all")
  const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false)
  const [calculatorCounts, setCalculatorCounts] = useState<
    Record<string, number>
  >({})

  const { data: balanceData, isLoading: isBalanceLoading } = useCreditBalance()
  const { data: pricingData, isLoading: isPricingLoading } =
    useQuestionTypePricing()

  const creditBalance = balanceData?.creditBalance ?? 0
  const questionTypes: QuestionTypePricingItem[] = (pricingData as any) ?? []

  const categoryCounts = useMemo<Record<PricingCategory, number>>(() => {
    const counts: Record<PricingCategory, number> = {
      all: questionTypes.length,
      creative: 0,
      objective: 0,
      grammar: 0,
    }
    for (const item of questionTypes) {
      counts[getQuestionCategory(item)] += 1
    }
    return counts
  }, [questionTypes])

  const filteredQuestionTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return questionTypes.filter((item) => {
      if (
        activeCategory !== "all" &&
        getQuestionCategory(item) !== activeCategory
      ) {
        return false
      }
      if (!q) return true
      return (
        item.nameBn.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        (item.label ? item.label.toLowerCase().includes(q) : false)
      )
    })
  }, [questionTypes, activeCategory, searchQuery])

  const { rows: estimateRows, totalQuestions, totalCredits } = useMemo(
    () => computeEstimate(questionTypes, calculatorCounts),
    [questionTypes, calculatorCounts]
  )

  const handleUpdateCount = (id: string, delta: number) => {
    setCalculatorCounts((prev) => {
      const current = prev[id] || 0
      const next = Math.max(0, current + delta)
      if (next === 0) {
        const updated = { ...prev }
        delete updated[id]
        return updated
      }
      return { ...prev, [id]: next }
    })
  }

  const handleResetCalculator = () => {
    setCalculatorCounts({})
  }

  return (
    <>
      {/* ── Desktop View (Hidden on mobile) ───────────────────────── */}
      <div className="hidden md:block w-full min-w-0">
        <DesktopResourcePricingView
          creditBalance={creditBalance}
          isBalanceLoading={isBalanceLoading}
          isPricingLoading={isPricingLoading}
          filteredQuestionTypes={filteredQuestionTypes}
          categoryCounts={categoryCounts}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          calculatorCounts={calculatorCounts}
          estimateRows={estimateRows}
          totalQuestions={totalQuestions}
          totalCredits={totalCredits}
          onUpdateCount={handleUpdateCount}
          onResetCalculator={handleResetCalculator}
          onOpenRechargeModal={() => setIsRechargeModalOpen(true)}
        />
      </div>

      {/* ── Mobile View (Hidden on desktop) ────────────────────────── */}
      <div className="md:hidden w-full min-w-0">
        <MobileResourcePricingView
          creditBalance={creditBalance}
          isBalanceLoading={isBalanceLoading}
          isPricingLoading={isPricingLoading}
          filteredQuestionTypes={filteredQuestionTypes}
          categoryCounts={categoryCounts}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          calculatorCounts={calculatorCounts}
          estimateRows={estimateRows}
          totalQuestions={totalQuestions}
          totalCredits={totalCredits}
          onUpdateCount={handleUpdateCount}
          onResetCalculator={handleResetCalculator}
          onOpenRechargeModal={() => setIsRechargeModalOpen(true)}
        />
      </div>

      {/* Credit Recharge Modal */}
      <CreditRechargeModal
        isOpen={isRechargeModalOpen}
        onClose={() => setIsRechargeModalOpen(false)}
        currentBalance={creditBalance}
      />
    </>
  )
}
