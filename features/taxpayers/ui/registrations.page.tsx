"use client"

import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { fetchRegistrations } from "@/features/taxpayers/api/taxpayers-api"
import { registrationColumns } from "@/features/taxpayers/columns/taxpayer-columns"
import { TaxpayerCard } from "@/features/taxpayers/ui/taxpayer-card"
import { taxpayerHref } from "@/features/taxpayers/lib/taxpayer-display"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { PageHeader } from "@/components/layout/page-header"
import {
  DataTable,
  type DataTableFilterConfig,
} from "@/components/data-table/data-table"
import { queryKeys } from "@/lib/query-keys"
import { taxOfficesActiveReferenceQueryOptions } from "@/lib/query/admin-reference-select-queries"

const columns = registrationColumns()
const LIST_KEY = [...queryKeys.taxpayers.lists(), "registrations"] as const

/**
 * Registrations not yet approved (TASK-F807): officers follow their captures here; supervisors
 * work from the Approvals inbox. Awaiting approval is the default, so it isn't sent.
 */
export function RegistrationsPage() {
  const { data: activeTaxOffices = [] } = useQuery(
    taxOfficesActiveReferenceQueryOptions()
  )

  const filters = useMemo<DataTableFilterConfig[]>(
    () => [
      { type: "search", placeholder: "Search by name or phone…" },
      {
        type: "select",
        paramKey: "registrationStatus",
        label: "Registration",
        placeholder: "Registration",
        widthClass: "w-[180px]",
        emptyValue: "PENDING",
        options: [
          { value: "PENDING", label: "Awaiting approval" },
          { value: "RETURNED", label: "Returned" },
          { value: "REJECTED", label: "Rejected" },
          { value: "CANCELLED", label: "Cancelled" },
        ],
      },
      {
        type: "select",
        paramKey: "category",
        label: "Category",
        placeholder: "Category",
        widthClass: "w-[160px]",
        emptyValue: "__all__",
        options: [
          { value: "__all__", label: "All categories" },
          { value: "INDIVIDUAL", label: "Individual" },
          { value: "CORPORATE", label: "Corporate" },
          { value: "STATE_AGENCY", label: "State Agency" },
        ],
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
            .map((o) => ({ value: o.id, label: `${o.code} — ${o.name}` })),
        ],
      },
    ],
    [activeTaxOffices]
  )

  return (
    <PermissionGate
      permission={PermissionCodes.taxpayerRead}
      fallback={<PermissionDeniedFallback resourceLabel="registrations" />}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Registrations"
          description="Registrations not yet approved. Once a Registration Supervisor approves one, it moves to its category's list with its Tax ID."
        />
        <DataTable
          columns={columns}
          queryKey={LIST_KEY}
          queryFn={fetchRegistrations}
          filters={filters}
          what="registrations"
          emptyMessage="No registrations match your filters."
          getRowHref={taxpayerHref}
          renderCard={(row) => (
            <TaxpayerCard
              name={row.displayName}
              taxId={row.taxId}
              category={row.category}
              taxOfficeId={row.taxOfficeId}
              status={row.status}
              registrationStatus={row.registrationStatus}
            />
          )}
        />
      </div>
    </PermissionGate>
  )
}
