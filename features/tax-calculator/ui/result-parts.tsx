"use client"

import Link from "next/link"
import { CircleAlertIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { describeError } from "@/lib/api/describe-error"
import { normaliseError } from "@/lib/api/client"
import { formatDay } from "@/lib/format-day"
import { formatAmount, formatRate, type Money } from "@/lib/money"
import { cn } from "@/lib/utils"
import { formatParameterUsed } from "@/features/tax-calculator/lib/display"
import type {
  BandRow,
  ChargePeriod,
  ParameterUsed,
} from "@/features/tax-calculator/types"

/** The right-hand card of every tab: the answer, or a word on what to do first. */
export function ResultCard({
  description,
  children,
}: {
  description?: string
  children: ReactNode
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Result</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-5">{children}</CardContent>
    </Card>
  )
}

export function NoResultYet({
  what = "Fill in the form and press Calculate.",
}: {
  what?: string
}) {
  return (
    <Empty className="border border-dashed">
      <EmptyHeader>
        <EmptyTitle>Nothing worked out yet</EmptyTitle>
        <EmptyDescription>{what} Nothing is saved.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** A numbered list of steps that matches PRD Appendix A line by line. */
export function Steps({
  start = 1,
  children,
}: {
  start?: number
  children: ReactNode
}) {
  return (
    <ol start={start} className="flex flex-col divide-y">
      {children}
    </ol>
  )
}

export function Step({
  n,
  label,
  value,
  detail,
  strong = false,
  children,
}: {
  n: number
  label: string
  value?: Money | string | null
  detail?: ReactNode
  strong?: boolean
  children?: ReactNode
}) {
  const shown =
    value === undefined || value === null
      ? null
      : typeof value === "string"
        ? value
        : formatAmount(value.amount)
  return (
    <li className="grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-start gap-3 py-2.5">
      <span
        aria-hidden
        className="flex size-6 items-center justify-center rounded-full bg-info-soft text-xs font-semibold text-primary"
      >
        {n}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <span
          className={cn("text-sm", strong ? "font-semibold" : "font-medium")}
        >
          <span className="sr-only">Step {n}: </span>
          {label}
        </span>
        {detail ? (
          <span className="text-xs text-muted-foreground">{detail}</span>
        ) : null}
        {children}
      </div>
      {shown !== null ? (
        <span
          className={cn(
            "text-sm tabular-nums",
            strong ? "font-semibold" : "font-medium"
          )}
        >
          {shown}
        </span>
      ) : (
        <span />
      )}
    </li>
  )
}

/** The emphasised figure a tab ends on: amount payable, monthly PAYE, total due. */
export function Highlight({
  label,
  value,
  detail,
}: {
  label: string
  value: string
  detail?: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal/40 bg-teal/10 px-4 py-3">
      <div className="flex flex-col">
        <span className="font-semibold">{label}</span>
        {detail ? (
          <span className="text-xs text-muted-foreground">{detail}</span>
        ) : null}
      </div>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
    </div>
  )
}

/** Tax by band. A band with no income stays, in grey: the officer sees every band. */
export function BandTable({
  bands,
  total,
}: {
  bands: BandRow[]
  total: Money
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-right">From</TableHead>
            <TableHead className="text-right">Up to</TableHead>
            <TableHead className="text-right">Rate</TableHead>
            <TableHead className="text-right">Income in band</TableHead>
            <TableHead className="text-right">Tax</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bands.map((band) => {
            const empty = /^0+(\.0+)?$/.test(band.income.amount)
            return (
              <TableRow
                key={band.from.amount}
                className={cn("tabular-nums", empty && "text-muted-foreground")}
              >
                <TableCell className="text-right">
                  {formatAmount(band.from.amount)}
                </TableCell>
                <TableCell className="text-right">
                  {band.upTo ? formatAmount(band.upTo.amount) : "and above"}
                </TableCell>
                <TableCell className="text-right">
                  {formatRate(band.rate)}
                </TableCell>
                <TableCell className="text-right">
                  {formatAmount(band.income.amount)}
                </TableCell>
                <TableCell className="text-right">
                  {formatAmount(band.tax.amount)}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={4} className="text-right">
              Total
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatAmount(total.amount)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}

/** Days at a yearly rate: interest periods, and a failure to remit's charge periods. */
export function PeriodTable({
  periods,
  totalLabel,
  total,
}: {
  periods: ChargePeriod[]
  totalLabel: string
  total: Money | null
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>From</TableHead>
            <TableHead>To</TableHead>
            <TableHead className="text-right">Days</TableHead>
            <TableHead className="text-right">Yearly rate</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {periods.map((period) => (
            <TableRow key={period.from} className="tabular-nums">
              <TableCell>{formatDay(period.from)}</TableCell>
              <TableCell>{formatDay(period.to)}</TableCell>
              <TableCell className="text-right">{period.days}</TableCell>
              <TableCell className="text-right">
                {formatRate(period.rate)}
              </TableCell>
              <TableCell className="text-right">
                {formatAmount(period.amount.amount)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={4} className="text-right">
              {totalLabel}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatAmount(total?.amount)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}

/** Under every result: the statutory parameter versions it used, each linking to its page. */
export function ParametersUsed({
  parameters,
}: {
  parameters: ParameterUsed[]
}) {
  if (!parameters.length) return null
  return (
    <section aria-labelledby="parameters-used" className="flex flex-col gap-2">
      <h3 id="parameters-used" className="text-sm font-semibold">
        Parameters used
      </h3>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Version</TableHead>
              <TableHead>Value</TableHead>
              <TableHead>In force from</TableHead>
              <TableHead>Source</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {parameters.map((p) => (
              <TableRow key={`${p.code}-${p.version}`}>
                <TableCell>
                  <Link
                    href={`/admin/parameters/${encodeURIComponent(p.code)}?version=${p.version}`}
                    className="font-mono text-xs underline-offset-4 hover:underline"
                  >
                    {p.code}
                  </Link>
                </TableCell>
                <TableCell>v{p.version}</TableCell>
                <TableCell className="tabular-nums">
                  {formatParameterUsed(p)}
                </TableCell>
                <TableCell>{formatDay(p.effectiveFrom)}</TableCell>
                <TableCell className="max-w-64 whitespace-normal text-muted-foreground">
                  {p.sourceReference ?? "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}

const NONE_IN_FORCE = "master-data.parameter.none-in-force"

/**
 * A refusal that belongs above the result rather than under a field: a statutory parameter with no
 * approved value on the day (409), or a calculation the backend can't do with what was given.
 */
export function CalculationError({ error }: { error: unknown }) {
  const api = normaliseError(error)
  const missingParameter = api.messageKey === NONE_IN_FORCE
  const view = describeError(error)
  return (
    <Alert variant={missingParameter ? "warning" : "destructive"}>
      <CircleAlertIcon aria-hidden />
      <AlertTitle>
        {missingParameter
          ? "A statutory parameter is missing"
          : "The calculation can't be done"}
      </AlertTitle>
      <AlertDescription className="flex flex-col gap-1">
        <span>{view.message}</span>
        {missingParameter ? (
          <Link
            href="/admin/parameters"
            className="font-medium underline underline-offset-4"
          >
            Open Statutory parameters
          </Link>
        ) : null}
        {view.traceId && !missingParameter ? (
          <span className="text-xs">Reference: {view.traceId}</span>
        ) : null}
      </AlertDescription>
    </Alert>
  )
}

/** "Parameters in force on 31 Dec 2026". */
export function parametersOn(day: string) {
  return `Parameters in force on ${formatDay(day)}`
}
