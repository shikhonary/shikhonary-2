import { Metadata } from "next"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { NotificationListView } from "@/modules/notification/ui/notification-list-view"

export const metadata: Metadata = {
  title: "বিজ্ঞপ্তি কেন্দ্র | শিখনারী পোর্টাল",
  description: "প্রতিষ্ঠানের সকল নোটিশ ও আপডেটসমূহ",
}

export default async function NotificationsPage() {
  const queryClient = getQueryClient()

  void queryClient.prefetchQuery(
    trpc.notification.list.queryOptions({ page: 1, limit: 15 })
  )

  return (
    <HydrateClient>
      <NotificationListView />
    </HydrateClient>
  )
}
