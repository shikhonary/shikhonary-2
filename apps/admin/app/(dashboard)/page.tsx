"use client"

import { MODULE_KEYS } from "@workspace/utils"
import { PermissionGate } from "@/components/shared/permission-gate"
import { StatsGrid } from "@/modules/dashboard/components/stats-grid"

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Shikhonary Educational SaaS Overview</h1>
        <p className="text-muted-foreground text-sm">
          Platform-wide metrics, educational institutions, subscriptions, and administrative tools.
        </p>
      </div>

      <PermissionGate
        module={MODULE_KEYS.DASHBOARD}
        action="read"
        fallback={
          <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 text-sm text-on-surface-variant">
            স্বাগতম! আপনার রোল অনুযায়ী অনুমোদিত মডিউলগুলো বাম পাশের মেনু থেকে ব্যবহার করুন।
          </div>
        }
      >
        <StatsGrid />
      </PermissionGate>
    </div>
  )
}
