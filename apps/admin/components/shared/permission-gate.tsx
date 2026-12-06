"use client"

import * as React from "react"
import type { ActionKey, ModuleKey } from "@workspace/utils"
import { usePermissions } from "@/hooks/use-permissions"

export type ModuleAction = ActionKey

export interface PermissionGateProps {
  module: ModuleKey | string
  action?: ModuleAction
  children: React.ReactNode
  fallback?: React.ReactNode
}

/**
 * Declarative component that gates UI rendering using the shared RBAC evaluator.
 * Automatically allows access for SUPER_ADMIN and fails closed when permissions are absent.
 */
export function PermissionGate({
  module,
  action = "read",
  children,
  fallback = null,
}: PermissionGateProps) {
  const { isLoading, can } = usePermissions()

  if (isLoading) {
    return null
  }

  if (!can(module, action)) {
    return <>{fallback}</>
  }

  return <>{children}</>
}
