import type { Metadata } from "next"
import { AdminSupportInboxView } from "@/modules/support/ui/admin-support-inbox-view"

export const metadata: Metadata = {
  title: "Support Desk | Super Admin",
  description: "Manage and reply to tenant support conversations in real time",
}

export default function AdminSupportPage() {
  return <AdminSupportInboxView />
}
