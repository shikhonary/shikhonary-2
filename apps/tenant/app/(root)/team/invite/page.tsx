import { Metadata } from "next"
import { InviteMemberView } from "@/modules/team/ui/views/invite-member-view"

export const metadata: Metadata = {
  title: "নতুন শিক্ষক বা কর্মকর্তা আমন্ত্রণ | শিখনারী পোর্টাল",
  description: "প্রতিষ্ঠানের নির্দিষ্ট ভূমিকা ও দায়িত্ব নির্ধারণ করে অফিসিয়াল আমন্ত্রণ লিংক প্রেরণ",
}

export default function InviteMemberPage() {
  return <InviteMemberView />
}
