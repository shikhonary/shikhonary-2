"use client"

import { useCallback } from "react"
import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import {
  hasModulePermission,
  type ActionKey,
  type ModuleKey,
  type UserPermissionSummary,
} from "@workspace/utils"

/**
 * Shared client RBAC permissions hook.
 * Uses `@workspace/utils`'s `hasModulePermission` identically to the backend tRPC middleware.
 */
export function usePermissions() {
  const { data: me, isLoading, isError, refetch } = useQuery({
    ...trpc.user.me.queryOptions(),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const roles = me?.roles ?? []
  const permissions: UserPermissionSummary[] =
    (me as { permissions?: UserPermissionSummary[] } | undefined)?.permissions ?? []

  const isSuperAdmin =
    Boolean((me as { isSuperAdmin?: boolean } | undefined)?.isSuperAdmin) ||
    roles.some(
      (r) =>
        (r as { code?: string }).code?.toUpperCase() === "SUPER_ADMIN" ||
        r.name?.toUpperCase() === "SUPER_ADMIN",
    )

  const hasAdminAccess =
    isSuperAdmin ||
    Boolean((me as { hasAdminAccess?: boolean } | undefined)?.hasAdminAccess) ||
    roles.some((r) => Boolean((r as { isAdminAccess?: boolean }).isAdminAccess))

  const can = useCallback(
    (moduleKey: ModuleKey | string | undefined, action: ActionKey = "read") => {
      if (!moduleKey) return true
      return hasModulePermission(permissions, isSuperAdmin, moduleKey, action)
    },
    [permissions, isSuperAdmin],
  )

  const canAny = useCallback(
    (requirements: ReadonlyArray<{ module: ModuleKey | string; action?: ActionKey }>) =>
      requirements.some((req) =>
        hasModulePermission(permissions, isSuperAdmin, req.module, req.action ?? "read"),
      ),
    [permissions, isSuperAdmin],
  )

  return {
    me,
    roles,
    permissions,
    isSuperAdmin,
    hasAdminAccess,
    isLoading,
    isError,
    refetch,
    can,
    canAny,
  }
}
