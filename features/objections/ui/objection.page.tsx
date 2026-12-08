"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  CheckIcon,
  DownloadIcon,
  InfoIcon,
  TriangleAlertIcon,
  Undo2Icon,
} from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { BackLink } from "@/components/shared/back-link"
import { LoadError } from "@/components/shared/load-error"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { normaliseError } from "@/lib/api/client"
import { errorText } from "@/lib/api/describe-error"
import { formatDay } from "@/lib/format-day"
import { formatNaira } from "@/lib/money"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import {
  OBJECTION_STATUS,
  OBJECTION_TYPE,
  statusLook,
} from "@/features/assessment/lib/status-display"
import { FilesCard } from "@/features/assessment/ui/files-card"
import { fetchAssessment } from "@/features/assessments/api/assessments-api"
import {
  actOnObjection,
  decide,
  fetchObjection,
  recommend,
} from "@/features/objections/api/objections-api"
import {
  decisionEffect,
  objectionActions,
  RECOMMENDATIONS,
} from "@/features/objections/lib/objection-actions"
import type { Objection, Recommendation } from "@/features/objections/types"
import { downloadDocument } from "@/features/tax-accounts/api/tax-accounts-api"
import { RemarksDialog } from "@/features/workflow/ui/remarks-dialog"
import { StatusHistory } from "@/features/workflow/ui/status-history"

const REMARKS_MIN = 20

