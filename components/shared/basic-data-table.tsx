"use client"

import type { ReactNode } from "react"
import {
  flexRender,
  getCoreRowModel,
  type ColumnDef,
  type TableOptions,
  useReactTable,
} from "@tanstack/react-table"

import {
  DataTableFilters,
  type DataTableFilterConfig,
} from "@/components/data-table/data-table-filters"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AutoCard } from "@/components/data-table/data-table"
import { LoadError } from "@/components/shared/load-error"
import { cn } from "@/lib/utils"

export type BasicDataTableProps<TData, TValue = unknown> = {
  data: TData[]
  columns: ColumnDef<TData, TValue>[]
  isPending?: boolean
  isError?: boolean
  /** The failed query's error, worded by LoadError. */
  error?: unknown
  onRetry?: () => void
  emptyMessage?: string
  /** What the table holds, for its load error ("bank accounts"). */
  what?: string
  pendingSkeletonClassName?: string
  className?: string
  /** Passed through to TanStack Table (after core options). */
  tableOptions?: Omit<
    TableOptions<TData>,
    "data" | "columns" | "getCoreRowModel"
  >
  /** Optional filter toolbar (local state via `useBasicDataTableFilters`). */
  filters?: DataTableFilterConfig[]
  filterValues?: Record<string, string>
  onFiltersPatch?: (patch: Record<string, string>) => void
}

export function BasicDataTable<TData, TValue = unknown>({
  data,
  columns,
  isPending = false,
  isError = false,
  error,
  onRetry,
  emptyMessage = "No records found.",
  what = "this list",
  pendingSkeletonClassName = "h-[280px] w-full rounded-lg",
  className,
  tableOptions,
  filters,
  filterValues,
  onFiltersPatch,
}: BasicDataTableProps<TData, TValue>) {
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table returns unstable function refs by design
  const table = useReactTable({
    ...tableOptions,
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  const showFilters =
    filters && filters.length > 0 && filterValues && onFiltersPatch

  const filterBar = showFilters ? (
    <DataTableFilters
      filters={filters}
      filterValues={filterValues}
      onFiltersPatch={onFiltersPatch}
    />
  ) : null

  const colSpan = columns.length

  let tableBody: ReactNode

  if (isPending) {
    tableBody = <Skeleton className={pendingSkeletonClassName} />
  } else if (isError) {
    tableBody = <LoadError error={error} what={what} onRetry={onRetry} />
  } else {
    const headers = new Map(
      (table.getHeaderGroups()[0]?.headers ?? []).map((h) => [h.column.id, h])
    )
    const rows = table.getRowModel().rows
    tableBody = (
      <>
        {/* On a phone the rows are cards built from the columns. */}
        <div className="flex flex-col gap-3 md:hidden">
          {rows.length === 0 ? (
            <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
              {emptyMessage}
            </p>
          ) : (
            rows.map((row) => (
              <div
                key={row.id}
                className="flex flex-col gap-2 rounded-xl border bg-card p-4 text-sm"
              >
                <AutoCard row={row} headers={headers} />
              </div>
            ))
          )}
        </div>
        <div className="overflow-hidden rounded-lg border bg-card max-md:hidden">
          <Table className={cn(className)}>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={colSpan}
                    className="text-muted-foreground"
                  >
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </>
    )
  }

  if (!showFilters) {
    return tableBody
  }

  return (
    <div className="flex flex-col gap-4">
      {filterBar}
      {tableBody}
    </div>
  )
}
