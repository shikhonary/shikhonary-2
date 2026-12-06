import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { FiscalYearListPage } from "@/modules/fiscal-year/pages/fiscal-year-list-page"

export default async function FiscalYearsPage() {
  await requireModuleAccess(MODULE_KEYS.FISCAL_YEAR, "read")
  const queryClient = getQueryClient()
  void queryClient.prefetchQuery(trpc.fiscalYear.list.queryOptions({ limit: 100 }))

  return (
    <HydrateClient>
      <FiscalYearListPage />
    </HydrateClient>
  )
}
