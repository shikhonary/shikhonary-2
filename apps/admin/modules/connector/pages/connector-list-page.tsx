"use client"

import { Suspense } from "react"
import { ConnectorListView } from "../components/connector-list-view"

export function ConnectorListPage() {
  return (
    <Suspense>
      <ConnectorListView />
    </Suspense>
  )
}
