import { Suspense } from "react"

import { ReturnsPage } from "@/features/returns/ui/returns.page"

export default function ReturnsRoute() {
  return (
    <Suspense>
      <ReturnsPage />
    </Suspense>
  )
}
