"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useState } from "react"

import {
  fetchVersion,
  fetchVersions,
} from "@/features/taxpayers/api/taxpayers-api"
import {
  changedFieldsText,
  directorText,
  PARTICULAR_LOOKUP_TYPES,
  particularFields,
  particularLabel,
  particularText,
  versionSourceLabel,
  type VersionDirector,
} from "@/features/taxpayers/lib/particulars"
import { formatTaxpayerDate } from "@/features/taxpayers/lib/taxpayer-display"
import type { TaxpayerVersion } from "@/features/taxpayers/types"
import { HistoryPager } from "@/features/taxpayers/ui/history-pager"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { queryKeys } from "@/lib/query-keys"
import { lookupsQueryOptions } from "@/lib/query/lookups"
import { cn } from "@/lib/utils"
import { LoadError } from "@/components/shared/load-error"

const PAGE_SIZE = 20

function LateNoticeBadge() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="pending" tabIndex={0}>
          Late notice
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        Reported more than the notice period after it took effect
      </TooltipContent>
    </Tooltip>
  )
}

/** The Particulars history tab (TASK-F811): every version, newest first; a row opens it in full. */
export function ParticularsHistory({ taxpayerId }: { taxpayerId: string }) {
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const query = useQuery({
    queryKey: [...queryKeys.taxpayers.history(taxpayerId), page],
    queryFn: () => fetchVersions(taxpayerId, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  })

  if (query.isPending) return <Skeleton className="h-32 w-full" />
  if (query.isError) {
    return (
      <LoadError
        error={query.error}
        what="the particulars history"
        onRetry={() => void query.refetch()}
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Version</TableHead>
              <TableHead>What changed</TableHead>
              <TableHead>Effective</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Reported</TableHead>
              <TableHead>Remarks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.data.data.map((v) => (
              <TableRow
                key={v.version}
                className="cursor-pointer"
                onClick={() => setOpen(v.version)}
              >
                <TableCell>
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto p-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      setOpen(v.version)
                    }}
                  >
                    Version {v.version}
                  </Button>
                </TableCell>
                <TableCell className="max-w-xs whitespace-normal">
                  {changedFieldsText(v.version, v.changedFields)}
                </TableCell>
                <TableCell>{formatTaxpayerDate(v.effectiveFrom)}</TableCell>
                <TableCell>{versionSourceLabel(v.source)}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    {v.reportedOn ? formatTaxpayerDate(v.reportedOn) : "—"}
                    {v.lateNotice ? <LateNoticeBadge /> : null}
                  </div>
                </TableCell>
                <TableCell className="max-w-xs whitespace-normal">
                  {v.remarks || "—"}
                </TableCell>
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
      <VersionSheet
        taxpayerId={taxpayerId}
        version={open}
        onClose={() => setOpen(null)}
      />
    </div>
  )
}

/** One version in full: its particulars, with the fields it changed marked. */
function VersionSheet({
  taxpayerId,
  version,
  onClose,
}: {
  taxpayerId: string
  version: number | null
  onClose: () => void
}) {
  const query = useQuery({
    queryKey: [...queryKeys.taxpayers.history(taxpayerId), "version", version],
    queryFn: () => fetchVersion(taxpayerId, version ?? 0),
    enabled: version !== null,
  })
  const { data: lookups } = useQuery({
    ...lookupsQueryOptions(PARTICULAR_LOOKUP_TYPES),
    enabled: version !== null,
  })

  return (
    <Sheet open={version !== null} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden p-0 data-[side=right]:sm:max-w-xl"
      >
        <SheetHeader className="border-b">
          <SheetTitle>Version {version}</SheetTitle>
          <SheetDescription>
            {query.data ? <VersionSummary v={query.data} /> : "Loading…"}
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {query.isPending ? (
            <Skeleton className="h-64 w-full" />
          ) : query.isError ? (
            <LoadError
              error={query.error}
              what="this version"
              onRetry={() => void query.refetch()}
            />
          ) : (
            <dl className="grid gap-3 sm:grid-cols-2">
              {particularFields(query.data.particulars).map((field) => {
                const changed =
                  query.data.version > 1 &&
                  query.data.changedFields.includes(field)
                const value = query.data.particulars[field]
                return (
                  <div
                    key={field}
                    className={cn(
                      "flex flex-col gap-0.5 rounded-md p-2",
                      changed && "bg-amber-500/10",
                      field === "directors" && "sm:col-span-2"
                    )}
                  >
                    <dt className="text-xs text-muted-foreground">
                      {particularLabel(field)}
                      {changed ? (
                        <span className="ml-2 font-medium text-amber-800 dark:text-amber-300">
                          Changed
                        </span>
                      ) : null}
                    </dt>
                    <dd className="text-sm break-words whitespace-pre-wrap">
                      {field === "directors" && Array.isArray(value) ? (
                        <ul className="flex flex-col gap-1">
                          {(value as VersionDirector[]).map((d, i) => (
                            <li key={i}>{directorText(d)}</li>
                          ))}
                        </ul>
                      ) : (
                        particularText(field, value, lookups)
                      )}
                    </dd>
                  </div>
                )
              })}
            </dl>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function VersionSummary({ v }: { v: TaxpayerVersion }) {
  const parts = [
    `Took effect ${formatTaxpayerDate(v.effectiveFrom)}`,
    versionSourceLabel(v.source),
  ]
  if (v.reportedOn) parts.push(`reported ${formatTaxpayerDate(v.reportedOn)}`)
  if (v.lateNotice) parts.push("late notice")
  return <>{parts.join(" · ")}</>
}
