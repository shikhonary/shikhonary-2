"use client"

import { Suspense } from "react"

import { ApplicationListView } from "../components/application-list-view"

export function ApplicationListPage() {
  return (
    <Suspense>
      <ApplicationListView />
    </Suspense>
  )}
