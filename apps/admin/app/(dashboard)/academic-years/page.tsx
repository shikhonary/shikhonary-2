import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { AcademicYearListPage } from "@/modules/academic-year/pages/academic-year-list-page"

export default async function AcademicYearsPage() {
  await requireModuleAccess(MODULE_KEYS.ACADEMIC_YEAR, "read")
  const queryClient = getQueryClient()
  void queryClient.prefetchQuery(trpc.academicYear.list.queryOptions({ limit: 10 }))
  void queryClient.prefetchQuery(trpc.academicYear.stats.queryOptions())

  return (
    <HydrateClient>
      <AcademicYearListPage />
    </HydrateClient>
  )
}
