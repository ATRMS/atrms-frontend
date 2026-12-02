"use client"

import Link from "next/link"

import { Fragment, useCallback, useMemo, type ReactNode } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import {
  flexRender,
  getCoreRowModel,
  type ColumnDef,
  useReactTable,
  type Header,
  type Row,
} from "@tanstack/react-table"
import { ChevronLeftIcon, ChevronRightIcon, FileSearchIcon } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import {
  DATA_TABLE_PAGE_SIZE_OPTIONS,
  DataTableFilters,
  mergeDataTableListParams,
  parseDataTableUrlState,
  serializeDataTableUrlState,
  type DataTableFilterConfig,
  type DataTableUrlState,
} from "@/components/data-table/data-table-filters"
import { LoadError } from "@/components/shared/load-error"
import { ProgressLine } from "@/components/shared/progress-line"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ApiListParams, PaginatedListResponse } from "@/types/api"

export type {
  DataTableDateFilter,
  DataTableFilterConfig,
  DataTableNumberFilter,
  DataTableSearchFilter,
  DataTableSelectFilter,
  DataTableTextFilter,
} from "@/components/data-table/data-table-filters"

export type DataTableFetchParams = ApiListParams

export type DataTableQueryFn<TData> = (
  params: DataTableFetchParams
) => Promise<PaginatedListResponse<TData>>

export interface DataTableProps<TData, TValue = unknown> {
  columns: ColumnDef<TData, TValue>[]
  /** TanStack Query key prefix; list fetch params are appended automatically. */
  queryKey: readonly unknown[]
  queryFn: DataTableQueryFn<TData>
  filters: DataTableFilterConfig[]
  defaultPageSize?: number
  emptyMessage?: string
  /** What the list holds, for its load error ("tax offices"). */
  what?: string
  /** When set, the row is clickable and navigates client-side (e.g. profile). */
  getRowHref?: (row: TData) => string | undefined
  /**
   * On a phone (under 768 px) the rows become cards drawn by this; from a tablet up the table
   * shows. Without it, the card is built from the columns (see AutoCard).
   */
  renderCard?: (row: TData) => ReactNode
}

