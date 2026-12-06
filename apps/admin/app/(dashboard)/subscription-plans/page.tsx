import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { SubscriptionPlanListPage } from "@/modules/subscription-plan/pages/subscription-plan-list-page"

export default async function SubscriptionPlansPage() {
  await requireModuleAccess(MODULE_KEYS.SUBSCRIPTION_PLAN, "read")
  const queryClient = getQueryClient()
  void queryClient.prefetchQuery(trpc.subscriptionPlan.list.queryOptions({ limit: 50 }))

  return (
    <HydrateClient>
      <SubscriptionPlanListPage />
    </HydrateClient>
  )
}
