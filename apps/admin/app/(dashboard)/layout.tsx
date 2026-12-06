import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@workspace/auth/server"
import { db } from "@workspace/db/main"
import { getUserRbacContext } from "@workspace/api"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { AdminShell } from "@/components/layout"

/**
 * Dashboard layout — Server Component RBAC gate.
 *
 * Allows access to SUPER_ADMIN or any role with `isAdminAccess = true` or
 * active module permissions, and prefetches `trpc.user.me` into HydrateClient
 * so client navigation and `<PermissionGate>` render with zero flicker.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session) {
    redirect("/auth/sign-in")
  }

  const rbac = await getUserRbacContext(db, session.user.id)

  if (!rbac.isSuperAdmin && !rbac.hasAdminAccess) {
    redirect("/no-access")
  }

  const queryClient = getQueryClient()
  try {
    await queryClient.prefetchQuery(trpc.user.me.queryOptions())
  } catch {
    // Non-fatal fallback: client will fetch on mount if prefetch fails
  }

  return (
    <HydrateClient>
      <AdminShell>{children}</AdminShell>
    </HydrateClient>
  )
}
