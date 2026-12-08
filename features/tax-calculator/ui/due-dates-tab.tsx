"use client"

import { useQuery } from "@tanstack/react-query"
import { useState } from "react"

import { LoadError } from "@/components/shared/load-error"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { fetchDueDates } from "@/features/tax-calculator/api/tax-calculator-api"
import {
  formatPeriod,
  OBLIGATION_FROM,
  OBLIGATION_LABELS,
} from "@/features/tax-calculator/lib/display"
import type { Obligation } from "@/features/tax-calculator/types"
import { ParametersUsed } from "@/features/tax-calculator/ui/result-parts"

const ALL = "__all__"

/** Due dates tab (TASK-F904): the year's due dates, PRD Appendix A.5. */
export function DueDatesTab() {
  const [yearText, setYearText] = useState(String(new Date().getFullYear()))
  const [obligation, setObligation] = useState<Obligation | typeof ALL>(ALL)
  const year = Number(yearText)
  const valid = /^\d{4}$/.test(yearText) && year >= 2000 && year <= 2100
  const query = useQuery({
    queryKey: queryKeys.tax.dueDates(year),
    queryFn: () => fetchDueDates(year),
    enabled: valid,
    staleTime: 5 * 60 * 1000,
  })
  const rows = (query.data?.dueDates ?? []).filter(
    (d) => obligation === ALL || d.obligation === obligation
  )
  const kinds = [
    ...new Set((query.data?.dueDates ?? []).map((d) => d.obligation)),
  ]

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <Field className="w-32" data-invalid={!valid}>
            <FieldLabel htmlFor="due-year">Year</FieldLabel>
            <Input
              id="due-year"
              inputMode="numeric"
              value={yearText}
              onChange={(e) => setYearText(e.target.value)}
              aria-invalid={!valid}
            />
          </Field>
          <Field className="w-72">
            <FieldLabel htmlFor="due-obligation">Obligation</FieldLabel>
            <Select
              value={obligation}
              onValueChange={(v) => setObligation(v as Obligation)}
            >
              <SelectTrigger id="due-obligation" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>All obligations</SelectItem>
                  {kinds.map((k) => (
                    <SelectItem key={k} value={k}>
                      {OBLIGATION_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </div>
        {!valid ? (
          <p className="text-sm text-destructive">
            Enter a year from 2000 to 2100.
          </p>
        ) : query.isError ? (
          <LoadError
            error={query.error}
            what="the due dates"
            onRetry={() => query.refetch()}
          />
        ) : query.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Due date</TableHead>
                  <TableHead>Obligation</TableHead>
                  <TableHead>Period</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((d) => (
                  <TableRow key={`${d.obligation}-${d.period}`}>
                    <TableCell className="tabular-nums">
                      {formatDay(d.dueDate)}
                    </TableCell>
                    <TableCell>{OBLIGATION_LABELS[d.obligation]}</TableCell>
                    <TableCell>{formatPeriod(d.period)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
      {query.data ? (
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Counted from an event</CardTitle>
              <CardDescription>
                These run from the day something happens, not from a date in the
                year.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="flex flex-col divide-y text-sm">
                {query.data.fromEvents.map((e) => (
                  <div
                    key={e.obligation}
                    className="flex justify-between gap-4 py-2"
                  >
                    <dt>{OBLIGATION_LABELS[e.obligation]}</dt>
                    <dd className="font-medium whitespace-nowrap">
                      {e.days} days {OBLIGATION_FROM[e.obligation] ?? ""}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
          <ParametersUsed parameters={query.data.parameters} />
        </div>
      ) : null}
    </div>
  )
}
