"use client"

import { useMemo, useState } from "react"
import { MODULE_KEYS, SYSTEM_MODULE_CATALOG } from "@workspace/utils"
import { PermissionGate } from "@/components/shared/permission-gate"
import { usePermissions } from "@/hooks/use-permissions"
import {
  useDeleteModule,
  useModuleStats,
  useModulesList,
  useSyncModuleCatalog,
  useToggleModuleActive,
} from "../services/use-module"
import { CreateModuleModal } from "./create-module-modal"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Badge } from "@workspace/ui/components/badge"
import { Switch } from "@workspace/ui/components/switch"
import { toast } from "@workspace/ui/components/sonner"
import { Boxes, Loader2, Plus, RefreshCw, Search, Trash } from "lucide-react"

const SYSTEM_KEYS = new Set<string>(SYSTEM_MODULE_CATALOG.map((m) => m.key))

export function ModuleListView() {
  const [search, setSearch] = useState("")
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const { can } = usePermissions()
  const { data, isLoading, isError } = useModulesList({ limit: 100 })
  const { data: stats } = useModuleStats()
  const syncMutation = useSyncModuleCatalog()
  const toggleMutation = useToggleModuleActive()
  const deleteMutation = useDeleteModule()

  const canUpdate = can(MODULE_KEYS.MODULE, "update")

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = data?.modules ?? []
    if (!q) return list
    return list.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.nameEn?.toLowerCase().includes(q) ?? false) ||
        m.key.toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q),
    )
  }, [data?.modules, search])

  const handleSync = async () => {
    try {
      const res = await syncMutation.mutateAsync()
      toast.success(`ক্যাটালগ সিঙ্ক সম্পন্ন: ${res.created}টি নতুন, ${res.updated}টি আপডেট হয়েছে।`)
    } catch (err: any) {
      toast.error(err?.message || "ক্যাটালগ সিঙ্ক ব্যর্থ হয়েছে।")
    }
  }

  const handleToggle = async (id: string, nextVal: boolean) => {
    try {
      await toggleMutation.mutateAsync({ id, isActive: nextVal })
      toast.success("মডিউলের অবস্থা আপডেট করা হয়েছে।")
    } catch (err: any) {
      toast.error(err?.message || "আপডেট ব্যর্থ হয়েছে।")
    }
  }

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteMutation.mutateAsync({ id })
      toast.success(`"${name}" মডিউল মুছে ফেলা হয়েছে।`)
    } catch (err: any) {
      toast.error(err?.message || "মুছে ফেলা সম্ভব হয়নি।")
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="mb-1 font-headline-md text-2xl sm:text-3xl font-extrabold text-primary md:text-4xl">
            System Modules
          </h2>
          <p className="max-w-2xl font-body-md text-xs sm:text-sm md:text-base text-on-surface-variant">
            Manage registered RBAC modules, toggle global availability, and sync system catalog definitions.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <PermissionGate module={MODULE_KEYS.MODULE} action="manage">
            <Button
              variant="outline"
              onClick={handleSync}
              disabled={syncMutation.isPending}
              className="gap-2 rounded-xl border-outline-variant bg-white hover:bg-surface-container-low cursor-pointer"
            >
              {syncMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              <span>Sync System Catalog</span>
            </Button>
          </PermissionGate>

          <PermissionGate module={MODULE_KEYS.MODULE} action="create">
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="gap-2 rounded-xl bg-primary px-5 py-2.5 font-bold text-white hover:bg-primary/90 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Module</span>
            </Button>
          </PermissionGate>
        </div>
      </section>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
            <p className="text-xs text-outline uppercase font-semibold">Total Modules</p>
            <p className="text-2xl font-extrabold text-on-surface mt-1">{stats.total}</p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
            <p className="text-xs text-outline uppercase font-semibold">Active</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">{stats.active}</p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
            <p className="text-xs text-outline uppercase font-semibold">Inactive</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.inactive}</p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
            <p className="text-xs text-outline uppercase font-semibold">Groups</p>
            <p className="text-2xl font-extrabold text-primary mt-1">{stats.groupCount}</p>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-4">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by module key, name, or group..."
            className="pl-9 bg-white"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-xs">
        {isLoading ? (
          <div className="flex items-center justify-center p-12 text-on-surface-variant">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-3 text-sm">Loading system modules...</span>
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-error">Failed to load modules.</div>
        ) : filteredModules.length === 0 ? (
          <div className="p-12 text-center">
            <Boxes className="mx-auto h-10 w-10 text-outline" />
            <p className="mt-2 font-semibold text-on-surface">No modules found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] uppercase tracking-wider text-outline">
                <tr>
                  <th className="py-3.5 px-5 font-semibold">Module</th>
                  <th className="py-3.5 px-4 font-semibold">Group</th>
                  <th className="py-3.5 px-4 font-semibold text-center">Roles</th>
                  <th className="py-3.5 px-4 font-semibold text-center">Active</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {filteredModules.map((mod) => {
                  const isSystem = SYSTEM_KEYS.has(mod.key)
                  return (
                    <tr key={mod.id} className="hover:bg-surface-container-low/40">
                      <td className="py-3.5 px-5">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-on-surface">
                              {mod.nameEn || mod.name}
                            </span>
                            {mod.nameEn && (
                              <span className="text-xs text-on-surface-variant">
                                ({mod.name})
                              </span>
                            )}
                            <Badge variant="outline" className="font-mono text-[10px]">
                              {mod.key}
                            </Badge>
                            {isSystem && (
                              <Badge variant="secondary" className="text-[10px]">
                                Catalog
                              </Badge>
                            )}
                          </div>
                          {mod.description && (
                            <p className="text-xs text-outline mt-0.5 line-clamp-1">
                              {mod.description}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs font-medium text-on-surface-variant">
                        {mod.group}
                      </td>

                      <td className="py-3.5 px-4 text-center text-xs font-semibold">
                        {mod._count?.permissions ?? 0}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Switch
                          checked={mod.isActive}
                          disabled={!canUpdate || toggleMutation.isPending}
                          onCheckedChange={(checked) => handleToggle(mod.id, checked)}
                        />
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        {!isSystem && (
                          <PermissionGate module={MODULE_KEYS.MODULE} action="delete">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={deleteMutation.isPending}
                              onClick={() => handleDelete(mod.id, mod.name)}
                              className="text-error hover:bg-error-container/20"
                              title="Delete custom module"
                            >
                              <Trash className="h-4 w-4" />
                            </Button>
                          </PermissionGate>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateModuleModal open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </div>
  )
}
