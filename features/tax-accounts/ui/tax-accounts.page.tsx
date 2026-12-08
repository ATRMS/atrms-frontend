"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { IsoDatePicker } from "@/components/shared/iso-date-picker"
import { LoadError } from "@/components/shared/load-error"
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
import { formatBalance, formatNaira } from "@/lib/money"
import { lookupsQueryOptions } from "@/lib/query/lookups"
import { queryKeys } from "@/lib/query-keys"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { categoryLabel } from "@/features/taxpayers/lib/taxpayer-display"
import { fetchTaxAccounts } from "@/features/tax-accounts/api/tax-accounts-api"
import type {
  TaxAccountListParams,
  TaxAccountRow,
} from "@/features/tax-accounts/types"

const ALL = "__all__"
const SIZE = 20
const CATEGORIES = ["INDIVIDUAL", "CORPORATE", "STATE_AGENCY"] as const

/** The list's filters and page, kept in the address so a link or a reload keeps them. */
export function listParamsFrom(params: URLSearchParams): TaxAccountListParams {
  const category = params.get("category")
  const page = Number(params.get("page") ?? "0")
  return {
    page: Number.isInteger(page) && page >= 0 ? page : 0,
    size: SIZE,
    category: CATEGORIES.includes(category as (typeof CATEGORIES)[number])
      ? (category as TaxAccountRow["category"])
      : undefined,
    taxOfficeId: params.get("taxOffice") ?? undefined,
    asOf: params.get("asOf") ?? undefined,
  }
}

/** Where a row leads: the taxpayer's page, open on the Tax Account tab. */
export function accountHref(row: Pick<TaxAccountRow, "taxpayerId">) {
  return `/admin/taxpayers/open/${encodeURIComponent(row.taxpayerId)}?tab=tax-account`
}

/**
 * Tax Accounts (TASK-F908): every account in the user's offices with its balance on a day, and the
 * totals of every account the filter matches, not just the page. No free-text search: the
 * Taxpayer Registry has it.
 */
export function TaxAccountsPage() {
  const search = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const params = listParamsFrom(search)
  const offices = useQuery(lookupsQueryOptions(["taxOffices"]))
  const query = useQuery({
    queryKey: queryKeys.taxAccounts.list({ ...params }),
    queryFn: () => fetchTaxAccounts(params),
    placeholderData: keepPreviousData,
  })
  const officeName = (id: string | null) => {
    const office = offices.data?.taxOffices.find((o) => o.id === id)
    return office ? office.name : "—"
  }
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
  const list = query.data?.list
  const total = query.data?.meta.total ?? 0
  const pages = Math.max(1, Math.ceil(total / SIZE))

  return (
    <PermissionGate
      permission={PermissionCodes.taxAccountRead}
      fallback={<PermissionDeniedFallback resourceLabel="Tax Accounts" />}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Tax Accounts"
          description="Every Tax Account in your offices, with its balance on a day. The totals cover every account the filter matches."
        />
        <div className="flex flex-wrap items-end gap-3">
          <Field className="w-52">
            <FieldLabel htmlFor="accounts-category">Category</FieldLabel>
            <Select
              value={params.category ?? ALL}
              onValueChange={(v) => set({ category: v })}
            >
              <SelectTrigger id="accounts-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>All categories</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {categoryLabel(c)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field className="w-60">
            <FieldLabel htmlFor="accounts-office">Tax office</FieldLabel>
            <Select
              value={params.taxOfficeId ?? ALL}
              onValueChange={(v) => set({ taxOffice: v })}
            >
              <SelectTrigger id="accounts-office" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>All my offices</SelectItem>
                  {(offices.data?.taxOffices ?? []).map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field className="w-48">
            <FieldLabel htmlFor="accounts-as-of">As of</FieldLabel>
            <IsoDatePicker
              id="accounts-as-of"
              value={params.asOf ?? list?.asOf}
              onChange={(v) => set({ asOf: v })}
              invalid={false}
              placeholder="Today"
            />
          </Field>
        </div>

        {query.isError ? (
          <LoadError
            error={query.error}
            what="the Tax Accounts"
            onRetry={() => query.refetch()}
          />
        ) : query.isPending || !list ? (
          <Skeleton className="h-72 w-full" />
        ) : (
          <>
            <dl
              aria-label={`Totals on ${formatDay(list.asOf)}`}
              className="flex flex-wrap gap-x-12 gap-y-3 rounded-xl border bg-card px-5 py-4"
            >
              <div>
                <dt className="text-xs text-muted-foreground">Accounts</dt>
                <dd className="font-medium tabular-nums">{list.count}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Debits</dt>
                <dd className="font-medium tabular-nums">
                  {formatNaira(list.debits)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Credits</dt>
                <dd className="font-medium tabular-nums">
                  {formatNaira(list.credits)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Balance</dt>
                <dd className="text-lg font-semibold tabular-nums">
                  {formatBalance(list.balance, list.standing)}
                </dd>
              </div>
            </dl>
            {list.accounts.length === 0 ? (
              <Empty className="border border-dashed">
                <EmptyHeader>
                  <EmptyTitle>No Tax Accounts</EmptyTitle>
                  <EmptyDescription>
                    No account in your offices matches these filters. A Tax
                    Account opens when a registration is approved.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="overflow-x-auto rounded-lg border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Taxpayer</TableHead>
                      <TableHead>Tax ID</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Tax office</TableHead>
                      <TableHead className="text-right">Debits</TableHead>
                      <TableHead className="text-right">Credits</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {list.accounts.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <Link
                            href={accountHref(row)}
                            className="font-medium underline-offset-4 hover:underline"
                          >
                            {row.taxpayerName}
                          </Link>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {row.taxId}
                        </TableCell>
                        <TableCell>{categoryLabel(row.category)}</TableCell>
                        <TableCell>{officeName(row.taxOfficeId)}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNaira(row.debits)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNaira(row.credits)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap tabular-nums">
                          {formatBalance(row.balance, row.standing)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>A name opens the taxpayer on the Tax Account tab.</span>
              {pages > 1 ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={params.page === 0}
                    onClick={() => set({ page: params.page - 1 })}
                  >
                    Previous
                  </Button>
                  <span>
                    Page {params.page + 1} of {pages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={params.page + 1 >= pages}
                    onClick={() => set({ page: params.page + 1 })}
                  >
                    Next
                  </Button>
                </div>
              ) : (
                <span>
                  {total} {total === 1 ? "account" : "accounts"}
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </PermissionGate>
  )
}
