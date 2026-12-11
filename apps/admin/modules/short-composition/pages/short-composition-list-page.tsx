import { Suspense } from "react"
import { ShortCompositionListView } from "../components/short-composition-list-view"

export function ShortCompositionListPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">লোড হচ্ছে...</div>}>
      <ShortCompositionListView />
    </Suspense>
  )
}
