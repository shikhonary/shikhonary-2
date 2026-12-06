import type { Metadata } from "next"
import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { AdminSupportInboxView } from "@/modules/support/ui/admin-support-inbox-view"

export const metadata: Metadata = {
  title: "Support Desk | Admin",
  description: "Manage and reply to tenant support conversations in real time",
}

export default async function AdminSupportPage() {
  await requireModuleAccess(MODULE_KEYS.SUPPORT, "read")
  return <AdminSupportInboxView />
}
