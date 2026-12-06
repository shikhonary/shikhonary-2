import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { RoleListPage } from "@/modules/role/pages/role-list-page"

export default async function RolesRoute() {
  await requireModuleAccess(MODULE_KEYS.ROLE, "read")

  const queryClient = getQueryClient()
  void queryClient.prefetchQuery(trpc.role.list.queryOptions({ limit: 20 }))

  return (
    <HydrateClient>
      <RoleListPage />
    </HydrateClient>
  )
}
