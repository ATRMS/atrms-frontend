"use client"
import { CircleAlertIcon } from "lucide-react"
import { formatTaxpayerDate } from "@/features/taxpayers/lib/taxpayer-display"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import {
  DataTable,
  type DataTableFilterConfig,
} from "@/components/data-table/data-table"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { fetchParameters } from "@/features/parameters/api/parameters-api"
import type { Parameter, ParameterValue } from "@/features/parameters/types"
import { queryKeys } from "@/lib/query-keys"
const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
})

/** A parameter's value as people read it: "20%", "₦500,000.00", "30 days", "31 Mar", "6 bands". */
export function formatParameterValue(
  value: ParameterValue | undefined,
  type: Parameter["valueType"]
): string {
  if (value === undefined || value === null) return "Not set"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (Array.isArray(value))
    return `${value.length} band${value.length === 1 ? "" : "s"}`
  switch (type) {
    case "RATE":
      return `${Number((Number(value) * 100).toFixed(4))}%`
    case "AMOUNT":
      return naira.format(Number(value))
    case "DAYS":
      return `${value} days`
    case "DAY_OF_MONTH":
      return `Day ${value} of the month`
    case "DAY_OF_YEAR": {
      const [m, d] = String(value).split("-").map(Number)
      const month = new Date(2000, (m ?? 1) - 1, 1).toLocaleString("en-GB", {
        month: "short",
      })
      return `${d} ${month}`
    }
    case "YES_NO":
      return String(value) === "true" ? "Yes" : "No"
    default:
      return String(value)
  }
}

const TYPE_LABEL: Record<Parameter["valueType"], string> = {
  AMOUNT: "Amount",
  RATE: "Rate",
  DAYS: "Days",
  DAY_OF_MONTH: "Day of month",
  DAY_OF_YEAR: "Date each year",
  BANDS: "Bands",
  YES_NO: "Yes or no",
}

const MODULE_LABEL: Record<string, string> = {
  ASSESSMENT: "Assessment",
  ETDS: "E-TDS",
  DEBT: "Debt",
  REVENUE: "Revenue",
  TAXPAYER: "Taxpayer",
}
export function ParametersPage() {
  const columns = useMemo<ColumnDef<Parameter>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Code",
        cell: ({ row }) => (
          <Button asChild variant="link" className="h-auto px-0 font-mono">
            <Link href={`/admin/parameters/${row.original.code}`}>
              {row.original.code}
            </Link>
          </Button>
        ),
      },
      { accessorKey: "name", header: "Name" },
      {
        accessorKey: "valueType",
        header: "Type",
        cell: ({ row }) =>
          TYPE_LABEL[row.original.valueType] ?? row.original.valueType,
      },
      {
        id: "inForce",
        header: "In force",
        cell: ({ row }) =>
          row.original.inForce ? (
            formatParameterValue(
              row.original.inForce.value,
              row.original.valueType
            )
          ) : (
            <Badge variant="destructive">
              <CircleAlertIcon data-icon="inline-start" />
              No value
            </Badge>
          ),
      },
      {
        id: "since",
        header: "Since",
        cell: ({ row }) =>
          row.original.inForce
            ? formatTaxpayerDate(row.original.inForce.effectiveFrom)
            : "—",
      },
      {
        accessorKey: "requiredFor",
        header: "Needed by",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.requiredFor.map((item) => (
              <Badge key={item} variant="outline">
                {MODULE_LABEL[item] ?? item}
              </Badge>
            ))}
          </div>
        ),
      },
    ],
    []
  )
  const filters: DataTableFilterConfig[] = [
    {
      type: "select",
      paramKey: "notSet",
      label: "Value",
      placeholder: "Value",
      emptyValue: "__all__",
      options: [
        { value: "__all__", label: "All" },
        { value: "true", label: "Not set" },
      ],
    },
  ]
  return (
    <PermissionGate
      permission={PermissionCodes.masterDataRead}
      fallback={
        <PermissionDeniedFallback resourceLabel="statutory parameters" />
      }
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Statutory parameters"
          description="Review and propose dated values established by law."
        />
        <DataTable
          columns={columns}
          queryKey={queryKeys.masterData.resourceLists("parameters")}
          queryFn={fetchParameters}
          filters={filters}
          what="statutory parameters"
          emptyMessage="No statutory parameters match your filters."
        />
      </div>
    </PermissionGate>
  )
}
