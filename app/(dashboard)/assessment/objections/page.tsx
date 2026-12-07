import { Suspense } from "react"

import { ObjectionsPage } from "@/features/objections/ui/objections.page"

export default function ObjectionsRoute() {
  return (
    <Suspense>
      <ObjectionsPage />
    </Suspense>
  )
}
