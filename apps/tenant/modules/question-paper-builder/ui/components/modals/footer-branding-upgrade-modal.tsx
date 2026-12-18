"use client"

import React from "react"
import Link from "next/link"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { ArrowRight, Crown, Lock } from "lucide-react"

interface FooterBrandingUpgradeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentPlanName?: string | null
}

export const FooterBrandingUpgradeModal: React.FC<
  FooterBrandingUpgradeModalProps
> = ({ open, onOpenChange, currentPlanName }) => {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      tone="warning"
      icon={<Crown className="size-4.5" />}
      title="ক্যাম্পাস প্যাক প্রয়োজন"
      description="ফুটার ব্র্যান্ডিং বন্ধ করতে ক্যাম্পাস সাবস্ক্রিপশন থাকতে হবে"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বন্ধ করুন
          </Button>
          <Button
            asChild
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Link href="/subscription" onClick={() => onOpenChange(false)}>
              <span>ক্যাম্পাস প্যাকে আপগ্রেড</span>
              <ArrowRight className="size-3.5 ml-1.5" />
            </Link>
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        {currentPlanName && (
          <div className="flex items-center justify-between text-xs pb-3 border-b border-border/60">
            <span className="text-muted-foreground">বর্তমান প্ল্যান</span>
            <strong className="text-foreground font-semibold">
              {currentPlanName}
            </strong>
          </div>
        )}

        <p className="text-xs leading-relaxed text-muted-foreground">
          প্রশ্নপত্র ও OMR শিটের নিচে থাকা{" "}
          <strong className="text-foreground">Generated via Shikhonary</strong>{" "}
          ফুটার ব্র্যান্ডিং বন্ধ করার সুবিধা শুধুমাত্র{" "}
          <strong className="text-foreground">ক্যাম্পাস প্যাক</strong>{" "}
          সাবস্ক্রিপশনে সক্রিয় থাকে।
        </p>

        <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
          <Lock className="size-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            ক্যাম্পাস প্যাকে আপগ্রেড করলে যেকোনো প্রশ্নপত্রের ফুটার ব্র্যান্ডিং
            নিয়ন্ত্রণ করতে পারবেন।
          </p>
        </div>
      </div>
    </ModalShell>
  )
}
