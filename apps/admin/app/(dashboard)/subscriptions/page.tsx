import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { SubscriptionListView } from "@/modules/subscription/components/subscription-list-view"

export default async function SubscriptionsPage() {
  await requireModuleAccess(MODULE_KEYS.SUBSCRIPTION, "read")
  return <SubscriptionListView />
}
