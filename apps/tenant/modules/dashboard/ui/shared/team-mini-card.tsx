"use client";

import React from "react";
import Link from "next/link";
import { Users, UserPlus, Share2 } from "lucide-react";
import { useTenantRole } from "@/modules/layout/ui/components/tenant-provider";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";

interface TeamMiniCardProps {
  memberCount: number;
}

export const TeamMiniCard: React.FC<TeamMiniCardProps> = ({ memberCount }) => {
  const { canManageMembers, canManageBilling } = useTenantRole();

  if (!canManageMembers) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Users className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground font-solaiman tracking-normal">
              টিম ও শিক্ষক
            </h3>
            <p className="text-xs text-muted-foreground font-body tracking-normal">
              সক্রিয় সদস্য: {toBengaliDigits(memberCount)} জন
            </p>
          </div>
        </div>

        <Link
          href="/team"
          className="text-xs font-bold text-primary hover:underline font-solaiman tracking-normal shrink-0"
        >
          তালিকা
        </Link>
      </div>

      <div className={`grid gap-2 ${canManageBilling ? "grid-cols-2" : "grid-cols-1"}`}>
        <Link
          href="/team/invite"
          className="inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-xl border border-border bg-background hover:bg-muted/60 text-foreground text-xs font-bold font-solaiman tracking-normal px-3 transition-colors"
        >
          <UserPlus className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>শিক্ষক আমন্ত্রণ</span>
        </Link>

        {canManageBilling && (
          <Link
            href="/refer"
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-xl border border-border bg-background hover:bg-muted/60 text-foreground text-xs font-bold font-solaiman tracking-normal px-3 transition-colors"
          >
            <Share2 className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            <span>রেফার বোনাস</span>
          </Link>
        )}
      </div>
    </section>
  );
};
