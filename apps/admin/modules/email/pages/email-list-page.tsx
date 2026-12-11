"use client"

import { Suspense } from "react"
import { EmailListView } from "../components/email-list-view"

export function EmailListPage() {
  return (
    <Suspense>
      <EmailListView />
    </Suspense>
  )
}
