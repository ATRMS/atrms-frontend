"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import {
  CheckIcon,
  DownloadIcon,
  FileTextIcon,
  InfoIcon,
  Undo2Icon,
} from "lucide-react"
import { useState } from "react"

import { BackLink } from "@/components/shared/back-link"
import { LoadError } from "@/components/shared/load-error"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { normaliseError } from "@/lib/api/client"
import { errorText } from "@/lib/api/describe-error"
import { formatDay } from "@/lib/format-day"
import { formatNaira } from "@/lib/money"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { fetchTaxpayerSummary } from "@/features/taxpayers/api/taxpayers-api"
import { RemarksDialog } from "@/features/workflow/ui/remarks-dialog"
import { StatusHistory } from "@/features/workflow/ui/status-history"
import {
  actOnOpeningBalance,
  fetchAttachmentLink,
  fetchLedger,
  fetchOpeningBalance,
} from "@/features/tax-accounts/api/tax-accounts-api"
import {
  OPENING_BALANCE_STATUS,
  openingBalanceActions,
  openingBalanceTitle,
} from "@/features/tax-accounts/lib/opening-balance-display"

const SCAN_PENDING = "ATTACHMENT_SCAN_PENDING"

/** What a failed evidence download says: the scan still running is worded for a person. */
export function evidenceErrorText(caught: unknown): string {
  const api = normaliseError(caught)
  return api.code === SCAN_PENDING || api.error === SCAN_PENDING
    ? "The file is still being checked; try again in a minute."
    : errorText(caught)
}

/**
 * An opening balance opened from Approvals by its own id (TASK-F910): what the approver needs to
 * decide, and Approve, Return… and Reject… for someone other than its maker.
 */
