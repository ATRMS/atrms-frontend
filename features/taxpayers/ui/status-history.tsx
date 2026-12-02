"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useState } from "react"

import { fetchStatusHistory } from "@/features/taxpayers/api/taxpayers-api"
import {
  formatTaxpayerDate,
  TaxpayerStatusBadge,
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

/** The Status history tab (TASK-F810): every status change, newest first. */
export function StatusHistory({ taxpayerId }: { taxpayerId: string }) {
  const [page, setPage] = useState(0)
  const query = useQuery({
    queryKey: [...queryKeys.taxpayers.statusHistory(taxpayerId), page],
    queryFn: () => fetchStatusHistory(taxpayerId, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  })

  if (query.isPending) return <Skeleton className="h-32 w-full" />
  if (query.isError) {
    return (
      <LoadError
        error={query.error}
        what="the status history"
        onRetry={() => void query.refetch()}
      />
    )
  }
  const rows = query.data.data
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        The status hasn&apos;t changed since the taxpayer was approved.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>From</TableHead>
              <TableHead>To</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Effective</TableHead>
              <TableHead>Recorded</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <TaxpayerStatusBadge status={c.fromStatus} />
                </TableCell>
                <TableCell>
                  <TaxpayerStatusBadge status={c.toStatus} />
                </TableCell>
                <TableCell className="max-w-sm whitespace-normal">
                  {c.reason}
                </TableCell>
                <TableCell>{formatTaxpayerDate(c.effectiveDate)}</TableCell>
                <TableCell>{formatTaxpayerDate(c.changedAt)}</TableCell>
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
