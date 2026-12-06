import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { TenantsView } from "@/modules/tenant/ui/views/tenants-view"

export default async function TenantsPage() {
  await requireModuleAccess(MODULE_KEYS.TENANT, "read")
  const queryClient = getQueryClient()

  void queryClient.prefetchQuery(trpc.tenant.list.queryOptions({ limit: 10 }))
  void queryClient.prefetchQuery(trpc.tenant.stats.queryOptions())

  return (
    <HydrateClient>
      <TenantsView />
    </HydrateClient>
  )
}
