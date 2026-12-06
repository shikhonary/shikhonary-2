import "server-only"

import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@workspace/auth/server"
import { db } from "@workspace/db/main"
import { getUserRbacContext } from "@workspace/api"
import {
  hasModulePermission,
  type ActionKey,
  type ModuleKey,
} from "@workspace/utils"

/**
 * Server Component route guard for `apps/admin` pages.
 * Redirects to `/auth/sign-in` if unauthenticated, or `/no-access` if
 * the user lacks admin access or the required module permission.
 */
export async function requireModuleAccess(
  moduleKey: ModuleKey,
  action: ActionKey = "read",
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    redirect("/auth/sign-in")
  }

  const rbac = await getUserRbacContext(db, session.user.id)

  if (!rbac.isSuperAdmin && !rbac.hasAdminAccess) {
    redirect("/no-access")
  }

  if (!hasModulePermission(rbac.permissions, rbac.isSuperAdmin, moduleKey, action)) {
    redirect("/no-access")
  }

  return { session, rbac }
}