export function DataTable<TData, TValue = unknown>({
  columns,
  queryFn,
  queryKey,
  defaultPageSize = 20,
  emptyMessage = "No records found.",
  what = "this list",
  filters,
  getRowHref,
  renderCard,
}: DataTableProps<TData, TValue>) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const urlState: DataTableUrlState = useMemo(
    () =>
      parseDataTableUrlState(
        new URLSearchParams(searchParams.toString()),
        filters,
        defaultPageSize
      ),
    [searchParams, filters, defaultPageSize]
  )

  const replaceUrlState = useCallback(
    (next: DataTableUrlState) => {
      const qs = serializeDataTableUrlState(next, filters, defaultPageSize)
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [defaultPageSize, pathname, router, filters]
  )

  const listParams: DataTableFetchParams = useMemo(
    () =>
      mergeDataTableListParams(
        urlState.page,
        urlState.size,
        urlState.filterValues,
        filters
      ),
    [filters, urlState.filterValues, urlState.page, urlState.size]
  )

  const fullQueryKey = useMemo(
    () => [...queryKey, listParams] as const,
    [queryKey, listParams]
  )

  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: fullQueryKey,
    queryFn: () => {
      const params = {
        ...listParams,
        page: Math.max(0, (listParams.page ?? 1) - 1),
      }
      return queryFn(params)
    },
    placeholderData: keepPreviousData,
  })

  const rows = data?.data ?? []
  const refreshing = isFetching && Boolean(data)
  const meta = data?.meta
  const total = meta?.total ?? 0

  const page = urlState.page
  const pageSize = urlState.size
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table intentionally returns non-memoizable table helpers.
  const table = useReactTable({
    columns,
    data: rows,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    enableSorting: false,
    pageCount,
  })
  const headers = new Map(
    (table.getHeaderGroups()[0]?.headers ?? []).map((h) => [h.column.id, h])
  )

  const handleFiltersPatch = useCallback(
    (patch: Record<string, string>) => {
      replaceUrlState({
        ...urlState,
        page: 1,
        filterValues: { ...urlState.filterValues, ...patch },
      })
    },
    [replaceUrlState, urlState]
  )

  return (
    <div className="flex flex-col gap-4">
      <DataTableFilters
        filters={filters}
        filterValues={urlState.filterValues}
        onFiltersPatch={handleFiltersPatch}
      />

      {/* On a phone the rows are cards: the list's own (renderCard) or built from its columns. */}
      <div className="flex flex-col gap-3 md:hidden" aria-busy={isFetching}>
        <ProgressLine active={refreshing} label={`Updating ${what}`} />
        {isError ? (
          <LoadError error={error} what={what} onRetry={() => void refetch()} />
        ) : isFetching && !data ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col gap-2.5 rounded-xl border bg-card p-4"
            >
              <Skeleton className="h-5 w-3/5" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-2/5" />
            </div>
          ))
        ) : table.getRowModel().rows.length ? (
          table.getRowModel().rows.map((row) => {
            const href = getRowHref?.(row.original)
            const card = (
              <div
                className={cn(
                  "flex flex-col gap-2 rounded-xl border bg-card p-4 text-sm",
                  refreshing && "opacity-60"
                )}
              >
                {renderCard ? (
                  renderCard(row.original)
                ) : (
                  <AutoCard row={row} headers={headers} href={href} />
                )}
              </div>
            )
            // A card with its own actions menu can't also be one big link.
            return href && renderCard ? (
              <Link
                key={row.id}
                href={href}
                className="rounded-xl outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                {card}
              </Link>
            ) : (
              <div key={row.id}>{card}</div>
            )
          })
        ) : (
          <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl border bg-card text-center text-muted-foreground">
            <FileSearchIcon />
            <p className="text-sm">{emptyMessage}</p>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border bg-card max-md:hidden">
        <ProgressLine active={refreshing} label={`Updating ${what}`} />
        <Table>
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
            {isError ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="p-4 whitespace-normal"
                >
                  <LoadError
                    error={error}
                    what={what}
                    onRetry={() => void refetch()}
                  />
                </TableCell>
              </TableRow>
            ) : isFetching && !data ? (
              Array.from({ length: 10 }).map((_, rowIndex) => (
                <TableRow key={rowIndex}>
                  {columns.map((_, cellIndex) => (
                    <TableCell key={cellIndex}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => {
                const href = getRowHref?.(row.original)
                return (
                  <TableRow
                    key={row.id}
                    className={cn(
                      href && "cursor-pointer hover:bg-muted/60",
                      // Refreshing: the old rows stay, dimmed, until the new ones arrive.
                      refreshing && "opacity-60"
                    )}
                    onClick={
                      href
                        ? () => {
                            router.push(href)
                          }
                        : undefined
                    }
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length}>
                  <div className="flex min-h-32 flex-col items-center justify-center gap-2 text-center text-muted-foreground">
                    <FileSearchIcon />
                    <p className="text-sm">{emptyMessage}</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {!isError && meta && total > 0 ? (
        <div className="flex flex-col gap-4 px-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-medium text-foreground">{from}</span>
            {"–"}
            <span className="font-medium text-foreground">{to}</span>
            {" of "}
            <span className="font-medium text-foreground">{total}</span>
          </p>
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Rows per page
              </span>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => {
                  replaceUrlState({
                    ...urlState,
                    size: Number(value),
                    page: 1,
                  })
                }}
              >
                <SelectTrigger
                  size="sm"
                  className="w-18"
                  aria-label="Rows per page"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DATA_TABLE_PAGE_SIZE_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Page {meta.page + 1} of {pageCount}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() =>
                    replaceUrlState({
                      ...urlState,
                      page: Math.max(1, page - 1),
                    })
                  }
                  disabled={page <= 1}
                  aria-label="Previous page"
                >
                  <ChevronLeftIcon />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() =>
                    replaceUrlState({
                      ...urlState,
                      page: Math.min(pageCount, page + 1),
                    })
                  }
                  disabled={page >= pageCount}
                  aria-label="Next page"
                >
                  <ChevronRightIcon />
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/**
 * A row as a card, built from the table's columns: the first column is the title, a column with
 * no header (the row's actions) sits at the top right, and the rest are labelled lines.
 */
export function AutoCard<TData>({
  row,
  headers,
  href,
}: {
  row: Row<TData>
  headers: Map<string, Header<TData, unknown>>
  href?: string
}) {
  const cells = row.getVisibleCells()
  const label = (id: string) => {
    const header = headers.get(id)
    if (!header) return null
    const def = header.column.columnDef.header
    if (!def) return null
    return typeof def === "string" ? def : flexRender(def, header.getContext())
  }
  const [first, ...rest] = cells.filter((c) => label(c.column.id) !== null)
  const actions = cells.filter((c) => label(c.column.id) === null)
  if (!first) return null
  const title = flexRender(first.column.columnDef.cell, first.getContext())
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 font-medium">
          {href ? (
            <Link href={href} className="hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </div>
        {actions.map((cell) => (
          <div key={cell.id} className="-my-1 -mr-2 shrink-0">
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </div>
        ))}
      </div>
      <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-3 gap-y-1.5">
        {rest.map((cell) => (
          <Fragment key={cell.id}>
            <dt className="text-muted-foreground">{label(cell.column.id)}</dt>
            <dd className="min-w-0 break-words">
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </dd>
          </Fragment>
        ))}
      </dl>
    </>
  )
}
