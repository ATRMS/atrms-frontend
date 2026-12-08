"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  InfoIcon,
  SendIcon,
  TriangleAlertIcon,
  Undo2Icon,
} from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { BackLink } from "@/components/shared/back-link"
import { ConfirmActionAlert } from "@/components/shared/confirm-action-alert"
import { IsoDatePicker } from "@/components/shared/iso-date-picker"
import { LoadError } from "@/components/shared/load-error"
import { FormField } from "@/components/shared/form-field"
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
import { FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { normaliseError } from "@/lib/api/client"
import { errorText } from "@/lib/api/describe-error"
import type { AssessmentAction } from "@/lib/api/endpoints"
import { applyApiFieldErrors } from "@/lib/form-errors"
import { formatDay } from "@/lib/format-day"
import { formatNaira } from "@/lib/money"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import {
  ASSESSMENT_STATUS,
  ASSESSMENT_TYPE,
  statusLook,
} from "@/features/assessment/lib/status-display"
import {
  actOnAssessment,
  fetchAssessment,
  fetchNotice,
  reissueNotice,
  updateAssessment,
} from "@/features/assessments/api/assessments-api"
import {
  assessmentActions,
  levelsDone,
  levelsOf,
} from "@/features/assessments/lib/assessment-actions"
import {
  assessmentSchema,
  assessmentToForm,
  toChangesRequest,
  type AssessmentForm,
} from "@/features/assessments/schemas"
import type { Assessment } from "@/features/assessments/types"
import {
  AdjustmentList,
  CreditsTab,
} from "@/features/assessments/ui/assessment-tabs"
import { ObjectionIntakeDialog } from "@/features/objections/ui/objection-intake-dialog"
import { downloadDocument } from "@/features/tax-accounts/api/tax-accounts-api"
import { DEDUCTION_LABELS } from "@/features/tax-calculator/lib/display"
import {
  CheckboxField,
  LineList,
  MoneyField,
  RENT_EVIDENCE,
} from "@/features/tax-calculator/ui/form-parts"
import { IndividualResultView } from "@/features/tax-calculator/ui/individual-tab"
import { RemarksDialog } from "@/features/workflow/ui/remarks-dialog"
import { StatusHistory } from "@/features/workflow/ui/status-history"

const FIELDS = Object.keys(assessmentSchema.shape)
const TABS = [
  ["income", "Income"],
  ["deductions", "Deductions and rent"],
  ["adjustments", "Adjustments"],
  ["charges", "Levies and penalties"],
  ["credits", "Credits"],
  ["payments", "Payments"],
  ["history", "History"],
] as const

function CopyChip({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      {label}
      <button
        type="button"
        className="inline-flex items-center gap-1 rounded-md border bg-card px-2 py-0.5 font-mono text-[13px] text-foreground"
        aria-label={`Copy ${label} ${value}`}
        onClick={() => {
          void navigator.clipboard?.writeText(value)
          notify.info(`${label} copied.`)
        }}
      >
        {value}
        <CopyIcon aria-hidden className="size-3" />
      </button>
    </span>
  )
}

/** The levels bar (TASK-F1007): what has been approved, and what is next. */
function LevelsBar({ a }: { a: Assessment }) {
  const steps = levelsOf(a.type)
  const done = levelsDone(a.status)
  return (
    <ol
      aria-label="Approval levels"
      className="flex flex-wrap gap-4 rounded-xl border bg-card px-5 py-4"
    >
      {steps.map((label, i) => {
        const state = i < done ? "done" : i === done ? "now" : "next"
        return (
          <li key={label} className="flex flex-1 items-center gap-2 text-sm">
            {state === "done" ? (
              <CheckIcon aria-hidden className="size-4 text-success" />
            ) : (
              <span
                aria-hidden
                className={
                  state === "now"
                    ? "size-4 rounded-full border-2 border-primary"
                    : "size-4 rounded-full border-2 border-muted"
                }
              />
            )}
            <span
              className={
                state === "next" ? "text-muted-foreground" : "font-medium"
              }
            >
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** The Notice of Assessment card (TASK-F1008). */
function NoticeCard({ a, canReissue }: { a: Assessment; canReissue: boolean }) {
  const client = useQueryClient()
  const [confirm, setConfirm] = useState(false)
  const notice = useQuery({
    queryKey: queryKeys.assessments.notice(a.id),
    queryFn: () => fetchNotice(a.id),
    enabled: Boolean(a.noaDocumentId),
  })
  const download = useMutation({
    mutationFn: () => downloadDocument(notice.data!.id, notice.data!.fileName),
    onError: (error) => notify.error(errorText(error)),
  })
  const reissue = useMutation({
    mutationFn: () => reissueNotice(a.id),
    onSuccess: (doc) => {
      notify.success(`Notice reissued as version ${doc.version}.`)
      setConfirm(false)
      client.setQueryData(queryKeys.assessments.notice(a.id), doc)
    },
    onError: (error) => {
      setConfirm(false)
      notify.error(errorText(error))
    },
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Notice of Assessment</CardTitle>
        <CardDescription>
          Sent to the taxpayer by email and SMS.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {notice.isPending ? (
          <Skeleton className="h-14 w-full" />
        ) : notice.isError ? (
          <p className="text-sm text-muted-foreground">
            {errorText(notice.error)}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {notice.data.fileName}
              </p>
              <p className="text-xs text-muted-foreground">
                Version {notice.data.version} · verification code{" "}
                <span className="font-mono">
                  {notice.data.verificationCode}
                </span>
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={download.isPending}
              onClick={() => download.mutate()}
            >
              <DownloadIcon data-icon="inline-start" />
              Download
            </Button>
          </div>
        )}
        {canReissue ? (
          <Button
            variant="outline"
            className="self-start"
            onClick={() => setConfirm(true)}
          >
            Reissue for a lost copy
          </Button>
        ) : null}
        <ConfirmActionAlert
          open={confirm}
          onOpenChange={setConfirm}
          title="Reissue the notice?"
          description="A new version with the same figures and a new verification code. The assessment doesn't change."
          confirmLabel="Reissue"
          isPending={reissue.isPending}
          onConfirm={() => reissue.mutate()}
        />
      </CardContent>
    </Card>
  )
}

/** An assessment (TASK-F1006 to F1008): its tabs, its computation, its approvals and its notice. */
export function AssessmentPage({ id }: { id: string }) {
  const query = useQuery({
    queryKey: queryKeys.assessments.one(id),
    queryFn: () => fetchAssessment(id),
    retry: false,
  })
  if (query.isError) {
    const api = normaliseError(query.error)
    return (
      <div className="flex flex-col gap-4">
        <BackLink href="/assessment/assessments">Assessments</BackLink>
        {api.status === 404 ? (
          <p className="text-sm text-muted-foreground">
            This assessment was not found, or it isn&apos;t in your offices.
          </p>
        ) : (
          <LoadError
            error={query.error}
            what="the assessment"
            onRetry={() => query.refetch()}
          />
        )}
      </div>
    )
  }
  if (query.isPending) return <Skeleton className="h-96 w-full" />
  return <AssessmentView key={query.data.updatedAt} a={query.data} />
}

function AssessmentView({ a }: { a: Assessment }) {
  const client = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id)
  const has = useAuthStore((s) => s.hasPermission)
  const can = {
    create: has(PermissionCodes.assessmentCreate),
    review: has(PermissionCodes.assessmentReview),
    approve: has(PermissionCodes.assessmentApprove),
    approveSpecial: has(PermissionCodes.assessmentApproveSpecial),
  }
  const allowed = assessmentActions(a, userId, can)
  const [tab, setTab] = useState<string>("income")
  const [remarksAction, setRemarksAction] = useState<
    "return" | "reject" | null
  >(null)
  const [cancelling, setCancelling] = useState(false)
  const [topError, setTopError] = useState<string | null>(null)
  const [objecting, setObjecting] = useState(false)
  const today = new Date().toLocaleDateString("en-CA")
  const canObject =
    has(PermissionCodes.objectionCreate) &&
    a.status === "FINALIZED" &&
    !a.replacedByAssessmentId &&
    Boolean(a.objectionDeadline && today <= a.objectionDeadline)
  const form = useForm<AssessmentForm>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: assessmentToForm(a),
  })
  const editable = allowed.edit

  const refresh = (updated: Assessment) => {
    client.setQueryData(queryKeys.assessments.one(updated.id), updated)
    void client.invalidateQueries({ queryKey: queryKeys.assessments.all })
    void client.invalidateQueries({ queryKey: queryKeys.workflow.all })
    void client.invalidateQueries({ queryKey: queryKeys.returns.all })
    if (updated.status === "FINALIZED")
      void client.invalidateQueries({ queryKey: queryKeys.taxAccounts.all })
  }
  const save = useMutation({
    mutationFn: (v: AssessmentForm) =>
      updateAssessment(a.id, toChangesRequest(v)),
    onMutate: () => setTopError(null),
    onSuccess: (updated) => {
      notify.success(
        a.makerId === null
          ? "Saved. You're now the maker of this revised assessment."
          : "Saved, and worked out again."
      )
      refresh(updated)
    },
    onError: (error) => {
      const api = normaliseError(error)
      const placed =
        api.status === 400 &&
        applyApiFieldErrors(api, form.setError, {}, FIELDS)
      if (!placed) setTopError(errorText(error))
    },
  })
  const act = useMutation({
    mutationFn: ({
      action,
      remarks,
    }: {
      action: AssessmentAction
      remarks?: string
    }) => actOnAssessment(a.id, action, remarks),
    onMutate: () => setTopError(null),
    onSuccess: (updated, { action }) => {
      setRemarksAction(null)
      setCancelling(false)
      const before = a.amountPayable.amount
      const after = updated.amountPayable.amount
      notify.success(
        action === "submit"
          ? before === after
            ? "Submitted for approval."
            : `Submitted. Worked out again: Amount payable is now ${formatNaira(updated.amountPayable)}.`
          : action === "finalize"
            ? "Finalized. The notice is on its way to the taxpayer."
            : action === "approve"
              ? "Approved. It moves to the next level."
              : action === "return"
                ? "Returned to its maker."
                : action === "reject"
                  ? "Rejected."
                  : "Cancelled."
      )
      refresh(updated)
    },
    onError: (error) => {
      setCancelling(false)
      setTopError(errorText(error))
    },
  })

  const look = statusLook(ASSESSMENT_STATUS, a.status)
  const finalized = a.status === "FINALIZED" || a.status === "WITHDRAWN"
  const dirty = form.formState.isDirty

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/assessment/assessments">Assessments</BackLink>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            Assessment {a.assessmentNumber}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={look.variant}>{look.label}</Badge>
            <Badge variant="outline">{ASSESSMENT_TYPE[a.type] ?? a.type}</Badge>
            <CopyChip label="Number" value={a.assessmentNumber} />
            <CopyChip label="ATRN" value={a.paymentReference} />
            {a.returnId ? (
              <Link
                href={`/assessment/returns/${encodeURIComponent(a.returnId)}`}
                className="text-sm underline underline-offset-4"
              >
                The return
              </Link>
            ) : null}
            {a.originalAssessmentId ? (
              <Link
                href={`/assessment/assessments/${encodeURIComponent(a.originalAssessmentId)}`}
                className="text-sm underline underline-offset-4"
              >
                {a.type === "REVISED"
                  ? "Replaces the original"
                  : "Adds to the original"}
              </Link>
            ) : null}
            {a.objectionNumber ? (
              <Badge variant="info">From objection {a.objectionNumber}</Badge>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canObject ? (
            <Button variant="outline" onClick={() => setObjecting(true)}>
              Take in an objection
            </Button>
          ) : null}
          {allowed.cancel ? (
            <Button variant="ghost" onClick={() => setCancelling(true)}>
              Cancel draft
            </Button>
          ) : null}
          {editable ? (
            <Button
              variant="outline"
              disabled={save.isPending || !dirty}
              onClick={form.handleSubmit((v) => save.mutate(v))}
            >
              {save.isPending ? <Spinner data-icon="inline-start" /> : null}
              Save
            </Button>
          ) : null}
          {allowed.submit ? (
            <Button
              disabled={dirty || act.isPending}
              onClick={() => act.mutate({ action: "submit" })}
            >
              <SendIcon data-icon="inline-start" />
              Submit for approval
            </Button>
          ) : null}
        </div>
      </div>

      {topError ? (
        <Alert variant="destructive">
          <TriangleAlertIcon aria-hidden />
          <AlertDescription>{topError}</AlertDescription>
        </Alert>
      ) : null}
      {allowed.unassigned && can.create && a.status === "DRAFT" ? (
        <Alert>
          <InfoIcon aria-hidden />
          <AlertDescription>
            Nobody has taken this revised assessment yet. Saving or submitting
            it makes you its maker, unless you reviewed or decided its
            objection.
          </AlertDescription>
        </Alert>
      ) : null}
      {editable && dirty ? (
        <p className="text-sm text-muted-foreground">
          Save your changes before submitting it.
        </p>
      ) : null}
      {a.status === "WITHDRAWN" ? (
        <Alert variant="warning">
          <InfoIcon aria-hidden />
          <AlertDescription>
            Withdrawn on objection; its charge was reversed.
          </AlertDescription>
        </Alert>
      ) : null}
      {a.replacedByAssessmentId ? (
        <Alert variant="warning">
          <InfoIcon aria-hidden />
          <AlertDescription>
            Replaced by a revised assessment.{" "}
            <Link
              href={`/assessment/assessments/${encodeURIComponent(a.replacedByAssessmentId)}`}
              className="font-medium underline underline-offset-4"
            >
              Open it
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}

      <dl className="grid gap-4 rounded-xl border bg-card px-5 py-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-muted-foreground">Taxpayer</dt>
          <dd>
            <Link
              href={`/admin/taxpayers/open/${encodeURIComponent(a.taxpayerId)}`}
              className="underline underline-offset-4"
            >
              {a.taxpayerName}
            </Link>
            {a.taxId ? (
              <div className="font-mono text-xs text-muted-foreground">
                {a.taxId}
              </div>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Tax year</dt>
          <dd className="tabular-nums">{a.taxYear}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Filing date</dt>
          <dd>{a.filingDate ? formatDay(a.filingDate) : "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">File number</dt>
          <dd>{a.fileNumber ?? "—"}</dd>
        </div>
      </dl>

      {a.instanceId ? <LevelsBar a={a} /> : null}

      {finalized ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-success/30 bg-success-soft px-5 py-4">
            <div>
              <p className="font-semibold">Amount payable</p>
              <p className="text-sm text-muted-foreground">
                Quote ATRN {a.paymentReference} with every payment.
              </p>
            </div>
            <p className="text-2xl font-semibold tabular-nums">
              {formatNaira(a.amountPayable)}
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Served and due</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">Served on</dt>
                    <dd>{a.servedOn ? formatDay(a.servedOn) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Due by</dt>
                    <dd>{a.dueDate ? formatDay(a.dueDate) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Objections until
                    </dt>
                    <dd>
                      {a.objectionDeadline
                        ? formatDay(a.objectionDeadline)
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      On the Tax Account
                    </dt>
                    <dd>
                      {a.ledgerEntryId ? (
                        <Link
                          href={`/admin/taxpayers/open/${encodeURIComponent(a.taxpayerId)}?tab=tax-account`}
                          className="underline underline-offset-4"
                        >
                          See the ledger
                        </Link>
                      ) : (
                        "Nothing was due"
                      )}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
            {a.noaDocumentId ? (
              <NoticeCard
                a={a}
                canReissue={can.approve && a.status === "FINALIZED"}
              />
            ) : null}
          </div>
        </>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <Card className="min-w-0">
          <CardContent>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="flex h-auto flex-wrap justify-start">
                {TABS.map(([value, label]) => (
                  <TabsTrigger key={value} value={value}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              <form noValidate onSubmit={(e) => e.preventDefault()}>
                <fieldset
                  disabled={!editable}
                  className="m-0 min-w-0 border-0 p-0"
                >
                  <TabsContent value="income" className="pt-4">
                    <FieldGroup className="gap-5">
                      <LineList
                        control={form.control}
                        name="income"
                        legend="Income"
                        addLabel="Add income"
                        max={50}
                      />
                      {a.type !== "PIT_RETURN" ? (
                        <FormField
                          control={form.control}
                          name="filingDate"
                          label="Filing date"
                          render={({ field }) => (
                            <IsoDatePicker
                              id={field.name}
                              value={field.value || undefined}
                              onChange={(v) => field.onChange(v ?? "")}
                              invalid={false}
                              disableFuture
                              placeholder="None"
                            />
                          )}
                        />
                      ) : null}
                      <FormField
                        control={form.control}
                        name="fileNumber"
                        label="File number"
                        render={({ field, fieldState }) => (
                          <Input
                            {...field}
                            id={field.name}
                            aria-invalid={fieldState.invalid}
                          />
                        )}
                      />
                      {a.type === "BEST_OF_JUDGEMENT" ||
                      a.type === "JEOPARDY" ||
                      a.basis ? (
                        <FormField
                          control={form.control}
                          name="basis"
                          label="Basis"
                          description="At least 20 characters. It prints on the notice."
                          render={({ field, fieldState }) => (
                            <Textarea
                              {...field}
                              id={field.name}
                              rows={3}
                              aria-invalid={fieldState.invalid}
                            />
                          )}
                        />
                      ) : null}
                      <FormField
                        control={form.control}
                        name="remarks"
                        label="Remarks"
                        render={({ field, fieldState }) => (
                          <Textarea
                            {...field}
                            id={field.name}
                            rows={2}
                            aria-invalid={fieldState.invalid}
                          />
                        )}
                      />
                    </FieldGroup>
                  </TabsContent>
                  <TabsContent value="deductions" className="pt-4">
                    <FieldGroup className="gap-5">
                      <LineList
                        control={form.control}
                        name="deductions"
                        legend="Deductions"
                        addLabel="Add deduction"
                        max={20}
                        options={DEDUCTION_LABELS}
                      />
                      <MoneyField
                        control={form.control}
                        name="annualRent"
                        label="Annual rent"
                      />
                      <CheckboxField
                        control={form.control}
                        name="rentEvidence"
                        label={RENT_EVIDENCE}
                      />
                    </FieldGroup>
                  </TabsContent>
                  <TabsContent value="adjustments" className="pt-4">
                    <AdjustmentList control={form.control} />
                  </TabsContent>
                  <TabsContent value="charges" className="pt-4">
                    <FieldGroup className="gap-5">
                      <LineList
                        control={form.control}
                        name="levies"
                        legend="Levies"
                        addLabel="Add levy"
                        max={20}
                      />
                      <LineList
                        control={form.control}
                        name="penalties"
                        legend="Penalties"
                        addLabel="Add penalty"
                        max={20}
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <MoneyField
                          control={form.control}
                          name="interest"
                          label="Interest"
                        />
                        <MoneyField
                          control={form.control}
                          name="arrears"
                          label="Arrears brought forward"
                          description="Already on the ledger; shown on the notice, not posted again."
                        />
                      </div>
                    </FieldGroup>
                  </TabsContent>
                  <TabsContent value="credits" className="pt-4">
                    <CreditsTab
                      control={form.control}
                      taxAccountId={a.taxAccountId}
                      editable={editable}
                    />
                  </TabsContent>
                </fieldset>
              </form>
              <TabsContent value="payments" className="pt-4">
                <p className="text-sm text-muted-foreground">
                  None yet. Payments quoting the ATRN show here once Revenue
                  records them.
                </p>
              </TabsContent>
              <TabsContent value="history" className="pt-4">
                <StatusHistory instanceId={a.instanceId} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Computation</CardTitle>
            <CardDescription>
              Worked out by Atlas with the parameters in force on 31 December{" "}
              {a.taxYear}, and saved with the versions it used.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <IndividualResultView result={a.computation} />
          </CardContent>
        </Card>
      </div>

      {allowed.checker ? (
        <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-4">
          <span className="mr-auto text-sm text-muted-foreground">
            Return{allowed.reject ? " and Reject need" : " needs"} remarks. Each
            level is a different officer, never the maker.
          </span>
          {allowed.reject ? (
            <Button
              variant="destructive"
              disabled={act.isPending}
              onClick={() => setRemarksAction("reject")}
            >
              Reject…
            </Button>
          ) : null}
          <Button
            variant="outline"
            disabled={act.isPending}
            onClick={() => setRemarksAction("return")}
          >
            <Undo2Icon data-icon="inline-start" />
            Return…
          </Button>
          <Button
            disabled={act.isPending}
            onClick={() => act.mutate({ action: allowed.checker!.action })}
          >
            {act.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" />
            )}
            {allowed.checker.label}
          </Button>
        </div>
      ) : allowed.isMaker && !editable && !finalized ? (
        <p className="text-sm text-muted-foreground">
          You made this assessment. Other officers approve it.
        </p>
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
      {objecting ? (
        <ObjectionIntakeDialog
          open
          onOpenChange={setObjecting}
          assessment={a}
        />
      ) : null}
      <ConfirmActionAlert
        open={cancelling}
        onOpenChange={setCancelling}
        title="Cancel this draft?"
        description="Its number and ATRN are kept and never reused. A return it adopted is freed."
        confirmLabel="Cancel draft"
        cancelLabel="Keep it"
        confirmVariant="destructive"
        isPending={act.isPending}
        onConfirm={() => act.mutate({ action: "cancel" })}
      />
    </div>
  )
}
