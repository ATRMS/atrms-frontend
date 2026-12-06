"use client"

import { useQuery } from "@tanstack/react-query"
import { DownloadIcon, PlusIcon } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDay } from "@/lib/format-day"
import { formatBalance, formatNaira } from "@/lib/money"
import { queryKeys } from "@/lib/query-keys"
import { cn } from "@/lib/utils"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import {
  fetchTaxAccount,
  fetchTaxpayerSummary,
} from "@/features/taxpayers/api/taxpayers-api"
import { OpeningBalanceDialog } from "@/features/tax-accounts/ui/opening-balance-dialog"
import { OpeningBalances } from "@/features/tax-accounts/ui/opening-balances"
import { Arrears } from "@/features/tax-accounts/ui/arrears"
import { Ledger } from "@/features/tax-accounts/ui/ledger"
import {
  StatementDialog,
  Statements,
} from "@/features/tax-accounts/ui/statements"
import type {
  LedgerFilters,
  OpeningBalance,
  TaxAccountBalances,
} from "@/features/tax-accounts/types"

/** The ledger's filters, kept in the address beside `?tab=tax-account` so a link reopens them. */
export function ledgerFiltersFrom(params: URLSearchParams): LedgerFilters {
  const year = params.get("year")
  return {
    taxTypeId: params.get("taxType") ?? undefined,
    year: year && /^\d{4}$/.test(year) ? Number(year) : undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  }
}

function useLedgerFilters(): [LedgerFilters, (next: LedgerFilters) => void] {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const set = (next: LedgerFilters) => {
    const query = new URLSearchParams(params.toString())
    const put = (key: string, value: string | number | undefined) =>
      value === undefined || value === ""
        ? query.delete(key)
        : query.set(key, String(value))
    put("taxType", next.taxTypeId)
    put("year", next.year)
    put("from", next.from)
    put("to", next.to)
    router.replace(`${pathname}?${query.toString()}`, { scroll: false })
  }
  return [ledgerFiltersFrom(params), set]
}

