import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { AcademicClassListPage } from "@/modules/academic-class/pages/academic-class-list-page"

export default async function AcademicClassesPage() {
  await requireModuleAccess(MODULE_KEYS.ACADEMIC_CLASS, "read")
  const queryClient = getQueryClient()

  // Prefetch academic classes list, stats, and academic years for filters
  void queryClient.prefetchQuery(trpc.academicClass.list.queryOptions({ limit: 10 }))
  void queryClient.prefetchQuery(trpc.academicClass.stats.queryOptions({}))
  void queryClient.prefetchQuery(trpc.academicYear.list.queryOptions({ limit: 100 }))

  return (
    <HydrateClient>
      <AcademicClassListPage />
    </HydrateClient>
  )
}