export function OpeningBalanceReviewPage({ id }: { id: string }) {
  const client = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id)
  const canEnter = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.taxAccountOpeningBalance)
  )
  const canApprove = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.taxAccountApprove)
  )
  const [remarksAction, setRemarksAction] = useState<
    "return" | "reject" | null
  >(null)

  const ob = useQuery({
    queryKey: queryKeys.taxAccounts.openingBalance(id),
    queryFn: () => fetchOpeningBalance(id),
    retry: false,
  })
  const accountId = ob.data?.taxAccountId
  // The opening balance doesn't carry the taxpayer; one line of the ledger does.
  const owner = useQuery({
    queryKey: [...queryKeys.taxAccounts.account(accountId ?? ""), "owner"],
    queryFn: () => fetchLedger(accountId!, { page: 0, size: 1 }),
    enabled: Boolean(accountId),
  })
  const taxpayerId = owner.data?.ledger.taxpayerId
  const taxpayer = useQuery({
    queryKey: queryKeys.taxpayers.summary(taxpayerId ?? ""),
    queryFn: () => fetchTaxpayerSummary(taxpayerId!),
    enabled: Boolean(taxpayerId),
  })

  const evidence = useMutation({
    mutationFn: (attachmentId: string) => fetchAttachmentLink(attachmentId),
    onSuccess: (link) =>
      window.open(link.downloadUrl, "_blank", "noopener,noreferrer"),
    onError: (error) => notify.error(evidenceErrorText(error)),
  })

  const act = useMutation({
    mutationFn: ({
      action,
      remarks,
    }: {
      action: "approve" | "return" | "reject"
      remarks?: string
    }) => actOnOpeningBalance(accountId!, id, action, remarks),
    onSuccess: (updated) => {
      notify.success(
        updated.status === "APPROVED"
          ? "Opening balance approved and posted to the ledger."
          : updated.status === "RETURNED"
            ? "Returned to the officer who entered it."
            : "Opening balance rejected."
      )
      setRemarksAction(null)
      client.setQueryData(queryKeys.taxAccounts.openingBalance(id), updated)
      void client.invalidateQueries({ queryKey: queryKeys.workflow.all })
      void client.invalidateQueries({
        queryKey: queryKeys.taxAccounts.account(updated.taxAccountId),
      })
      if (taxpayerId)
        void client.invalidateQueries({
          queryKey: queryKeys.taxpayers.taxAccount(taxpayerId),
        })
    },
    onError: (error) => {
      notify.error(errorText(error))
      void ob.refetch()
    },
  })

  if (ob.isError) {
    const api = normaliseError(ob.error)
    return (
      <div className="flex flex-col gap-4">
        <BackLink href="/approvals">Approvals</BackLink>
        {api.status === 404 ? (
          <p className="text-sm text-muted-foreground">
            This opening balance was not found, or it isn&apos;t in your
            offices.
          </p>
        ) : (
          <LoadError
            error={ob.error}
            what="the opening balance"
            onRetry={() => ob.refetch()}
          />
        )}
      </div>
    )
  }
  if (ob.isPending) return <Skeleton className="h-96 w-full" />

  const data = ob.data
  const status = OPENING_BALANCE_STATUS[data.status]
  const allowed = openingBalanceActions(data, userId, {
    enter: canEnter,
    approve: canApprove,
  })
  const accountHref = taxpayerId
    ? `/admin/taxpayers/open/${encodeURIComponent(taxpayerId)}?tab=tax-account`
    : null

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/approvals">Approvals</BackLink>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          {openingBalanceTitle(data)}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant={status.variant}>{status.label}</Badge>
          <span>Workflow: Opening balance</span>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Opening balance</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Taxpayer</dt>
                  <dd>
                    {taxpayer.data ? (
                      <>
                        {taxpayer.data.displayName}
                        {taxpayer.data.taxId ? (
                          <span className="ml-2 font-mono text-xs">
                            {taxpayer.data.taxId}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <Skeleton className="h-5 w-40" />
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Tax Account</dt>
                  <dd>
                    {accountHref ? (
                      <Link
                        href={accountHref}
                        className="underline underline-offset-4"
                      >
                        Open the Tax Account tab
                      </Link>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Tax type</dt>
                  <dd>{data.taxTypeCode}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Tax year</dt>
                  <dd className="tabular-nums">{data.taxYear}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Amount</dt>
                  <dd className="text-base font-semibold tabular-nums">
                    {formatNaira(data.amount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Effective date
                  </dt>
                  <dd>{formatDay(data.effectiveDate)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Old system reference
                  </dt>
                  <dd>{data.legacyReference}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Entered</dt>
                  <dd>
                    {formatDay(data.createdAt.slice(0, 10))}
                    {allowed.isMaker ? ", by you" : ""}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Evidence</CardTitle>
            </CardHeader>
            <CardContent>
              {data.evidenceAttachmentId ? (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2">
                  <FileTextIcon
                    aria-hidden
                    className="size-5 shrink-0 text-primary"
                  />
                  <span className="flex-1 text-sm">
                    The old system&apos;s statement
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={evidence.isPending}
                    onClick={() => evidence.mutate(data.evidenceAttachmentId!)}
                  >
                    {evidence.isPending ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <DownloadIcon data-icon="inline-start" />
                    )}
                    Download
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No evidence is attached.
                </p>
              )}
            </CardContent>
          </Card>

          {data.status === "SUBMITTED" ? (
            <Alert>
              <InfoIcon aria-hidden />
              <AlertDescription>
                Approving posts one line to the ledger: Opening balance brought
                forward, {formatNaira(data.amount)}, dated{" "}
                {formatDay(data.effectiveDate)}. Whether it bears late-payment
                penalty and interest is the state&apos;s choice, set by the
                statutory parameter OPENING_BALANCE_CHARGES.
              </AlertDescription>
            </Alert>
          ) : null}
          {data.status === "APPROVED" ? (
            <Alert variant="success">
              <CheckIcon aria-hidden />
              <AlertDescription>
                Posted to the ledger as an opening balance brought forward,
                dated {formatDay(data.effectiveDate)}.{" "}
                {accountHref ? (
                  <Link
                    href={accountHref}
                    className="font-medium underline underline-offset-4"
                  >
                    See it on the Tax Account
                  </Link>
                ) : null}
              </AlertDescription>
            </Alert>
          ) : null}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>History</CardTitle>
          </CardHeader>
          <CardContent>
            <StatusHistory instanceId={data.instanceId} />
          </CardContent>
        </Card>
      </div>

      {data.status === "SUBMITTED" ? (
        allowed.decide ? (
          <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-4">
            <span className="mr-auto text-sm text-muted-foreground">
              Return and Reject need remarks.
            </span>
            <Button
              variant="destructive"
              disabled={act.isPending}
              onClick={() => setRemarksAction("reject")}
            >
              Reject…
            </Button>
            <Button
              variant="outline"
              disabled={act.isPending}
              onClick={() => setRemarksAction("return")}
            >
              <Undo2Icon data-icon="inline-start" />
              Return…
            </Button>
            <Button
              disabled={act.isPending || !accountId}
              onClick={() => act.mutate({ action: "approve" })}
            >
              {act.isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Approve
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {allowed.isMaker
              ? "You entered this opening balance. Another officer has to approve it."
              : "Approving it needs tax-account:approve in this taxpayer's office."}
          </p>
        )
      ) : null}

      {remarksAction ? (
        <RemarksDialog
          action={remarksAction}
          open
          pending={act.isPending}
          onOpenChange={(open) => {
            if (!open) setRemarksAction(null)
          }}
          onConfirm={(remarks) =>
            act.mutate({ action: remarksAction, remarks })
          }
        />
      ) : null}
    </div>
  )
}
