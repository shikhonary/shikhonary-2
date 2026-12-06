import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { ModuleListView } from "@/modules/module/components/module-list-view"

export default async function ModulesPage() {
  await requireModuleAccess(MODULE_KEYS.MODULE, "read")

  const queryClient = getQueryClient()
  void queryClient.prefetchQuery(trpc.module.list.queryOptions({ limit: 100 }))
  void queryClient.prefetchQuery(trpc.module.stats.queryOptions())

  return (
    <HydrateClient>
      <ModuleListView />
    </HydrateClient>
  )
}
