"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useMemo, useState } from "react"

import { IsoDatePicker } from "@/components/shared/iso-date-picker"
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
import { normaliseError } from "@/lib/api/client"
import { formatDay } from "@/lib/format-day"
import { formatAmount } from "@/lib/money"
import { queryKeys } from "@/lib/query-keys"
import { cn } from "@/lib/utils"
import { fetchLedger } from "@/features/tax-accounts/api/tax-accounts-api"
import {
  ledgerLinks,
  shortBalance,
} from "@/features/tax-accounts/lib/ledger-display"
import type {
  LedgerEntry,
  LedgerFilters,
  TaxTypeBalance,
} from "@/features/tax-accounts/types"

const ALL = "__all__"
const SIZE = 50

/**
 * The ledger (TASK-F905): every line, oldest first, with a running balance that counts earlier
 * pages too. Lines are never edited; a reversed one is struck through and linked to its reversal.
 */
export function Ledger({
  accountId,
  taxTypes,
  filters,
  onFiltersChange,
}: {
  accountId: string
  taxTypes: TaxTypeBalance[]
  filters: LedgerFilters
  onFiltersChange: (next: LedgerFilters) => void
}) {
  const [page, setPage] = useState(0)
  const [yearText, setYearText] = useState(
    filters.year ? String(filters.year) : ""
  )
  const params = { ...filters, page, size: SIZE }
  const query = useQuery({
    queryKey: queryKeys.taxAccounts.ledger(accountId, { ...params }),
    queryFn: () => fetchLedger(accountId, params),
    placeholderData: keepPreviousData,
  })
  const change = (next: LedgerFilters) => {
    setPage(0)
    onFiltersChange(next)
  }
  const filterError =
    query.isError &&
    normaliseError(query.error).messageKey === "tax-account.filter.invalid"
      ? normaliseError(query.error).message
      : null
  const data = query.data?.ledger.entries
  const entries = useMemo(() => data ?? [], [data])
  const onPage = useMemo(
    () => new Map(entries.map((e) => [e.id, e])),
    [entries]
  )
  const total = query.data?.meta.total ?? 0
  const pages = Math.max(1, Math.ceil(total / SIZE))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field className="w-56">
          <FieldLabel htmlFor="ledger-tax-type">Tax type</FieldLabel>
          <Select
            value={filters.taxTypeId ?? ALL}
            onValueChange={(v) =>
              change({ ...filters, taxTypeId: v === ALL ? undefined : v })
            }
          >
            <SelectTrigger id="ledger-tax-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>All tax types</SelectItem>
                {taxTypes.map((t) => (
                  <SelectItem key={t.taxTypeId} value={t.taxTypeId}>
                    {t.taxTypeName} ({t.taxTypeCode})
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field className="w-32">
          <FieldLabel htmlFor="ledger-year">Tax year</FieldLabel>
          <Input
            id="ledger-year"
            inputMode="numeric"
            placeholder="All"
            value={yearText}
            onChange={(e) => setYearText(e.target.value)}
            onBlur={() => {
              const year = /^\d{4}$/.test(yearText)
                ? Number(yearText)
                : undefined
              if (year !== filters.year) change({ ...filters, year })
              if (!year) setYearText("")
            }}
          />
        </Field>
        <Field className="w-44" data-invalid={Boolean(filterError)}>
          <FieldLabel htmlFor="ledger-from">From</FieldLabel>
          <IsoDatePicker
            id="ledger-from"
            value={filters.from}
            onChange={(v) => change({ ...filters, from: v || undefined })}
            invalid={Boolean(filterError)}
            placeholder="Any day"
          />
        </Field>
        <Field className="w-44" data-invalid={Boolean(filterError)}>
          <FieldLabel htmlFor="ledger-to">To</FieldLabel>
          <IsoDatePicker
            id="ledger-to"
            value={filters.to}
            onChange={(v) => change({ ...filters, to: v || undefined })}
            invalid={Boolean(filterError)}
            placeholder="Any day"
          />
        </Field>
        {filters.taxTypeId || filters.year || filters.from || filters.to ? (
          <Button
            variant="ghost"
            onClick={() => {
              setYearText("")
              change({})
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </div>
      {filterError ? (
        <p role="alert" className="text-sm text-destructive">
          {filterError}
        </p>
      ) : null}

      {query.isError && !filterError ? (
        <LoadError
          error={query.error}
          what="the ledger"
          onRetry={() => query.refetch()}
        />
      ) : query.isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : entries.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyTitle>No entries</EmptyTitle>
            <EmptyDescription>
              {filters.taxTypeId || filters.year || filters.from || filters.to
                ? "No line matches these filters."
                : "Nothing has been posted to this account yet."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {filters.from ? (
            <p className="text-sm">
              Opening balance{" "}
              <span className="font-medium tabular-nums">
                {shortBalance(query.data!.ledger.openingBalance)}
              </span>
            </p>
          ) : null}
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Tax type</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Debit</TableHead>
                  <TableHead className="text-right">Credit</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <LedgerRow key={entry.id} entry={entry} onPage={onPage} />
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">
              {total} {total === 1 ? "entry" : "entries"}, oldest first. A line
              is never changed: a mistake is undone by a reversal.
            </span>
            <span className="font-medium tabular-nums">
              Closing balance {shortBalance(query.data!.ledger.closingBalance)}
            </span>
          </div>
          {pages > 1 ? (
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Earlier
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page + 1} of {pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page + 1 >= pages}
                onClick={() => setPage(page + 1)}
              >
                Later
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}

function LedgerRow({
  entry,
  onPage,
}: {
  entry: LedgerEntry
  onPage: Map<string, LedgerEntry>
}) {
  const links = ledgerLinks(entry, onPage)
  const reversed = Boolean(links.reversedBy)
  const amount = formatAmount(entry.amount.amount)
  return (
    <TableRow
      id={`entry-${entry.id}`}
      className={cn(
        "scroll-mt-24 target:bg-info-soft",
        reversed && "text-muted-foreground"
      )}
    >
      <TableCell className="whitespace-nowrap tabular-nums">
        {formatDay(entry.effectiveDate)}
      </TableCell>
      <TableCell title={entry.taxTypeName}>{entry.taxTypeCode}</TableCell>
      <TableCell className="tabular-nums">{entry.taxYear}</TableCell>
      <TableCell className="min-w-56 whitespace-normal">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn(reversed && "line-through")}>
            {entry.description}
          </span>
          {reversed ? <Badge variant="secondary">Reversed</Badge> : null}
        </div>
        {links.reversedBy?.anchor ? (
          <a
            href={links.reversedBy.anchor}
            className="text-xs underline underline-offset-4"
          >
            See the reversal
          </a>
        ) : null}
        {links.undoes ? (
          links.undoes.anchor ? (
            <a
              href={links.undoes.anchor}
              className="text-xs underline underline-offset-4"
            >
              {links.undoes.text}
            </a>
          ) : (
            <span className="block text-xs text-muted-foreground">
              {links.undoes.text}
            </span>
          )
        ) : null}
        {links.pays ? (
          <span className="block text-xs text-muted-foreground">
            {links.pays}
          </span>
        ) : null}
      </TableCell>
      <TableCell>{entry.reference ?? "—"}</TableCell>
      <TableCell className="text-right tabular-nums">
        {entry.direction === "DEBIT" ? amount : ""}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {entry.direction === "CREDIT" ? amount : ""}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap tabular-nums">
        {shortBalance(entry.runningBalance)}
      </TableCell>
    </TableRow>
  )
}
