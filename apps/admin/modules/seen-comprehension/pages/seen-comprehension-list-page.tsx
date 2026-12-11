import { Suspense } from "react"
import { SeenComprehensionListView } from "../components/seen-comprehension-list-view"

export function SeenComprehensionListPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">লোড হচ্ছে...</div>}>
      <SeenComprehensionListView />
    </Suspense>
  )
}
