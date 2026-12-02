"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { useState } from "react"

import { fetchEmployees } from "@/features/taxpayers/api/taxpayers-api"
import {
  formatTaxpayerDate,
  taxIdHref,
} from "@/features/taxpayers/lib/taxpayer-display"
import { HistoryPager } from "@/features/taxpayers/ui/history-pager"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { queryKeys } from "@/lib/query-keys"
import { LoadError } from "@/components/shared/load-error"

const PAGE_SIZE = 20

/** The Employees tab of a company or State Agency (TASK-F812): the approved individuals who name it. */
export function Employees({ employerTaxId }: { employerTaxId: string }) {
  const [page, setPage] = useState(0)
  const query = useQuery({
    queryKey: [...queryKeys.taxpayers.employees(employerTaxId), page],
    queryFn: () => fetchEmployees(employerTaxId, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  })

  if (query.isPending) return <Skeleton className="h-32 w-full" />
  if (query.isError) {
    return (
      <LoadError
        error={query.error}
        what="the employees"
        onRetry={() => void query.refetch()}
      />
    )
  }
  const rows = query.data.data
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No approved individuals name this employer.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tax ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Since</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((e) => (
              <TableRow key={e.taxId}>
                <TableCell className="font-mono text-xs">
                  <Link
                    href={taxIdHref(e.taxId)}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {e.taxId}
                  </Link>
                </TableCell>
                <TableCell>{e.name}</TableCell>
                <TableCell>{formatTaxpayerDate(e.since)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <HistoryPager
        page={page}
        size={PAGE_SIZE}
        total={query.data.meta.total}
        onPage={setPage}
      />
    </div>
  )
}
