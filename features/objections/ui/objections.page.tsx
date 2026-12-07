"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { LoadError } from "@/components/shared/load-error"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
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
import { formatDay } from "@/lib/format-day"
import { queryKeys } from "@/lib/query-keys"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import {
  OBJECTION_STATUS,
  statusLook,
  type ObjectionStatus,
} from "@/features/assessment/lib/status-display"
import { fetchObjections } from "@/features/objections/api/objections-api"
import type { ObjectionListParams } from "@/features/objections/types"

const ALL = "__all__"
const SIZE = 20
const STATUSES = Object.keys(OBJECTION_STATUS) as ObjectionStatus[]

/** The list's filters and page, kept in the address (TASK-F1010). */
export function objectionListParamsFrom(
  params: URLSearchParams
): ObjectionListParams {
  const page = Number(params.get("page") ?? "0")
  const status = params.get("status")
  return {
    page: Number.isInteger(page) && page >= 0 ? page : 0,
    size: SIZE,
    status: STATUSES.includes(status as ObjectionStatus)
      ? (status as ObjectionStatus)
      : undefined,
    assessmentId: params.get("assessmentId") ?? undefined,
    taxpayerId: params.get("taxpayerId") ?? undefined,
  }
}

export const objectionHref = (id: string) =>
  `/assessment/objections/${encodeURIComponent(id)}`

/** Objections (TASK-F1010): objections to finalized assessments in the user's offices. */
export function ObjectionsPage() {
  const search = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const params = objectionListParamsFrom(search)
  const query = useQuery({
    queryKey: queryKeys.objections.list({ ...params }),
    queryFn: () => fetchObjections(params),
    placeholderData: keepPreviousData,
  })
  const set = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(search.toString())
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined || value === "" || value === ALL) next.delete(key)
      else next.set(key, String(value))
    }
    if (!("page" in changes)) next.delete("page")
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }
  const total = query.data?.meta.total ?? 0
  const pages = Math.max(1, Math.ceil(total / SIZE))

  return (
    <PermissionGate
      permission={PermissionCodes.objectionRead}
      fallback={<PermissionDeniedFallback resourceLabel="Objections" />}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Objections"
          description="Objections to finalized assessments in your offices. Take one in from the assessment it objects to."
        />
        <div className="flex flex-wrap items-end gap-3">
          <Field className="w-60">
            <FieldLabel htmlFor="objections-status">Status</FieldLabel>
            <Select
              value={params.status ?? ALL}
              onValueChange={(v) => set({ status: v })}
            >
              <SelectTrigger id="objections-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>All statuses</SelectItem>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {OBJECTION_STATUS[s].label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </div>

        {query.isError ? (
          <LoadError
            error={query.error}
            what="the objections"
            onRetry={() => query.refetch()}
          />
        ) : query.isPending ? (
          <Skeleton className="h-72 w-full" />
        ) : query.data.items.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyTitle>No objections</EmptyTitle>
              <EmptyDescription>
                No objection in your offices matches these filters.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Objection</TableHead>
                    <TableHead>Taxpayer</TableHead>
                    <TableHead>Assessment</TableHead>
                    <TableHead>Lodged on</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reviewer</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.data.items.map((o) => {
                    const look = statusLook(OBJECTION_STATUS, o.status)
                    return (
                      <TableRow key={o.id}>
                        <TableCell>
                          <Link
                            href={objectionHref(o.id)}
                            className="font-mono text-[13px] underline underline-offset-4"
                          >
                            {o.objectionNumber}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div>{o.taxpayerName}</div>
                          {o.taxId ? (
                            <div className="font-mono text-xs text-muted-foreground">
                              {o.taxId}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <Link
                            href={`/assessment/assessments/${encodeURIComponent(o.assessmentId)}`}
                            className="font-mono text-[13px] underline underline-offset-4"
                          >
                            {o.assessmentNumber}
                          </Link>
                        </TableCell>
                        <TableCell>{formatDay(o.submittedOn)}</TableCell>
                        <TableCell>
                          <Badge variant={look.variant}>{look.label}</Badge>
                        </TableCell>
                        <TableCell>
                          {o.reviewOfficerName ?? (
                            <span className="text-muted-foreground">
                              Nobody yet
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {params.page * SIZE + 1} to{" "}
                {Math.min(total, (params.page + 1) * SIZE)} of {total}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={params.page === 0}
                  onClick={() => set({ page: params.page - 1 })}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={params.page + 1 >= pages}
                  onClick={() => set({ page: params.page + 1 })}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </PermissionGate>
  )
}
