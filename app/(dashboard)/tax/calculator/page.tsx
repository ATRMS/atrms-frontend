import { Suspense } from "react"

import { TaxCalculatorPage } from "@/features/tax-calculator/ui/tax-calculator.page"

export default function TaxCalculatorRoute() {
  return (
    <Suspense>
      <TaxCalculatorPage />
    </Suspense>
  )
}
