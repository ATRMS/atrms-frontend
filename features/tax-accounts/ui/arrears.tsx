"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import Link from "next/link"
import {
  ChevronDownIcon,
  ChevronRightIcon,
  InfoIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Fragment, useState } from "react"

import { IsoDatePicker } from "@/components/shared/iso-date-picker"
import { LoadError } from "@/components/shared/load-error"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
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
import { formatAmount, formatNaira } from "@/lib/money"
import { queryKeys } from "@/lib/query-keys"
import { fetchArrears } from "@/features/tax-accounts/api/tax-accounts-api"
import type {
  ArrearLine,
  Arrears as ArrearsData,
} from "@/features/tax-accounts/types"
import {
  ParametersUsed,
  PeriodTable,
} from "@/features/tax-calculator/ui/result-parts"

/**
 * The arrears (TASK-F906): everything still owed on a day, with the late-payment penalty and
 * interest worked out to that day. The charges are worked out when read, not posted.
 */
export function Arrears({ accountId }: { accountId: string }) {
  const [asOf, setAsOf] = useState<string | undefined>(undefined)
  const query = useQuery({
    queryKey: queryKeys.taxAccounts.arrears(accountId, asOf),
    queryFn: () => fetchArrears(accountId, asOf),
    placeholderData: keepPreviousData,
  })
  return (
    <div className="flex flex-col gap-4">
      <Field className="w-48">
        <FieldLabel htmlFor="arrears-as-of">As of</FieldLabel>
        <IsoDatePicker
          id="arrears-as-of"
          value={asOf ?? query.data?.asOf}
          onChange={(v) => setAsOf(v || undefined)}
          invalid={false}
          placeholder="Today"
        />
      </Field>
      {query.isError ? (
        <LoadError
          error={query.error}
          what="the arrears"
          onRetry={() => query.refetch()}
        />
      ) : query.isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <ArrearsView data={query.data} />
      )}
    </div>
  )
}

export function ArrearsView({ data }: { data: ArrearsData }) {
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  if (!data.lines.length)
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>
            Nothing is outstanding on {formatDay(data.asOf)}
          </EmptyTitle>
          <EmptyDescription>
            Every amount due by then has been paid or credited.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )

  const unavailable = data.chargesUnavailable
  return (
    <div className="flex flex-col gap-4">
      {unavailable ? (
        <Alert variant="warning">
          <TriangleAlertIcon aria-hidden />
          <AlertTitle>Penalty and interest are not shown</AlertTitle>
          <AlertDescription className="flex flex-col gap-1">
            <span>
              {unavailable} has no approved value, so the charges can&apos;t be
              worked out. The balances are still right.
            </span>
            <Link
              href={`/admin/parameters/${encodeURIComponent(unavailable)}`}
              className="font-medium underline underline-offset-4"
            >
              Open {unavailable} in Statutory parameters
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <span className="sr-only">Interest periods</span>
              </TableHead>
              <TableHead>Tax type</TableHead>
              <TableHead>Year</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Due date</TableHead>
              <TableHead className="text-right">Due</TableHead>
              <TableHead className="text-right">Paid</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead>Overdue</TableHead>
              <TableHead className="text-right">Penalty</TableHead>
              <TableHead className="text-right">Interest</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.lines.map((line) => (
              <Fragment key={line.entryId}>
                <ArrearRow
                  line={line}
                  open={open.has(line.entryId)}
                  onToggle={() => toggle(line.entryId)}
                />
                {open.has(line.entryId) ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell />
                    <TableCell colSpan={11} className="pb-4 whitespace-normal">
                      <PeriodTable
                        periods={line.interestPeriods}
                        totalLabel="Interest"
                        total={line.interest}
                      />
                    </TableCell>
                  </TableRow>
                ) : null}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-3 rounded-lg border bg-card px-5 py-4">
        <Figure label="Balance" value={formatNaira(data.balance)} />
        <Figure
          label="Of which overdue"
          value={formatNaira(data.overdueBalance)}
        />
        <Figure
          label="Penalty"
          value={data.penalty ? formatNaira(data.penalty) : "—"}
        />
        <Figure
          label="Interest"
          value={data.interest ? formatNaira(data.interest) : "—"}
        />
        <Figure label="Total" value={formatNaira(data.total)} strong />
      </dl>
      {!unavailable ? (
        <Alert>
          <InfoIcon aria-hidden />
          <AlertDescription>
            Penalty and interest are worked out to {formatDay(data.asOf)}; they
            are not yet charged to the account.
          </AlertDescription>
        </Alert>
      ) : null}
      <ParametersUsed parameters={data.parameters} />
    </div>
  )
}

function Figure({
  label,
  value,
  strong,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={
          strong
            ? "text-lg font-semibold tabular-nums"
            : "font-medium tabular-nums"
        }
      >
        {value}
      </dd>
    </div>
  )
}

function ArrearRow({
  line,
  open,
  onToggle,
}: {
  line: ArrearLine
  open: boolean
  onToggle: () => void
}) {
  const carriedOver =
    line.type === "OPENING_BALANCE" && line.penaltyRate === null
  const dash = (v: { amount: string } | null) =>
    v ? formatAmount(v.amount) : "—"
  return (
    <TableRow>
      <TableCell>
        {line.interestPeriods.length ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} the interest periods for ${line.reference ?? line.taxTypeCode}`}
            onClick={onToggle}
          >
            {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
          </Button>
        ) : null}
      </TableCell>
      <TableCell title={line.taxTypeName}>{line.taxTypeCode}</TableCell>
      <TableCell className="tabular-nums">{line.taxYear}</TableCell>
      <TableCell>{line.reference ?? "—"}</TableCell>
      <TableCell className="whitespace-nowrap">
        {formatDay(line.dueDate)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {formatAmount(line.amountDue.amount)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {formatAmount(line.paid.amount)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {formatAmount(line.balance.amount)}
      </TableCell>
      <TableCell>
        {line.overdue ? (
          <Badge variant="pending">{line.daysOverdue} days overdue</Badge>
        ) : (
          <Badge variant="info">Due {formatDay(line.dueDate)}</Badge>
        )}
        {carriedOver ? (
          <span className="mt-1 block text-xs text-muted-foreground">
            Carried over: no new charges
          </span>
        ) : null}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {dash(line.penalty)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {dash(line.interest)}
      </TableCell>
      <TableCell className="text-right font-medium tabular-nums">
        {formatAmount(line.total.amount)}
      </TableCell>
    </TableRow>
  )
}
