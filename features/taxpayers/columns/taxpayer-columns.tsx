"use client"

import type { ColumnDef } from "@tanstack/react-table"

import type { TaxpayerSummary } from "@/features/taxpayers/types"
import {
  formatTaxpayerDate,
  RegistrationStatusBadge,
  TaxIdText,
  TaxpayerCategoryBadge,
  TaxpayerStatusBadge,
} from "@/features/taxpayers/lib/taxpayer-display"
import { TaxOfficeNameCell } from "@/components/shared/tax-office-name-cell"

/** Columns for any list of taxpayer summaries; the category column is for mixed lists. */
export function taxpayerColumns({
  withCategory,
}: {
  withCategory: boolean
}): ColumnDef<TaxpayerSummary>[] {
  const columns: ColumnDef<TaxpayerSummary>[] = [
    {
      accessorKey: "taxId",
      header: "Tax ID",
      cell: ({ row }) => <TaxIdText taxId={row.original.taxId} />,
    },
    {
      accessorKey: "displayName",
      header: "Name",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.displayName}</span>
      ),
    },
  ]
  if (withCategory) {
    columns.push({
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => (
        <TaxpayerCategoryBadge category={row.original.category} />
      ),
    })
  }
  columns.push(
    {
      accessorKey: "taxOfficeId",
      header: "Tax office",
      cell: ({ row }) => (
        <TaxOfficeNameCell taxOfficeId={row.original.taxOfficeId} />
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <TaxpayerStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "registeredAt",
      header: "Registered",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatTaxpayerDate(row.original.registeredAt)}
        </span>
      ),
    }
  )
  return columns
}

/** Columns for registrations not yet approved: they have no Tax ID or status yet (TASK-F807). */
export function registrationColumns(): ColumnDef<TaxpayerSummary>[] {
  return [
    {
      accessorKey: "displayName",
      header: "Name",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.displayName}</span>
      ),
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => (
        <TaxpayerCategoryBadge category={row.original.category} />
      ),
    },
    {
      accessorKey: "taxOfficeId",
      header: "Tax office",
      cell: ({ row }) => (
        <TaxOfficeNameCell taxOfficeId={row.original.taxOfficeId} />
      ),
    },
    {
      accessorKey: "registrationStatus",
      header: "Registration",
      cell: ({ row }) => (
        <RegistrationStatusBadge status={row.original.registrationStatus} />
      ),
    },
  ]
}
