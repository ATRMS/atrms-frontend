"use client"

import { TaxpayerCard } from "@/features/taxpayers/ui/taxpayer-card"
import { useQuery } from "@tanstack/react-query"
import { useMemo, useState } from "react"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { RegisterIndividualSheet } from "@/features/individual-taxpayers/ui/register-individual-sheet"
import { taxpayersOfCategory } from "@/features/taxpayers/api/taxpayers-api"
import { taxpayerColumns } from "@/features/taxpayers/columns/taxpayer-columns"
import {
  TAXPAYER_STATUS_FILTER_OPTIONS,
  taxpayerHref,
} from "@/features/taxpayers/lib/taxpayer-display"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { PageHeader } from "@/components/layout/page-header"
import {
  DataTable,
  type DataTableFilterConfig,
} from "@/components/data-table/data-table"
import { Button } from "@/components/ui/button"
import { queryKeys } from "@/lib/query-keys"
import { taxOfficesActiveReferenceQueryOptions } from "@/lib/query/admin-reference-select-queries"

const columns = taxpayerColumns({ withCategory: false })
const fetchIndividuals = taxpayersOfCategory("INDIVIDUAL")

/** Approved individual taxpayers; capturing one starts a registration. */
export function IndividualsTaxpayersPage() {
  const [sheetOpen, setSheetOpen] = useState(false)
  const { data: activeTaxOffices = [] } = useQuery(
    taxOfficesActiveReferenceQueryOptions()
  )

  const filters = useMemo<DataTableFilterConfig[]>(
    () => [
      {
        type: "search",
        placeholder: "Search by Tax ID, name or phone…",
      },
      {
        type: "select",
        paramKey: "status",
        label: "Status",
        placeholder: "Status",
        widthClass: "w-[160px]",
        emptyValue: "__all__",
        options: [...TAXPAYER_STATUS_FILTER_OPTIONS],
      },
      {
        type: "select",
        paramKey: "taxOfficeId",
        label: "Tax office",
        placeholder: "Tax office",
        widthClass: "w-[220px]",
        emptyValue: "__all__",
        options: [
          { value: "__all__", label: "All tax offices" },
          ...[...activeTaxOffices]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((o) => ({
              value: o.id,
              label: `${o.code} — ${o.name}`,
            })),
        ],
      },
    ],
    [activeTaxOffices]
  )

  return (
    <PermissionGate
      permission={PermissionCodes.taxpayerRead}
      fallback={
        <PermissionDeniedFallback resourceLabel="individual taxpayers" />
      }
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Individual taxpayers"
          description="Approved individuals. A new registration appears here once a Registration Supervisor approves it."
          action={
            <PermissionGate permission={PermissionCodes.taxpayerCreate}>
              <Button type="button" onClick={() => setSheetOpen(true)}>
                Register individual
              </Button>
            </PermissionGate>
          }
        />

        <DataTable
          columns={columns}
          queryKey={[...queryKeys.taxpayers.lists(), "individuals"]}
          queryFn={fetchIndividuals}
          filters={filters}
          what="individual taxpayers"
          emptyMessage="No individual taxpayers match your filters."
          getRowHref={taxpayerHref}
          renderCard={(row) => (
            <TaxpayerCard
              name={row.displayName}
              taxId={row.taxId}
              category={row.category}
              taxOfficeId={row.taxOfficeId}
              status={row.status}
            />
          )}
        />

        <PermissionGate permission={PermissionCodes.taxpayerCreate}>
          <RegisterIndividualSheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
          />
        </PermissionGate>
      </div>
    </PermissionGate>
  )
}
