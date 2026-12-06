"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowLeft, CheckSquare, Loader2, Save, Search, Shield, Sparkles } from "lucide-react"
import { MODULE_KEYS } from "@workspace/utils"
import { usePermissions } from "@/hooks/use-permissions"
import { useRolePermissions, useUpdateRolePermissions } from "../services/use-role"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Badge } from "@workspace/ui/components/badge"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { toast } from "@workspace/ui/components/sonner"

type MatrixRow = {
  moduleId: string
  moduleKey: string
  moduleName: string
  moduleNameEn: string | null
  group: string
  description: string | null
  canCreate: boolean
  canRead: boolean
  canUpdate: boolean
  canDelete: boolean
  canManage: boolean
}

type PermFlag = "canRead" | "canCreate" | "canUpdate" | "canDelete" | "canManage"

interface RolePermissionsViewProps {
  roleId: string
}

export function RolePermissionsView({ roleId }: RolePermissionsViewProps) {
  const { data, isLoading, isError } = useRolePermissions(roleId)
  const updateMutation = useUpdateRolePermissions()
  const { can } = usePermissions()

  const canManageRoles = can(MODULE_KEYS.ROLE, "manage")
  const [rows, setRows] = useState<MatrixRow[]>([])
  const [search, setSearch] = useState("")
  const [selectedGroup, setSelectedGroup] = useState<string>("ALL")
  const [isDirty, setIsDirty] = useState(false)

  useEffect(() => {
    if (data?.matrix) {
      setRows(data.matrix)
      setIsDirty(false)
    }
  }, [data?.matrix])

  const groups = useMemo(() => {
    const set = new Set(rows.map((r) => r.group))
    return ["ALL", ...Array.from(set)]
  }, [rows])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((row) => {
      if (selectedGroup !== "ALL" && row.group !== selectedGroup) return false
      if (!q) return true
      return (
        row.moduleName.toLowerCase().includes(q) ||
        (row.moduleNameEn?.toLowerCase().includes(q) ?? false) ||
        row.moduleKey.toLowerCase().includes(q) ||
        row.group.toLowerCase().includes(q)
      )
    })
  }, [rows, search, selectedGroup])

  const groupedRows = useMemo(() => {
    const map = new Map<string, MatrixRow[]>()
    for (const row of filteredRows) {
      const list = map.get(row.group) ?? []
      list.push(row)
      map.set(row.group, list)
    }
    return Array.from(map.entries())
  }, [filteredRows])

  const toggleFlag = (moduleId: string, flag: PermFlag, checked: boolean) => {
    if (!canManageRoles) return
    setIsDirty(true)
    setRows((prev) =>
      prev.map((row) => {
        if (row.moduleId !== moduleId) return row

        if (flag === "canManage") {
          return {
            ...row,
            canManage: checked,
            canCreate: checked ? true : row.canCreate,
            canRead: checked ? true : row.canRead,
            canUpdate: checked ? true : row.canUpdate,
            canDelete: checked ? true : row.canDelete,
          }
        }

        if (flag === "canRead" && !checked) {
          return {
            ...row,
            canRead: false,
            canCreate: false,
            canUpdate: false,
            canDelete: false,
            canManage: false,
          }
        }

        const next = { ...row, [flag]: checked }
        if (checked && flag !== "canRead") {
          next.canRead = true
        }
        if (!checked) {
          next.canManage = false
        }
        return next
      }),
    )
  }

  const toggleGroupAll = (groupName: string, enable: boolean) => {
    if (!canManageRoles) return
    setIsDirty(true)
    setRows((prev) =>
      prev.map((row) => {
        if (row.group !== groupName) return row
        return {
          ...row,
          canRead: enable,
          canCreate: enable,
          canUpdate: enable,
          canDelete: enable,
          canManage: enable,
        }
      }),
    )
  }

  const handleSave = async () => {
    if (!canManageRoles) return
    try {
      await updateMutation.mutateAsync({
        roleId,
        permissions: rows.map((r) => ({
          moduleId: r.moduleId,
          canCreate: r.canCreate,
          canRead: r.canRead,
          canUpdate: r.canUpdate,
          canDelete: r.canDelete,
          canManage: r.canManage,
        })),
      })
      toast.success("পারমিশন ম্যাট্রিক্স সফলভাবে সংরক্ষণ করা হয়েছে।")
      setIsDirty(false)
    } catch (err: any) {
      toast.error(err?.message || "পারমিশন সংরক্ষণ করতে সমস্যা হয়েছে।")
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-16 text-on-surface-variant">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 font-body-md text-sm">Loading role permissions matrix...</span>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-error/30 bg-error-container/20 p-8 text-center text-error">
        <p className="font-semibold">Failed to load permissions matrix.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/roles">Back to Roles</Link>
        </Button>
      </div>
    )
  }

  const { role } = data
  const isSuperAdminRole = role.code === "SUPER_ADMIN"

  return (
    <div className="w-full space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <Link
            href="/roles"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Roles</span>
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-headline-md text-2xl sm:text-3xl font-extrabold text-primary">
              {role.name} — Permissions Matrix
            </h1>
            <Badge variant="outline" className="font-mono text-xs">
              {role.code}
            </Badge>
            {role.isAdminAccess && (
              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs">
                Admin Portal Access
              </Badge>
            )}
          </div>
          <p className="text-sm text-on-surface-variant">
            {role.description || "Configure module-level Create, Read, Update, Delete, and Manage capabilities."}
          </p>
        </div>

        {!isSuperAdminRole && canManageRoles && (
          <Button
            onClick={handleSave}
            disabled={!isDirty || updateMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-white hover:bg-primary/90 cursor-pointer h-auto disabled:opacity-50"
          >
            {updateMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Save Permissions</span>
          </Button>
        )}
      </div>

      {isSuperAdminRole ? (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6 flex items-start gap-4">
          <Sparkles className="h-6 w-6 text-primary shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-base text-on-surface">
              Unrestricted System Super Admin Role
            </h3>
            <p className="text-sm text-on-surface-variant mt-1">
              The <code className="font-mono font-semibold">SUPER_ADMIN</code> role automatically bypasses module restrictions and has full permissions across all existing and future modules.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between rounded-2xl border border-outline-variant bg-surface-container-lowest p-4">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search modules by name or key..."
                className="pl-9 h-9 rounded-lg border-outline-variant bg-white text-sm"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {groups.map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setSelectedGroup(grp)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedGroup === grp
                      ? "bg-primary text-white"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>
          </div>

          {/* Matrix Groups */}
          <div className="space-y-6">
            {groupedRows.map(([groupName, groupItems]) => {
              const allGroupManaged = groupItems.every((r) => r.canManage)
              return (
                <div
                  key={groupName}
                  className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-xs"
                >
                  <div className="flex items-center justify-between bg-surface-container-low px-5 py-3.5 border-b border-outline-variant">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-primary" />
                      <h2 className="font-headline-md text-sm font-bold uppercase tracking-wider text-on-surface">
                        {groupName}
                      </h2>
                      <Badge variant="outline" className="text-[10px]">
                        {groupItems.length}
                      </Badge>
                    </div>
                    {canManageRoles && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleGroupAll(groupName, !allGroupManaged)}
                        className="text-xs font-semibold text-primary hover:bg-primary/10 h-8 cursor-pointer gap-1.5"
                      >
                        <CheckSquare className="h-3.5 w-3.5" />
                        <span>{allGroupManaged ? "Clear Group" : "Grant Full Group"}</span>
                      </Button>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-outline-variant/50 bg-surface-container-low/50 text-[11px] uppercase tracking-wider text-outline">
                        <tr>
                          <th className="py-3 px-5 font-semibold">Module</th>
                          <th className="py-3 px-3 text-center font-semibold w-24">Read</th>
                          <th className="py-3 px-3 text-center font-semibold w-24">Create</th>
                          <th className="py-3 px-3 text-center font-semibold w-24">Update</th>
                          <th className="py-3 px-3 text-center font-semibold w-24">Delete</th>
                          <th className="py-3 px-3 text-center font-semibold w-28">Manage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant/30">
                        {groupItems.map((row) => (
                          <tr
                            key={row.moduleId}
                            className="hover:bg-surface-container-low/40 transition-colors"
                          >
                            <td className="py-3.5 px-5">
                              <div className="flex flex-col">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-semibold text-on-surface">
                                    {row.moduleNameEn || row.moduleName}
                                  </span>
                                  {row.moduleNameEn && (
                                    <span className="text-xs text-on-surface-variant">
                                      ({row.moduleName})
                                    </span>
                                  )}
                                  <Badge variant="outline" className="font-mono text-[10px]">
                                    {row.moduleKey}
                                  </Badge>
                                </div>
                                {row.description && (
                                  <p className="text-xs text-outline mt-0.5 line-clamp-1">
                                    {row.description}
                                  </p>
                                )}
                              </div>
                            </td>

                            {(
                              ["canRead", "canCreate", "canUpdate", "canDelete", "canManage"] as PermFlag[]
                            ).map((flag) => (
                              <td key={flag} className="py-3.5 px-3 text-center">
                                <div className="flex justify-center">
                                  <Checkbox
                                    checked={row[flag]}
                                    disabled={!canManageRoles || updateMutation.isPending}
                                    onCheckedChange={(checked) =>
                                      toggleFlag(row.moduleId, flag, checked === true)
                                    }
                                    className="h-4 w-4 cursor-pointer"
                                  />
                                </div>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
