"use client"

import React from "react"
import { Sparkles } from "lucide-react"
import type { BillingCycle } from "@/modules/subscription-plan/types"

interface BillingCycleToggleProps {
  value: BillingCycle
  onChange: (cycle: BillingCycle) => void
  className?: string
}

export const BillingCycleToggle: React.FC<BillingCycleToggleProps> = ({
  value,
  onChange,
  className = "",
}) => {
  return (
    <div
      className={`inline-flex items-center p-1 rounded-xl bg-muted/60 border border-border/70 ${className}`}
      role="tablist"
      aria-label="বিলিং সাইকেল"
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === "MONTHLY"}
        onClick={() => onChange("MONTHLY")}
        className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-normal transition-all cursor-pointer ${
          value === "MONTHLY"
            ? "bg-card text-foreground shadow-xs border border-border/60"
            : "text-muted-foreground hover:text-foreground border border-transparent"
        }`}
      >
        মাসিক
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={value === "YEARLY"}
        onClick={() => onChange("YEARLY")}
        className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-normal transition-all cursor-pointer inline-flex items-center gap-1.5 ${
          value === "YEARLY"
            ? "bg-card text-foreground shadow-xs border border-border/60"
            : "text-muted-foreground hover:text-foreground border border-transparent"
        }`}
      >
        <span>বার্ষিক</span>
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary">
          <Sparkles className="size-3" />
          <span>২০% সাশ্রয়</span>
        </span>
      </button>
    </div>
  )
}
