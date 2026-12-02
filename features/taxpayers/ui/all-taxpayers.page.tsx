"use client"

import { TaxpayerCard } from "@/features/taxpayers/ui/taxpayer-card"
import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { fetchTaxpayers } from "@/features/taxpayers/api/taxpayers-api"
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
import { queryKeys } from "@/lib/query-keys"
import { taxOfficesActiveReferenceQueryOptions } from "@/lib/query/admin-reference-select-queries"

const CATEGORY_FILTER_OPTIONS = [
  { value: "__all__", label: "All categories" },
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "CORPORATE", label: "Corporate" },
  { value: "STATE_AGENCY", label: "State Agency" },
] as const

const columns = taxpayerColumns({ withCategory: true })

/** Approved taxpayers of every category (registrations awaiting approval are on their own tab). */
export function AllTaxpayersPage() {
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
        paramKey: "category",
        label: "Category",
        placeholder: "Category",
        widthClass: "w-[170px]",
        emptyValue: "__all__",
        options: [...CATEGORY_FILTER_OPTIONS],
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
      fallback={<PermissionDeniedFallback resourceLabel="taxpayer registry" />}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="All taxpayers"
          description="Approved individuals, corporates and State Agencies in one list."
        />

        <DataTable
          columns={columns}
          queryKey={[...queryKeys.taxpayers.lists(), "all"]}
          queryFn={fetchTaxpayers}
          filters={filters}
          what="taxpayers"
          emptyMessage="No taxpayers match your filters."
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
      </div>
    </PermissionGate>
  )
}
