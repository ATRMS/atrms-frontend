"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { PlusIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { LoadError } from "@/components/shared/load-error"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import {
  RETURN_STATUS,
  statusLook,
  type ReturnStatus,
} from "@/features/assessment/lib/status-display"
import { fetchReturns } from "@/features/returns/api/returns-api"
import type { ReturnListParams } from "@/features/returns/types"

const ALL = "__all__"
const SIZE = 20
const STATUSES = Object.keys(RETURN_STATUS) as ReturnStatus[]

/** The list's filters and page, kept in the address (TASK-F1001). */
export function returnListParamsFrom(
  params: URLSearchParams
): ReturnListParams {
  const page = Number(params.get("page") ?? "0")
  const year = Number(params.get("taxYear"))
  const status = params.get("status")
  return {
    page: Number.isInteger(page) && page >= 0 ? page : 0,
    size: SIZE,
    taxYear: Number.isInteger(year) && year >= 2000 ? year : undefined,
    status: STATUSES.includes(status as ReturnStatus)
      ? (status as ReturnStatus)
      : undefined,
    late: params.get("late") === "true" ? true : undefined,
    taxpayerId: params.get("taxpayerId") ?? undefined,
  }
}

/** "Late", "On time" or nothing until it is filed. */
export function filingLabel(late: boolean | null): string | null {
  if (late === null) return null
  return late ? "Late" : "On time"
}

export const returnHref = (id: string) =>
  `/assessment/returns/${encodeURIComponent(id)}`

/** Returns (TASK-F1001): PIT returns in the user's offices, with how each was filed. */
export function ReturnsPage() {
  const search = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const canFile = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.returnFile)
  )
  const params = returnListParamsFrom(search)
  const query = useQuery({
    queryKey: queryKeys.returns.list({ ...params }),
    queryFn: () => fetchReturns(params),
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
      permission={PermissionCodes.returnRead}
      fallback={<PermissionDeniedFallback resourceLabel="Returns" />}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Returns"
          description="PIT returns taken from taxpayers or at the counter. A filed return is accepted by another officer before an assessment adopts it."
          action={
            canFile ? (
              <Button asChild>
                <Link href="/assessment/returns/new">
                  <PlusIcon data-icon="inline-start" />
                  Capture a return
                </Link>
              </Button>
            ) : null
          }
        />
        <div className="flex flex-wrap items-end gap-3">
          <Field className="w-56">
            <FieldLabel htmlFor="returns-status">Status</FieldLabel>
            <Select
              value={params.status ?? ALL}
              onValueChange={(v) => set({ status: v })}
            >
              <SelectTrigger id="returns-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>All statuses</SelectItem>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {RETURN_STATUS[s].label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field className="w-36">
            <FieldLabel htmlFor="returns-year">Tax year</FieldLabel>
            <Input
              id="returns-year"
              inputMode="numeric"
              placeholder="All years"
              defaultValue={params.taxYear ?? ""}
              onBlur={(e) => set({ taxYear: e.target.value.trim() })}
              onKeyDown={(e) => {
                if (e.key === "Enter")
                  set({ taxYear: e.currentTarget.value.trim() })
              }}
            />
          </Field>
          <Field orientation="horizontal" className="w-auto pb-2">
            <Checkbox
              id="returns-late"
              checked={params.late === true}
              onCheckedChange={(c) => set({ late: c === true ? "true" : "" })}
            />
            <FieldLabel htmlFor="returns-late" className="font-normal">
              Late only
            </FieldLabel>
          </Field>
        </div>

        {query.isError ? (
          <LoadError
            error={query.error}
            what="the returns"
            onRetry={() => query.refetch()}
          />
        ) : query.isPending ? (
          <Skeleton className="h-72 w-full" />
        ) : query.data.items.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyTitle>No returns</EmptyTitle>
              <EmptyDescription>
                No return in your offices matches these filters.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Return</TableHead>
                    <TableHead>Taxpayer</TableHead>
                    <TableHead>Year</TableHead>
                    <TableHead>Filed on</TableHead>
                    <TableHead>Filing</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assessment</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.data.items.map((r) => {
                    const look = statusLook(RETURN_STATUS, r.status)
                    const filing = filingLabel(r.late)
                    return (
                      <TableRow key={r.id}>
                        <TableCell>
                          <Link
                            href={returnHref(r.id)}
                            className="font-mono text-[13px] underline underline-offset-4"
                          >
                            {r.returnNumber}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div>{r.taxpayerName}</div>
                          {r.taxId ? (
                            <div className="font-mono text-xs text-muted-foreground">
                              {r.taxId}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {r.taxYear}
                        </TableCell>
                        <TableCell>
                          {r.filedOn ? formatDay(r.filedOn) : ""}
                        </TableCell>
                        <TableCell>
                          {filing ? (
                            <Badge variant={r.late ? "pending" : "success"}>
                              {filing}
                            </Badge>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <Badge variant={look.variant}>{look.label}</Badge>
                        </TableCell>
                        <TableCell>
                          {r.assessmentId ? (
                            <Link
                              href={`/assessment/assessments/${encodeURIComponent(r.assessmentId)}`}
                              className="underline underline-offset-4"
                            >
                              Open
                            </Link>
                          ) : (
                            <span className="text-muted-foreground">None</span>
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
