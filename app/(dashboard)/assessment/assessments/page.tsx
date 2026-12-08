import { Suspense } from "react"

import { AssessmentsPage } from "@/features/assessments/ui/assessments.page"

export default function AssessmentsRoute() {
  return (
    <Suspense>
      <AssessmentsPage />
    </Suspense>
  )
}
