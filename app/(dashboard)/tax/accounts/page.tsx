import { Suspense } from "react"

import { TaxAccountsPage } from "@/features/tax-accounts/ui/tax-accounts.page"

export default function TaxAccountsRoute() {
  return (
    <Suspense>
      <TaxAccountsPage />
    </Suspense>
  )
}
