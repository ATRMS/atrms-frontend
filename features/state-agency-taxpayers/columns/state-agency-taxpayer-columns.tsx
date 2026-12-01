"use client"

import type { ColumnDef } from "@tanstack/react-table"

import { agencyLabel } from "@/features/state-agency-taxpayers/lib/payload"
import type { StateAgencyTaxpayer } from "@/features/state-agency-taxpayers/types"
import {
  RegistrationStatusBadge,
  TaxIdText,
  TaxpayerStatusBadge,
} from "@/features/taxpayers/lib/taxpayer-display"

/** Agency, Tax ID, Status and Registration (TASK-F806). */
export const stateAgencyTaxpayerColumns: ColumnDef<StateAgencyTaxpayer>[] = [
  {
    accessorKey: "agencyName",
    header: "Agency",
    cell: ({ row }) => (
      <span className="font-medium">{agencyLabel(row.original)}</span>
    ),
  },
  {
    accessorKey: "taxId",
    header: "Tax ID",
    cell: ({ row }) => <TaxIdText taxId={row.original.taxId} />,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <TaxpayerStatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "registrationStatus",
    header: "Registration",
    cell: ({ row }) => (
      <RegistrationStatusBadge status={row.original.registrationStatus} />
    ),
  },
]
