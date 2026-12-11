"use client";

import React from "react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Button } from "@workspace/ui/components/button";
import { AlertTriangle, ArrowRight, Crown, Lock } from "lucide-react";

interface FooterBrandingUpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentPlanName?: string | null;
}

export const FooterBrandingUpgradeModal: React.FC<FooterBrandingUpgradeModalProps> = ({
  open,
  onOpenChange,
  currentPlanName,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="font-display sm:max-w-md p-0 overflow-hidden bg-card border-border">
        <DialogHeader className="p-4 sm:p-6 pb-3 border-b border-border/60 bg-amber-500/5 text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20 shadow-2xs">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold font-headline text-foreground leading-snug">
                ক্যাম্পাস প্যাক প্রয়োজন
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground font-body mt-0.5">
                ফুটার ব্র্যান্ডিং বন্ধ করতে ক্যাম্পাস সাবস্ক্রিপশন থাকতে হবে
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-4 sm:p-6 space-y-3.5 font-body text-xs sm:text-sm">
          {currentPlanName && (
            <div className="p-3 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground font-medium">বর্তমান প্ল্যান:</span>
              <span className="font-bold text-foreground font-headline text-xs">
                {currentPlanName}
              </span>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-900 dark:text-amber-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold font-headline text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>হোয়াইট-লেবেল সুবিধা (ক্যাম্পাস প্যাক)</span>
            </div>
            <p className="text-xs leading-relaxed opacity-90">
              প্রশ্নপত্র ও OMR শিটের নিচে থাকা{" "}
              <strong className="font-semibold">Generated via Shikhonary</strong>{" "}
              ফুটার ব্র্যান্ডিং রিমুভ বা বন্ধ করার সুবিধা শুধুমাত্র{" "}
              <strong className="font-semibold">ক্যাম্পাস প্যাক</strong> সাবস্ক্রিপশনে সক্রিয় থাকে।
            </p>
            <div className="flex items-start gap-1.5 pt-1 text-[11px] text-amber-700 dark:text-amber-300/90 font-medium">
              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>ক্যাম্পাস প্যাকে আপগ্রেড করলে আপনি যেকোনো প্রশ্নপত্রের ফুটার ব্র্যান্ডিং টগল করতে পারবেন।</span>
            </div>
          </div>
        </div>

        <DialogFooter className="p-4 sm:p-5 pt-3 border-t border-border bg-card flex flex-col sm:flex-row items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto h-9 px-4 text-xs font-bold font-headline rounded-xl cursor-pointer"
          >
            বন্ধ করুন
          </Button>
          <Button
            asChild
            className="w-full sm:w-auto h-9 px-4 text-xs font-bold font-headline rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs gap-1.5"
          >
            <Link href="/subscription" onClick={() => onOpenChange(false)}>
              <span>ক্যাম্পাস প্যাকে আপগ্রেড করুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