/** Remarks for the taxpayer's withdrawal, which the intake officer records (TASK-F1010). */
function WithdrawDialog({
  open,
  pending,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  pending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (remarks: string) => void
}) {
  const [remarks, setRemarks] = useState("")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record the taxpayer&apos;s withdrawal</DialogTitle>
          <DialogDescription>
            Say how and when the taxpayer withdrew it, for example &quot;The
            taxpayer&apos;s letter of 3 March withdraws it&quot;.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="withdraw-remarks">Remarks</FieldLabel>
            <Textarea
              id="withdraw-remarks"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={remarks.trim() === "" || pending}
            onClick={() => onConfirm(remarks.trim())}
          >
            Record the withdrawal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** An objection (TASK-F1010 to F1012). */
export function ObjectionPage({ id }: { id: string }) {
  const query = useQuery({
    queryKey: queryKeys.objections.one(id),
    queryFn: () => fetchObjection(id),
    retry: false,
  })
  if (query.isError) {
    const api = normaliseError(query.error)
    return (
      <div className="flex flex-col gap-4">
        <BackLink href="/assessment/objections">Objections</BackLink>
        {api.status === 404 ? (
          <p className="text-sm text-muted-foreground">
            This objection was not found, or it isn&apos;t in your offices.
          </p>
        ) : (
          <LoadError
            error={query.error}
            what="the objection"
            onRetry={() => query.refetch()}
          />
        )}
      </div>
    )
  }
  if (query.isPending) return <Skeleton className="h-96 w-full" />
  return <ObjectionView o={query.data} />
}

function ObjectionView({ o }: { o: Objection }) {
  const client = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id)
  const has = useAuthStore((s) => s.hasPermission)
  const allowed = objectionActions(o, userId, {
    create: has(PermissionCodes.objectionCreate),
    review: has(PermissionCodes.objectionReview),
    decide: has(PermissionCodes.objectionDecide),
  })
  const [choice, setChoice] = useState<Recommendation>("REVISE")
  const [remarks, setRemarks] = useState("")
  const [remarksAction, setRemarksAction] = useState<
    "return" | "reject" | null
  >(null)
  const [withdrawing, setWithdrawing] = useState(false)
  const [topError, setTopError] = useState<string | null>(null)
  const assessment = useQuery({
    queryKey: queryKeys.assessments.one(o.assessmentId),
    queryFn: () => fetchAssessment(o.assessmentId),
  })

  const done = (updated: Objection, message: string) => {
    notify.success(message)
    setRemarksAction(null)
    setWithdrawing(false)
    client.setQueryData(queryKeys.objections.one(updated.id), updated)
    void client.invalidateQueries({ queryKey: queryKeys.objections.all })
    void client.invalidateQueries({ queryKey: queryKeys.workflow.all })
    void client.invalidateQueries({ queryKey: queryKeys.assessments.all })
    void client.invalidateQueries({ queryKey: queryKeys.taxAccounts.all })
  }
  const fail = (error: unknown) => {
    setRemarksAction(null)
    setWithdrawing(false)
    setTopError(errorText(error))
  }
  const act = useMutation({
    mutationFn: ({
      action,
      text,
    }: {
      action: "review" | "return" | "reject" | "resubmit" | "withdraw"
      text?: string
    }) => actOnObjection(o.id, action, text),
    onMutate: () => setTopError(null),
    onSuccess: (updated, { action }) =>
      done(
        updated,
        action === "review"
          ? "You're reviewing this objection."
          : action === "return"
            ? "Returned to the officer who took it in."
            : action === "reject"
              ? "Rejected."
              : action === "resubmit"
                ? "Resubmitted for review."
                : "The withdrawal is recorded."
      ),
    onError: fail,
  })
  const sendRecommendation = useMutation({
    mutationFn: () => recommend(o.id, choice, remarks.trim()),
    onMutate: () => setTopError(null),
    onSuccess: (updated) =>
      done(
        updated,
        "Recommendation recorded. An Approving Officer decides it."
      ),
    onError: fail,
  })
  const sendDecision = useMutation({
    mutationFn: () => decide(o.id),
    onMutate: () => setTopError(null),
    onSuccess: (updated) =>
      done(
        updated,
        updated.status === "REVISED"
          ? "Decided: a revised assessment is waiting in the office's queue."
          : "Decided. The taxpayer gets the decision letter."
      ),
    onError: fail,
  })
  const letter = useMutation({
    mutationFn: () =>
      downloadDocument(
        o.decisionLetterDocumentId!,
        `${o.objectionNumber}_ObjectionDecision.pdf`
      ),
    onError: (error) => notify.error(errorText(error)),
  })

  const look = statusLook(OBJECTION_STATUS, o.status)
  const a = assessment.data
  const pending =
    act.isPending || sendRecommendation.isPending || sendDecision.isPending

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/assessment/objections">Objections</BackLink>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Objection {o.objectionNumber}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant={look.variant}>{look.label}</Badge>
          <span>Walk-in, lodged on {formatDay(o.submittedOn)}</span>
        </div>
      </div>

      {topError ? (
        <Alert variant="destructive">
          <TriangleAlertIcon aria-hidden />
          <AlertDescription>{topError}</AlertDescription>
        </Alert>
      ) : null}
      {allowed.takenByOther ? (
        <Alert>
          <InfoIcon aria-hidden />
          <AlertDescription>
            {o.reviewOfficerName ?? "Another officer"} is reviewing this
            objection.
          </AlertDescription>
        </Alert>
      ) : null}
      {o.status === "REVISED" && !o.decisionLetterDocumentId ? (
        <Alert>
          <InfoIcon aria-hidden />
          <AlertDescription>
            Awaiting the revised assessment. The taxpayer gets the decision
            letter when it is finalized.{" "}
            {o.revisedAssessmentId ? (
              <Link
                href={`/assessment/assessments/${encodeURIComponent(o.revisedAssessmentId)}`}
                className="font-medium underline underline-offset-4"
              >
                Open the revised assessment
              </Link>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>The objection</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Taxpayer</dt>
                  <dd>
                    {o.taxpayerName}
                    {o.taxId ? (
                      <div className="font-mono text-xs text-muted-foreground">
                        {o.taxId}
                      </div>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Assessment</dt>
                  <dd>
                    <Link
                      href={`/assessment/assessments/${encodeURIComponent(o.assessmentId)}`}
                      className="underline underline-offset-4"
                    >
                      {o.assessmentNumber}
                    </Link>
                    {a ? ` · ${formatNaira(a.amountPayable)}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Type</dt>
                  <dd>{OBJECTION_TYPE[o.type] ?? o.type}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Reviewer</dt>
                  <dd>{o.reviewOfficerName ?? "Nobody yet"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">Grounds</dt>
                  <dd className="whitespace-pre-line">{o.grounds}</dd>
                </div>
                {o.recommendation ? (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">
                      Recommendation
                    </dt>
                    <dd>
                      <Badge variant="info">
                        {
                          RECOMMENDATIONS.find(
                            (r) => r.value === o.recommendation
                          )?.title
                        }
                      </Badge>{" "}
                      <span className="whitespace-pre-line">
                        {o.reviewRemarks}
                      </span>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          <FilesCard
            ownerType="OBJECTION"
            ownerId={o.id}
            documentType="OBJECTION_LETTER"
            title="Letter and evidence"
            canAttach={allowed.attach}
            hideTypes={["OBJECTION_DECISION"]}
          />

          {o.decisionLetterDocumentId ? (
            <Card>
              <CardHeader>
                <CardTitle>Decision letter</CardTitle>
                <CardDescription>
                  Decided on{" "}
                  {o.decidedAt ? formatDay(o.decidedAt.slice(0, 10)) : "—"};
                  sent to the taxpayer.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="outline"
                  disabled={letter.isPending}
                  onClick={() => letter.mutate()}
                >
                  <DownloadIcon data-icon="inline-start" />
                  Download the letter
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {allowed.recommend ? (
            <Card>
              <CardHeader>
                <CardTitle>Your recommendation</CardTitle>
                <CardDescription>
                  An Approving Officer decides it; they accept it or send it
                  back.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <FieldSet>
                  <FieldLegend variant="label">Recommendation</FieldLegend>
                  <RadioGroup
                    value={choice}
                    onValueChange={(v) => setChoice(v as Recommendation)}
                  >
                    {RECOMMENDATIONS.map((r) => (
                      <FieldLabel key={r.value} htmlFor={`rec-${r.value}`}>
                        <Field orientation="horizontal">
                          <RadioGroupItem
                            value={r.value}
                            id={`rec-${r.value}`}
                          />
                          <FieldContent>
                            <FieldTitle>{r.title}</FieldTitle>
                            <FieldDescription>{r.description}</FieldDescription>
                          </FieldContent>
                        </Field>
                      </FieldLabel>
                    ))}
                  </RadioGroup>
                </FieldSet>
                <Field>
                  <FieldLabel htmlFor="rec-remarks">Remarks</FieldLabel>
                  <Textarea
                    id="rec-remarks"
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                  <FieldDescription>
                    At least {REMARKS_MIN} characters. They print on the
                    decision letter as the reasons.
                  </FieldDescription>
                </Field>
              </CardContent>
            </Card>
          ) : null}

          {allowed.decide && o.recommendation ? (
            <Alert>
              <InfoIcon aria-hidden />
              <AlertDescription>
                {decisionEffect(o.recommendation, {
                  number: o.assessmentNumber,
                  amount: a ? formatNaira(a.amountPayable) : "its",
                  dueDate: a?.dueDate ? formatDay(a.dueDate) : null,
                })}
              </AlertDescription>
            </Alert>
          ) : null}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>History</CardTitle>
          </CardHeader>
          <CardContent>
            <StatusHistory instanceId={o.instanceId} />
          </CardContent>
        </Card>
      </div>

      {allowed.recommend ? (
        <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-4">
          <span className="mr-auto text-sm text-muted-foreground">
            Return sends it back to the officer who took it in, for more
            documents. Reject is for something that isn&apos;t an objection.
          </span>
          {allowed.pickUp ? (
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => act.mutate({ action: "review" })}
            >
              Pick it up
            </Button>
          ) : null}
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => setRemarksAction("reject")}
          >
            Reject…
          </Button>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => setRemarksAction("return")}
          >
            <Undo2Icon data-icon="inline-start" />
            Return…
          </Button>
          <Button
            disabled={pending || remarks.trim().length < REMARKS_MIN}
            onClick={() => sendRecommendation.mutate()}
          >
            {sendRecommendation.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" />
            )}
            Recommend
          </Button>
        </div>
      ) : null}

      {allowed.decide && o.recommendation ? (
        <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-4">
          <span className="mr-auto text-sm text-muted-foreground">
            You accept the recommendation, or send the objection back with
            remarks.
          </span>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => setRemarksAction("return")}
          >
            <Undo2Icon data-icon="inline-start" />
            Return…
          </Button>
          <Button disabled={pending} onClick={() => sendDecision.mutate()}>
            {sendDecision.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" />
            )}
            Decide:{" "}
            {RECOMMENDATIONS.find((r) => r.value === o.recommendation)?.title}
          </Button>
        </div>
      ) : null}

      {allowed.resubmit || allowed.withdraw ? (
        <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-4">
          <span className="mr-auto text-sm text-muted-foreground">
            {o.status === "RETURNED"
              ? "Returned for more documents: attach them above, then resubmit it."
              : "You took this objection in, so another officer reviews it."}
          </span>
          {allowed.withdraw ? (
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => setWithdrawing(true)}
            >
              Record the taxpayer&apos;s withdrawal…
            </Button>
          ) : null}
          {allowed.resubmit ? (
            <Button
              disabled={pending}
              onClick={() => act.mutate({ action: "resubmit" })}
            >
              Resubmit
            </Button>
          ) : null}
        </div>
      ) : null}

      {remarksAction ? (
        <RemarksDialog
          action={remarksAction}
          open
          pending={act.isPending}
          onOpenChange={(open) => {
            if (!open) setRemarksAction(null)
          }}
          onConfirm={(text) => act.mutate({ action: remarksAction, text })}
        />
      ) : null}
      {withdrawing ? (
        <WithdrawDialog
          open
          pending={act.isPending}
          onOpenChange={setWithdrawing}
          onConfirm={(text) => act.mutate({ action: "withdraw", text })}
        />
      ) : null}
    </div>
  )
}
