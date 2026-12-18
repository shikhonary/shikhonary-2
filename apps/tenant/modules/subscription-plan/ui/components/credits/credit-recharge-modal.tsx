"use client"

import React, { useState } from "react"
import {
  Coins,
  Sparkles,
  Zap,
  Check,
  CreditCard,
  Lock,
  Loader2,
  X,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@workspace/ui/components/dialog"
import { toBengaliDigits, formatBengaliPrice } from "@/modules/subscription-plan/utils"
import {
  useCreditPacks,
  usePurchaseCreditPack,
} from "@/modules/subscription-plan/services/use-subscription"

interface CreditRechargeModalProps {
  isOpen: boolean
  onClose: () => void
  currentBalance?: number
  initialPackId?: string | null
}

export const CreditRechargeModal: React.FC<CreditRechargeModalProps> = ({
  isOpen,
  onClose,
  currentBalance = 0,
  initialPackId,
}) => {
  const { data: packs, isLoading: isPacksLoading } = useCreditPacks()
  const { mutateAsync: purchasePack, isPending: isPurchasing } =
    usePurchaseCreditPack()

  const [selectedPackId, setSelectedPackId] = useState<string>("pack_standard")
  const [paymentMethod, setPaymentMethod] = useState<"BKASH" | "NAGAD" | "ROCKET" | "CARD">("BKASH")

  React.useEffect(() => {
    if (initialPackId) {
      setSelectedPackId(initialPackId)
    }
  }, [initialPackId, isOpen])

  const selectedPack = packs?.find((p: any) => p.id === selectedPackId)

  const handleConfirmPurchase = async () => {
    if (!selectedPackId) return
    try {
      await purchasePack({
        packId: selectedPackId,
        paymentMethod,
      })
      onClose()
    } catch {
      // Error handled in hook toast
    }
  }

  const paymentMethods = [
    { id: "BKASH" as const, name: "বিকাশ", color: "bg-[#E2136E]/10 text-[#E2136E] border-[#E2136E]/30" },
    { id: "NAGAD" as const, name: "নগদ", color: "bg-[#F7941D]/10 text-[#F7941D] border-[#F7941D]/30" },
    { id: "ROCKET" as const, name: "রকেট", color: "bg-[#8C3494]/10 text-[#8C3494] border-[#8C3494]/30" },
    { id: "CARD" as const, name: "কার্ড / নেট ব্যাংকিং", color: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/30" },
  ]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-[calc(100vw-1.25rem)] sm:max-w-xl max-h-[88dvh] p-0 gap-0 rounded-2xl bg-card border border-border/70 text-foreground overflow-hidden shadow-xl flex flex-col">
        <DialogHeader className="px-4 py-3 sm:px-5 sm:py-4 border-b border-border/60 bg-muted/20 text-left space-y-0 shrink-0">
          <div className="flex items-start gap-3 pr-6">
            <div className="size-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0 mt-0.5">
              <Coins className="size-4.5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <DialogTitle className="text-base font-bold text-foreground tracking-normal leading-snug">
                AI ও প্রশ্ন ক্রেডিট রিচার্জ
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                প্রশ্নপত্র তৈরি ও AI অ্যাসিস্ট্যান্টের জন্য অতিরিক্ত ক্রেডিট যোগ করুন
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-4 py-3 sm:px-5 sm:py-4 space-y-3 sm:space-y-4 overflow-y-auto flex-1 min-h-0">
        {/* Current Balance Bar */}
        <div className="pb-3 border-b border-border/60 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              বর্তমান অবশিষ্ট ব্যালেন্স
            </span>
            <span className="text-sm font-bold text-foreground tabular-nums flex items-center gap-1.5">
              <Coins className="size-4 text-amber-500" />
              {toBengaliDigits(currentBalance)} ক্রেডিট
            </span>
          </div>
          <p className="text-xs text-primary flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 shrink-0" />
            <span>ক্রয়কৃত ক্রেডিটের কোনো মেয়াদ নেই — সক্রিয় প্ল্যানে যেকোনো সময় ব্যবহারযোগ্য</span>
          </p>
        </div>

        {/* Credit Packs Grid */}
        <div className="space-y-3 pt-1">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            রিচার্জ প্যাক নির্বাচন করুন
          </p>

          {isPacksLoading ? (
            <div className="space-y-2.5 py-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-muted/40 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {packs?.map((pack: any) => {
                const isSelected = selectedPackId === pack.id

                return (
                  <div
                    key={pack.id}
                    onClick={() => setSelectedPackId(pack.id)}
                    className={`relative p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between select-none ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-500/5 shadow-md ring-2 ring-indigo-500/20"
                        : "border-border/60 hover:border-border hover:bg-muted/30"
                    }`}
                  >
                    {pack.badge && (
                      <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-linear-to-r from-amber-500 to-amber-600 text-white text-[10px] font-bold shadow-xs">
                        {pack.badge}
                      </span>
                    )}

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold font-headline text-foreground">
                          {pack.displayName}
                        </h4>
                        {isSelected && (
                          <div className="w-4.5 h-4.5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] text-muted-foreground font-body line-clamp-1">
                        {pack.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-border/40 mt-3 flex items-baseline justify-between">
                      <div>
                        <span
                          className="text-lg font-extrabold font-solaiman text-foreground tracking-tight"
                          style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
                        >
                          {toBengaliDigits(pack.totalCredits)}
                        </span>
                        <span className="text-[11px] font-medium text-muted-foreground ml-1">
                          ক্রেডিট
                        </span>
                      </div>

                      <span
                        className="text-base font-bold text-indigo-600 dark:text-indigo-400 font-solaiman"
                        style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
                      >
                        {formatBengaliPrice(pack.priceBDT)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Payment Methods Selector */}
        <div className="space-y-2 pt-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            পেমেন্ট মাধ্যম বেছে নিন
          </p>
          <div className="grid grid-cols-4 gap-2">
            {paymentMethods.map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id)}
                className={`py-2 px-1 rounded-xl border text-xs font-bold font-headline transition-all text-center cursor-pointer ${
                  paymentMethod === pm.id
                    ? `${pm.color} ring-2 ring-indigo-500/40 shadow-xs font-extrabold`
                    : "border-border/60 hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                {pm.name}
              </button>
            ))}
          </div>
        </div>

        {/* Security & Action Row */}
        </div>
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-t border-border/60 bg-muted/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5 text-primary" />
            <span>তাৎক্ষণিকভাবে ক্রেডিট সক্রিয় হবে</span>
          </div>

          <div className="flex items-center gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPurchasing}
              className="rounded-xl h-9 px-4 text-xs font-semibold cursor-pointer"
            >
              বাতিল
            </Button>
            <Button
              type="button"
              onClick={handleConfirmPurchase}
              disabled={isPurchasing || !selectedPack}
              className="rounded-xl h-9 px-4 text-xs font-semibold cursor-pointer"
            >
              {isPurchasing ? (
                <>
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  <span>প্রসেসিং হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Zap className="size-3.5 mr-1.5" />
                  <span>
                    {formatBengaliPrice(selectedPack?.priceBDT || 0)} পরিশোধ করুন
                  </span>
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
