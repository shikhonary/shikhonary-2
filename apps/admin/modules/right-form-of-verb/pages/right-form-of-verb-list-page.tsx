import { Suspense } from "react"
import { RightFormOfVerbListView } from "../components/right-form-of-verb-list-view"

export function RightFormOfVerbListPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">লোড হচ্ছে...</div>}>
      <RightFormOfVerbListView />
    </Suspense>
  )
}
