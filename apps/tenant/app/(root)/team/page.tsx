import { Metadata } from "next"
import { TeamView } from "@/modules/team/ui/views/team-view"

export const metadata: Metadata = {
  title: "টিম ও শিক্ষক ব্যবস্থাপনা | শিখনারী পোর্টাল",
  description: "প্রতিষ্ঠানের শিক্ষক, কোঅর্ডিনেটর ও স্টাফদের দায়িত্ব বণ্টন ও এক্সেস পারমিশন নিয়ন্ত্রণ",
}

export default function TeamPage() {
  return <TeamView />
}
