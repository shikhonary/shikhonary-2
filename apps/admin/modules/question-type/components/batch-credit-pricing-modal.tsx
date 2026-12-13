"use client"

import React, { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Coins, Loader2, Save, Search, AlertCircle } from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"
import { useQuestionTypesList, useBatchUpdateCreditCosts } from "../services/use-question-type"
import type { QuestionTypeItem } from "./question-type-table"

interface BatchCreditPricingModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function BatchCreditPricingModal({
  open,
  onOpenChange,
}: BatchCreditPricingModalProps) {
  const [search, setSearch] = useState("")
  // Local state for modified costs: id -> raw string input (supports decimals like 0.25, 0.5, 1.5)
  const [creditCosts, setCreditCosts] = useState<Record<string, string>>({})

  // Fetch all question types (large limit to list all)
  const { data, isLoading } = useQuestionTypesList({
    limit: 100,
    page: 1,
  })

  const batchMutation = useBatchUpdateCreditCosts()
  const items = data?.questionTypes ?? []

  // Initialize/reset local costs when data loads
  useEffect(() => {
    if (items.length > 0) {
      const initialMap: Record<string, string> = {}
      items.forEach((item) => {
        initialMap[item.id] = String(item.creditCost ?? 1)
      })
      setCreditCosts(initialMap)
    }
  }, [data])

  const filteredItems = items.filter(
    (item) =>
      item.nameEn.toLowerCase().includes(search.toLowerCase()) ||
      item.nameBn.toLowerCase().includes(search.toLowerCase()) ||
      (item.label && item.label.toLowerCase().includes(search.toLowerCase()))
  )

  const handleCostChange = (id: string, value: string) => {
    setCreditCosts((prev) => ({
      ...prev,
      [id]: value,
    }))
  }

  const handleSave = () => {
    const updates = items.map((item) => {
      const raw = creditCosts[item.id]
      const parsed = raw !== undefined ? parseFloat(raw) : (item.creditCost ?? 1)
      const normalized = Number.isFinite(parsed)
        ? Math.max(0, Math.round(parsed * 100) / 100)
        : (item.creditCost ?? 1)
      return {
        id: item.id,
        creditCost: normalized,
      }
    })

    batchMutation.mutate(
      { items: updates },
      {
        onSuccess: () => {
          onOpenChange(false)
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl p-0 overflow-hidden bg-card border-border shadow-2xl font-body">
        {/* Header */}
        <DialogHeader className="p-5 sm:p-6 pb-4 border-b border-border/60 bg-amber-500/5 text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/20 text-amber-600 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold font-headline text-foreground">
                রিসোর্স ক্রেডিট মূল্য নির্ধারণ
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                প্ল্যাটফর্মের সকল প্রশ্নের ধরনের একক ক্রেডিট খরচ দ্রুত সমন্বয় করুন।
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Search bar */}
        <div className="p-4 border-b border-border/60 bg-muted/20 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="প্রশ্নের ধরন খুঁজুন..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 rounded-xl bg-background border-border text-xs"
            />
          </div>
          <span className="text-xs text-muted-foreground font-medium shrink-0">
            মোট: {toBengaliDigits(String(filteredItems.length))}টি ধরন
          </span>
        </div>

        {/* Content Table */}
        <div className="max-h-[55vh] overflow-y-auto p-4 sm:p-6 space-y-2">
          {isLoading ? (
            <div className="p-12 text-center text-muted-foreground text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>প্রশ্নের ধরন লোড হচ্ছে...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground text-xs">
              কোনো মিল পাওয়া যায়নি।
            </div>
          ) : (
            <div className="divide-y divide-border/60 border border-border rounded-xl overflow-hidden">
              <div className="grid grid-cols-12 gap-3 p-3 bg-muted/50 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                <div className="col-span-6 sm:col-span-7">প্রশ্নের ধরন</div>
                <div className="col-span-2 text-center">নম্বর</div>
                <div className="col-span-4 sm:col-span-3 text-right">ক্রেডিট খরচ</div>
              </div>

              {filteredItems.map((item) => {
                const currentCost = creditCosts[item.id] ?? String(item.creditCost ?? 1)

                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-3 p-3 items-center hover:bg-muted/30 transition-colors text-xs"
                  >
                    <div className="col-span-6 sm:col-span-7 min-w-0">
                      <p className="font-bold text-foreground truncate">
                        {item.nameEn}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {item.nameBn} {item.label && `(${item.label})`}
                      </p>
                    </div>

                    <div className="col-span-2 text-center font-mono text-muted-foreground">
                      {item.mark}
                    </div>

                    <div className="col-span-4 sm:col-span-3 flex items-center justify-end gap-2">
                      <div className="relative w-24">
                        <Input
                          type="number"
                          min="0"
                          step="any"
                          value={currentCost}
                          onChange={(e) => handleCostChange(item.id, e.target.value)}
                          className="h-8 rounded-lg text-right pr-2 font-mono font-bold text-xs"
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        ক্রেডিট
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="p-4 sm:p-5 pt-3 border-t border-border bg-card flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>আপডেট করা ক্রেডিট খরচ সকল প্রতিষ্ঠানের জন্য তাৎক্ষণিকভাবে কার্যকর হবে।</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border-border text-xs w-full sm:w-auto"
            >
              বাতিল
            </Button>
            <Button
              size="sm"
              disabled={batchMutation.isPending || isLoading}
              onClick={handleSave}
              className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 w-full sm:w-auto shadow-xs"
            >
              {batchMutation.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>সংরক্ষণ হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>সব পরিবর্তন সংরক্ষণ করুন</span>
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