function BalancePanel({
  balances,
  selectedTaxType,
  onPickTaxType,
  onStatement,
  onAddOpeningBalance,
}: {
  balances: TaxAccountBalances
  selectedTaxType: string | undefined
  onPickTaxType: (id: string | undefined) => void
  onStatement: () => void
  /** Shown only to users with tax-account:opening-balance. */
  onAddOpeningBalance?: () => void
}) {
  const standingWord =
    balances.standing === "OWING"
      ? "owed"
      : balances.standing === "IN_CREDIT"
        ? "in credit"
        : ""
  const plain = formatBalance(balances.balance, balances.standing).replace(
    / (owed|in credit)$/,
    ""
  )
  return (
    <section
      aria-labelledby="balance-heading"
      className="flex flex-col gap-4 rounded-xl border bg-card p-4 md:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-3">
          <div>
            <h2 id="balance-heading" className="text-sm text-muted-foreground">
              Balance on {formatDay(balances.asOf)}
            </h2>
            <p className="text-3xl font-semibold tabular-nums">
              {plain}{" "}
              {standingWord ? (
                <span className="text-xl font-medium">{standingWord}</span>
              ) : null}
            </p>
          </div>
          <dl className="flex gap-8">
            <div>
              <dt className="text-xs text-muted-foreground">Debits</dt>
              <dd className="font-medium tabular-nums">
                {formatNaira(balances.debits)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Credits</dt>
              <dd className="font-medium tabular-nums">
                {formatNaira(balances.credits)}
              </dd>
            </div>
          </dl>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onStatement}>
            <DownloadIcon data-icon="inline-start" />
            Download statement
          </Button>
          {onAddOpeningBalance ? (
            <Button onClick={onAddOpeningBalance}>
              <PlusIcon data-icon="inline-start" />
              Add opening balance
            </Button>
          ) : null}
        </div>
      </div>
      {balances.byTaxType.length ? (
        <div
          className="flex flex-wrap gap-3"
          role="group"
          aria-label="Balance by tax type"
        >
          {balances.byTaxType.map((t) => {
            const selected = selectedTaxType === t.taxTypeId
            return (
              <button
                key={t.taxTypeId}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onPickTaxType(selected ? undefined : t.taxTypeId)
                }
                className={cn(
                  "flex min-w-52 cursor-pointer flex-col items-start gap-0.5 rounded-lg border px-4 py-3 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  selected && "border-primary bg-info-soft hover:bg-info-soft"
                )}
              >
                <span className="text-sm font-medium">
                  {t.taxTypeName}{" "}
                  <span className="font-normal text-muted-foreground">
                    · {t.taxTypeCode}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">
                  {formatBalance(t.balance, t.standing)}
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No entries yet.</p>
      )}
    </section>
  )
}

/**
 * The Tax Account tab (TASK-F905 to F907): balances, then the Ledger, Arrears and Statements.
 * The account id for every call is the one `GET /taxpayers/{id}/tax-account` gives.
 */
export function TaxAccountTab({ taxpayerId }: { taxpayerId: string }) {
  const account = useQuery({
    queryKey: queryKeys.taxpayers.taxAccount(taxpayerId),
    queryFn: () => fetchTaxAccount(taxpayerId),
  })
  const [filters, setFilters] = useLedgerFilters()
  const [view, setView] = useState("ledger")
  const [statementOpen, setStatementOpen] = useState(false)
  // null closes the dialog; "new" adds one; a record changes it.
  const [openingBalance, setOpeningBalance] = useState<
    OpeningBalance | "new" | null
  >(null)
  const canEnter = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.taxAccountOpeningBalance)
  )
  const summary = useQuery({
    queryKey: queryKeys.taxpayers.summary(taxpayerId),
    queryFn: () => fetchTaxpayerSummary(taxpayerId),
  })
  const taxpayerLabel = summary.data
    ? `${summary.data.displayName}${summary.data.taxId ? ` (${summary.data.taxId})` : ""}`
    : "this taxpayer"

  if (!account.data?.balances) return <Skeleton className="h-48 w-full" />
  const { id: accountId, balances } = account.data
  return (
    <div className="flex flex-col gap-6">
      <BalancePanel
        balances={balances}
        selectedTaxType={filters.taxTypeId}
        onPickTaxType={(taxTypeId) => {
          setFilters({ ...filters, taxTypeId })
          setView("ledger")
        }}
        onStatement={() => setStatementOpen(true)}
        onAddOpeningBalance={
          canEnter ? () => setOpeningBalance("new") : undefined
        }
      />
      <Tabs value={view} onValueChange={setView} className="gap-4">
        <TabsList>
          <TabsTrigger value="ledger">Ledger</TabsTrigger>
          <TabsTrigger value="arrears">Arrears</TabsTrigger>
          <TabsTrigger value="opening-balances">Opening balances</TabsTrigger>
          <TabsTrigger value="statements">Statements</TabsTrigger>
        </TabsList>
        <TabsContent value="ledger">
          <Ledger
            accountId={accountId}
            taxTypes={balances.byTaxType}
            filters={filters}
            onFiltersChange={setFilters}
          />
        </TabsContent>
        <TabsContent value="arrears">
          <Arrears accountId={accountId} />
        </TabsContent>
        <TabsContent value="opening-balances">
          <OpeningBalances accountId={accountId} onEdit={setOpeningBalance} />
        </TabsContent>
        <TabsContent value="statements">
          <Statements accountId={accountId} taxTypes={balances.byTaxType} />
        </TabsContent>
      </Tabs>
      {openingBalance !== null ? (
        <OpeningBalanceDialog
          key={openingBalance === "new" ? "new" : openingBalance.id}
          accountId={accountId}
          taxpayerLabel={taxpayerLabel}
          existing={openingBalance === "new" ? null : openingBalance}
          open
          onOpenChange={(open) => {
            if (!open) setOpeningBalance(null)
          }}
        />
      ) : null}
      <StatementDialog
        accountId={accountId}
        taxTypes={balances.byTaxType}
        open={statementOpen}
        onOpenChange={setStatementOpen}
      />
    </div>
  )
}
