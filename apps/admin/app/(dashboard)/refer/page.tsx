import type { Metadata } from "next"
import { AdminReferralView } from "@/modules/refer/components/admin-referral-view"

export const metadata: Metadata = {
  title: "রেফারেল ও গ্রোথ সেন্টার | শিখনারী অ্যাডমিন",
  description: "প্ল্যাটফর্ম রেফারেল প্রোগ্রাম এবং সোশ্যাল মিডিয়া শেয়ারিং হাব",
}

export default function AdminReferPage() {
  return <AdminReferralView />
}
