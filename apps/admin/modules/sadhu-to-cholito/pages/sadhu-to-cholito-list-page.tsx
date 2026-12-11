import { Suspense } from "react"
import { SadhuToCholitoListView } from "../components/sadhu-to-cholito-list-view"

export function SadhuToCholitoListPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">লোড হচ্ছে...</div>}>
      <SadhuToCholitoListView />
    </Suspense>
  )
}
