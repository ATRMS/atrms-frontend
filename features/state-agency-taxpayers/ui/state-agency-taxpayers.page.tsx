"use client"

import { useState } from "react"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { fetchStateAgencyTaxpayers } from "@/features/state-agency-taxpayers/api/state-agency-taxpayers-api"
import { stateAgencyTaxpayerColumns } from "@/features/state-agency-taxpayers/columns/state-agency-taxpayer-columns"
import { RegisterStateAgencyDialog } from "@/features/state-agency-taxpayers/ui/register-state-agency-dialog"
import { TaxpayerCard } from "@/features/taxpayers/ui/taxpayer-card"
import { taxpayerHref } from "@/features/taxpayers/lib/taxpayer-display"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { PageHeader } from "@/components/layout/page-header"
import {
  DataTable,
  type DataTableFilterConfig,
} from "@/components/data-table/data-table"
import { Button } from "@/components/ui/button"
import { queryKeys } from "@/lib/query-keys"

/** The backend lists them by agency name, with no filters. */
const NO_FILTERS: DataTableFilterConfig[] = []
const LIST_KEY = [...queryKeys.taxpayers.lists(), "state-agencies"] as const

/** State Agencies registered as taxpayers, approved and pending alike (TASK-F806). */
export function StateAgencyTaxpayersPage() {
  const [dialogOpen, setDialogOpen] = useState(false)

  return (
    <PermissionGate
      permission={PermissionCodes.taxpayerRead}
      fallback={
        <PermissionDeniedFallback resourceLabel="State Agency taxpayers" />
      }
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="State Agency taxpayers"
          description="Agencies of the state's directory registered as taxpayers, so they can pay and remit. Registrations awaiting approval are listed too."
          action={
            <PermissionGate permission={PermissionCodes.taxpayerCreate}>
              <Button type="button" onClick={() => setDialogOpen(true)}>
                Register State Agency
              </Button>
            </PermissionGate>
          }
        />

        <DataTable
          columns={stateAgencyTaxpayerColumns}
          queryKey={LIST_KEY}
          queryFn={fetchStateAgencyTaxpayers}
          filters={NO_FILTERS}
          what="State Agency taxpayers"
          emptyMessage="No State Agency is registered as a taxpayer yet."
          getRowHref={taxpayerHref}
          renderCard={(row) => (
            <TaxpayerCard
              name={row.agencyName}
              taxId={row.taxId}
              category={row.category}
              taxOfficeId={row.taxOfficeId}
              status={row.status}
            />
          )}
        />

        <PermissionGate permission={PermissionCodes.taxpayerCreate}>
          <RegisterStateAgencyDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
          />
        </PermissionGate>
      </div>
    </PermissionGate>
  )
}
