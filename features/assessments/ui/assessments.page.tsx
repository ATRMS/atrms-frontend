"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { InfoIcon, PlusIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { PageHeader } from "@/components/layout/page-header"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { LoadError } from "@/components/shared/load-error"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatNaira } from "@/lib/money"
import { queryKeys } from "@/lib/query-keys"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import {
  ASSESSMENT_STATUS,
  ASSESSMENT_TYPE,
  statusLook,
  type AssessmentStatus,
} from "@/features/assessment/lib/status-display"
import { fetchAssessments } from "@/features/assessments/api/assessments-api"
import type {
  AssessmentListParams,
  AssessmentType,
} from "@/features/assessments/types"
import { NewAssessmentDialog } from "@/features/assessments/ui/new-assessment-dialog"

const ALL = "__all__"
const SIZE = 20
const STATUSES = Object.keys(ASSESSMENT_STATUS) as AssessmentStatus[]
const TYPES = Object.keys(ASSESSMENT_TYPE) as AssessmentType[]

/** The list's tab, filters and page, kept in the address (TASK-F1004). */
export function assessmentListParamsFrom(
  params: URLSearchParams
): AssessmentListParams {
  const page = Number(params.get("page") ?? "0")
  const year = Number(params.get("taxYear"))
  const status = params.get("status")
  const type = params.get("type")
  return {
    page: Number.isInteger(page) && page >= 0 ? page : 0,
    size: SIZE,
    taxYear: Number.isInteger(year) && year >= 2000 ? year : undefined,
    status: STATUSES.includes(status as AssessmentStatus)
      ? (status as AssessmentStatus)
      : undefined,
    type: TYPES.includes(type as AssessmentType)
      ? (type as AssessmentType)
      : undefined,
    taxpayerId: params.get("taxpayerId") ?? undefined,
    unassigned: params.get("tab") === "waiting" ? true : undefined,
  }
}

export const assessmentHref = (id: string) =>
  `/assessment/assessments/${encodeURIComponent(id)}`

/** Assessments (TASK-F1004): every individual assessment in the user's offices, and the queue. */
export function AssessmentsPage() {
  const search = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [creating, setCreating] = useState(false)
  const canCreate = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.assessmentCreate)
  )
  const params = assessmentListParamsFrom(search)
  const query = useQuery({
    queryKey: queryKeys.assessments.list({ ...params }),
    queryFn: () => fetchAssessments(params),
    placeholderData: keepPreviousData,
  })
  // The queue's count, for the tab, whichever tab is open.
  const waiting = useQuery({
    queryKey: queryKeys.assessments.list({
      page: 0,
      size: 1,
      unassigned: true,
    }),
    queryFn: () => fetchAssessments({ page: 0, size: 1, unassigned: true }),
    enabled: canCreate,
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
  const onWaiting = params.unassigned === true

  return (
    <PermissionGate
      permission={PermissionCodes.assessmentRead}
      fallback={<PermissionDeniedFallback resourceLabel="Assessments" />}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Assessments"
          description="Every individual assessment in your offices."
          action={
            canCreate ? (
              <Button onClick={() => setCreating(true)}>
                <PlusIcon data-icon="inline-start" />
                New assessment
              </Button>
            ) : null
          }
        />
        {canCreate ? (
          <Tabs
            value={onWaiting ? "waiting" : "all"}
            onValueChange={(v) => set({ tab: v === "waiting" ? v : "" })}
          >
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="waiting">
                Waiting to be taken
                {waiting.data ? ` (${waiting.data.meta.total})` : ""}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        ) : null}
        {onWaiting ? (
          <Alert>
            <InfoIcon aria-hidden />
            <AlertDescription>
              A revised assessment from an objection waits here. The first
              Assessment Officer of the office to save or submit it becomes its
              maker; the officers who reviewed or decided the objection
              can&apos;t.
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap items-end gap-3">
          <Field className="w-52">
            <FieldLabel htmlFor="assessments-status">Status</FieldLabel>
            <Select
              value={params.status ?? ALL}
              onValueChange={(v) => set({ status: v })}
            >
              <SelectTrigger id="assessments-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>All statuses</SelectItem>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {ASSESSMENT_STATUS[s].label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field className="w-52">
            <FieldLabel htmlFor="assessments-type">Type</FieldLabel>
            <Select
              value={params.type ?? ALL}
              onValueChange={(v) => set({ type: v })}
            >
              <SelectTrigger id="assessments-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>All types</SelectItem>
                  {TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {ASSESSMENT_TYPE[t]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field className="w-36">
            <FieldLabel htmlFor="assessments-year">Tax year</FieldLabel>
            <Input
              id="assessments-year"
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
        </div>

        {query.isError ? (
          <LoadError
            error={query.error}
            what="the assessments"
            onRetry={() => query.refetch()}
          />
        ) : query.isPending ? (
          <Skeleton className="h-72 w-full" />
        ) : query.data.items.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyTitle>
                {onWaiting ? "Nothing is waiting" : "No assessments"}
              </EmptyTitle>
              <EmptyDescription>
                {onWaiting
                  ? "No revised assessment is waiting to be taken in your offices."
                  : "No assessment in your offices matches these filters."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Assessment</TableHead>
                    <TableHead>Taxpayer</TableHead>
                    <TableHead>Year</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount payable</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.data.items.map((a) => {
                    const look = statusLook(ASSESSMENT_STATUS, a.status)
                    return (
                      <TableRow key={a.id}>
                        <TableCell>
                          <Link
                            href={assessmentHref(a.id)}
                            className="font-mono text-[13px] underline underline-offset-4"
                          >
                            {a.assessmentNumber}
                          </Link>
                          {a.makerId === null ? (
                            <div className="text-xs text-muted-foreground">
                              Nobody has taken it yet
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <div>{a.taxpayerName}</div>
                          {a.taxId ? (
                            <div className="font-mono text-xs text-muted-foreground">
                              {a.taxId}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {a.taxYear}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-2">
                            {ASSESSMENT_TYPE[a.type] ?? a.type}
                            {a.objectionNumber ? (
                              <Badge variant="info">
                                From objection {a.objectionNumber}
                              </Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={look.variant}>{look.label}</Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNaira(a.amountPayable)}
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
        {creating ? (
          <NewAssessmentDialog open onOpenChange={setCreating} />
        ) : null}
      </div>
    </PermissionGate>
  )
}
