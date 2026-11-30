import { Metadata } from "next"
import { Suspense } from "react"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@workspace/auth/server"
import { db } from "@workspace/db/main"
import { TenantOnboardingView } from "@/modules/onboarding/ui/views/tenant-onboarding-view"

export const metadata: Metadata = {
  title: "প্রতিষ্ঠান নিবন্ধন | শিখনারী পোর্টাল",
  description: "আপনার শিক্ষা প্রতিষ্ঠান বা কোচিং সেন্টারের তথ্য নিবন্ধন করুন।",
}

export default async function OnboardingPage() {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })

  // If user is authenticated and already an active member/admin of a tenant, redirect straight to dashboard
  if (session?.user?.id) {
    // 1. Existing TenantMember
    const existingMembership = await db.tenantMember.findFirst({
      where: {
        userId: session.user.id,
        isActive: true,
        tenant: {
          isActive: true,
          isSuspended: false,
        },
      },
      select: { id: true },
    })

    if (existingMembership) {
      redirect("/")
    }

    // 2. Existing Tenant Owner
    const ownedTenant = await db.tenant.findFirst({
      where: {
        createdById: session.user.id,
        isActive: true,
        isSuspended: false,
      },
      select: { id: true },
    })

    if (ownedTenant) {
      redirect("/")
    }

    // 3. Super Admin
    const userWithRoles = await db.user.findUnique({
      where: { id: session.user.id },
      select: { roles: { select: { name: true } } },
    })
    const isSuperAdmin = Boolean(
      userWithRoles?.roles.some((r) => {
        const upper = r.name?.toUpperCase()
        return upper === "SUPER_ADMIN" || upper === "SUPERADMIN"
      })
    )
    if (isSuperAdmin) {
      redirect("/")
    }
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <TenantOnboardingView />
    </Suspense>
  )
}
