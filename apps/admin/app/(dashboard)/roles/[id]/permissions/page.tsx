import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { RolePermissionsView } from "@/modules/role/components/role-permissions-view"

interface RolePermissionsPageProps {
  params: Promise<{ id: string }>
}

export default async function RolePermissionsPage({ params }: RolePermissionsPageProps) {
  await requireModuleAccess(MODULE_KEYS.ROLE, "read")
  const { id } = await params
  const queryClient = getQueryClient()

  try {
    await queryClient.prefetchQuery(trpc.role.permissions.queryOptions({ id }))
  } catch {
    // Handled on client
  }

  return (
    <HydrateClient>
      <RolePermissionsView roleId={id} />
    </HydrateClient>
  )
}
