"use client"

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import Link from "next/link"
import { useState } from "react"

import { LoadError } from "@/components/shared/load-error"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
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
import { errorText } from "@/lib/api/describe-error"
import { formatDay } from "@/lib/format-day"
import { formatNaira } from "@/lib/money"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { StatusHistory } from "@/features/workflow/ui/status-history"
import {
  actOnOpeningBalance,
  fetchOpeningBalances,
} from "@/features/tax-accounts/api/tax-accounts-api"
import {
  OPENING_BALANCE_STATUS,
  openingBalanceActions,
} from "@/features/tax-accounts/lib/opening-balance-display"
import type { OpeningBalance } from "@/features/tax-accounts/types"

/**
 * The Opening balances sub-tab (TASK-F909): every one entered for the account, newest first, every
 * status. A row opens in a side sheet with what its maker can still do.
 */
export function OpeningBalances({
  accountId,
  onEdit,
}: {
  accountId: string
  onEdit: (ob: OpeningBalance) => void
}) {
  const [page, setPage] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const query = useQuery({
    queryKey: [...queryKeys.taxAccounts.openingBalances(accountId), page],
    queryFn: () => fetchOpeningBalances(accountId, page),
    placeholderData: keepPreviousData,
  })
  const selected = query.data?.data.find((ob) => ob.id === selectedId) ?? null

  if (query.isError)
    return (
      <LoadError
        error={query.error}
        what="the opening balances"
        onRetry={() => query.refetch()}
      />
    )
  if (query.isPending) return <Skeleton className="h-40 w-full" />
  if (!query.data.data.length)
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>No opening balances</EmptyTitle>
          <EmptyDescription>
            Arrears from the old system are brought in here, one per tax type
            and year, each approved by a second officer.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  const pages = Math.max(1, Math.ceil(query.data.meta.total / 20))
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tax type</TableHead>
              <TableHead>Year</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Effective date</TableHead>
              <TableHead>Old reference</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Entered on</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.data.data.map((ob) => {
              const status = OPENING_BALANCE_STATUS[ob.status]
              return (
                <TableRow key={ob.id}>
                  <TableCell>
                    <button
                      type="button"
                      className="cursor-pointer font-medium underline-offset-4 hover:underline"
                      onClick={() => setSelectedId(ob.id)}
                    >
                      {ob.taxTypeCode}
                    </button>
                  </TableCell>
                  <TableCell className="tabular-nums">{ob.taxYear}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNaira(ob.amount)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDay(ob.effectiveDate)}
                  </TableCell>
                  <TableCell>{ob.legacyReference}</TableCell>
                  <TableCell>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDay(ob.createdAt.slice(0, 10))}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      {pages > 1 ? (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Newer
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
            Older
          </Button>
        </div>
      ) : null}
      <OpeningBalanceSheet
        accountId={accountId}
        ob={selected}
        onClose={() => setSelectedId(null)}
        onEdit={(ob) => {
          setSelectedId(null)
          onEdit(ob)
        }}
      />
    </div>
  )
}

function OpeningBalanceSheet({
  accountId,
  ob,
  onClose,
  onEdit,
}: {
  accountId: string
  ob: OpeningBalance | null
  onClose: () => void
  onEdit: (ob: OpeningBalance) => void
}) {
  const client = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id)
  const canEnter = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.taxAccountOpeningBalance)
  )
  const canApprove = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.taxAccountApprove)
  )
  const act = useMutation({
    mutationFn: (action: "submit" | "cancel") =>
      actOnOpeningBalance(accountId, ob!.id, action),
    onSuccess: (updated) => {
      notify.success(
        updated.status === "SUBMITTED"
          ? "Opening balance submitted. Another officer approves it from Approvals."
          : "Opening balance cancelled."
      )
      void client.invalidateQueries({
        queryKey: queryKeys.taxAccounts.openingBalances(accountId),
      })
    },
    onError: (error) => {
      notify.error(errorText(error))
      void client.invalidateQueries({
        queryKey: queryKeys.taxAccounts.openingBalances(accountId),
      })
    },
  })
  const allowed = ob
    ? openingBalanceActions(ob, userId, {
        enter: canEnter,
        approve: canApprove,
      })
    : null
  return (
    <Sheet
      open={Boolean(ob)}
      onOpenChange={(open) => (open ? null : onClose())}
    >
      <SheetContent className="flex flex-col gap-0 sm:max-w-md">
        {ob && allowed ? (
          <>
            <SheetHeader>
              <SheetTitle>
                Opening balance {ob.taxTypeCode} {ob.taxYear}
              </SheetTitle>
              <SheetDescription>
                <Badge variant={OPENING_BALANCE_STATUS[ob.status].variant}>
                  {OPENING_BALANCE_STATUS[ob.status].label}
                </Badge>
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-medium tabular-nums">
                  {formatNaira(ob.amount)}
                </dd>
                <dt className="text-muted-foreground">Effective date</dt>
                <dd>{formatDay(ob.effectiveDate)}</dd>
                <dt className="text-muted-foreground">Old reference</dt>
                <dd>{ob.legacyReference}</dd>
                <dt className="text-muted-foreground">Evidence</dt>
                <dd>{ob.evidenceAttachmentId ? "Attached" : "None yet"}</dd>
                <dt className="text-muted-foreground">Entered</dt>
                <dd>
                  {formatDay(ob.createdAt.slice(0, 10))}
                  {allowed.isMaker ? ", by you" : ""}
                </dd>
              </dl>
              {ob.status === "SUBMITTED" ? (
                <p className="text-sm">
                  {allowed.decide ? (
                    <Link
                      href={`/tax/opening-balances/${encodeURIComponent(ob.id)}`}
                      className="font-medium underline underline-offset-4"
                    >
                      Open it to approve, return or reject
                    </Link>
                  ) : (
                    "Waiting for another officer to approve it."
                  )}
                </p>
              ) : null}
              {ob.status === "APPROVED" ? (
                <p className="text-sm">
                  Posted to the ledger as an opening balance brought forward,
                  dated {formatDay(ob.effectiveDate)}.
                </p>
              ) : null}
              {ob.status === "REJECTED" || ob.status === "CANCELLED" ? (
                <p className="text-sm text-muted-foreground">
                  A new one may be entered for the same tax type and year.
                </p>
              ) : null}
              {ob.instanceId ? (
                <section className="flex flex-col gap-2">
                  <h3 className="text-sm font-semibold">Approval history</h3>
                  <StatusHistory instanceId={ob.instanceId} />
                </section>
              ) : null}
            </div>
            {allowed.edit ? (
              <SheetFooter className="flex-row flex-wrap gap-2 border-t">
                <Button variant="outline" onClick={() => onEdit(ob)}>
                  Edit
                </Button>
                <Button
                  disabled={act.isPending || !ob.evidenceAttachmentId}
                  onClick={() => act.mutate("submit")}
                >
                  {ob.status === "RETURNED"
                    ? "Submit again"
                    : "Submit for approval"}
                </Button>
                <Button
                  variant="ghost"
                  disabled={act.isPending}
                  onClick={() => act.mutate("cancel")}
                >
                  Cancel it
                </Button>
                {!ob.evidenceAttachmentId ? (
                  <p className="w-full text-xs text-muted-foreground">
                    Attach the old system&apos;s statement (Edit) before
                    submitting.
                  </p>
                ) : null}
              </SheetFooter>
            ) : null}
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
