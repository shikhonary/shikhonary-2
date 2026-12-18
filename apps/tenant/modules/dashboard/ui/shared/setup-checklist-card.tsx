"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, X, ArrowRight } from "lucide-react";
import {
  useTenant,
  useTenantRole,
} from "@/modules/layout/ui/components/tenant-provider";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { DashboardMetrics } from "./dashboard-types";

interface SetupChecklistCardProps {
  metrics: DashboardMetrics;
}

const DISMISS_KEY = "shikhonary_setup_checklist_dismissed_v1";

export const SetupChecklistCard: React.FC<SetupChecklistCardProps> = ({
  metrics,
}) => {
  const { tenant } = useTenant();
  const { canManageBranding, canManageMembers } = useTenantRole();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DISMISS_KEY);
      setDismissed(saved === "true");
    } catch {
      setDismissed(false);
    }
  }, []);

  const steps = [
    ...(canManageBranding
      ? [
          {
            id: "logo",
            label: "প্রতিষ্ঠানের লোগো ও প্রোফাইল সেটআপ",
            done: Boolean(tenant.logo),
            href: "/profile",
          },
        ]
      : []),
    {
      id: "paper",
      label: "প্রথম প্রশ্নপত্র তৈরি করুন",
      done: metrics.totalPapers > 0,
      href: "/question-papers/create",
    },
    ...(canManageMembers
      ? [
          {
            id: "team",
            label: "সহকর্মী শিক্ষক আমন্ত্রণ জানান",
            done: metrics.teamMemberCount > 1,
            href: "/team/invite",
          },
        ]
      : []),
    {
      id: "eval",
      label: "অনলাইন পরীক্ষা বা OMR চালু করুন",
      done: metrics.totalOnlineExams > 0 || metrics.totalOmrSessions > 0,
      href: "/online-exam",
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const allComplete = completedCount === steps.length;

  // Auto-hide once complete or dismissed — zero clutter for established tenants
  if (dismissed || allComplete || steps.length === 0) {
    return null;
  }

  const progressPct = Math.round((completedCount / steps.length) * 100);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "true");
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-sm font-bold text-foreground font-solaiman tracking-normal truncate">
            প্রতিষ্ঠান সেটআপ গাইড
          </h2>
          <span className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-xs font-bold font-solaiman tabular-nums shrink-0">
            {toBengaliDigits(completedCount)}/{toBengaliDigits(steps.length)} সম্পন্ন
          </span>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title="বন্ধ করুন"
          aria-label="সেটআপ গাইড বন্ধ করুন"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Slim progress bar */}
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${Math.max(progressPct, 6)}%` }}
        />
      </div>

      {/* Compact step list (2-col on md+, 1-col on mobile) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {steps.map((step) => (
          <Link
            key={step.id}
            href={step.href}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs md:text-sm font-solaiman tracking-normal transition-colors ${
              step.done
                ? "border-border/40 bg-muted/20 text-muted-foreground line-through"
                : "border-border/60 bg-background/60 hover:border-primary/40 hover:bg-muted/30 text-foreground font-medium"
            }`}
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              {step.done ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground/60 shrink-0" />
              )}
              <span className="truncate">{step.label}</span>
            </span>
            {!step.done && (
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            )}
          </Link>
        ))}
      </div>
    </section>
  );
};
