"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CheckIcon, InfoIcon, SendIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"

import { BackLink } from "@/components/shared/back-link"
import { ConfirmActionAlert } from "@/components/shared/confirm-action-alert"
import { IsoDatePicker } from "@/components/shared/iso-date-picker"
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useDebounce } from "@/hooks/useDebounce"
import { normaliseError } from "@/lib/api/client"
import { errorText } from "@/lib/api/describe-error"
import { applyApiFieldErrors } from "@/lib/form-errors"
import { formatDay } from "@/lib/format-day"
import { formatNaira } from "@/lib/money"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import {
  RETURN_STATUS,
  statusLook,
} from "@/features/assessment/lib/status-display"
import { FilesCard } from "@/features/assessment/ui/files-card"
import { TaxpayerPicker } from "@/features/assessment/ui/taxpayer-picker"
import {
  actOnReturn,
  createReturn,
  fetchReturn,
  updateReturn,
} from "@/features/returns/api/returns-api"
import {
  emptyReturn,
  returnSchema,
  returnToForm,
  toPreviewRequest,
  toReturnRequest,
  type ReturnForm,
} from "@/features/returns/schemas"
import type { TaxReturn } from "@/features/returns/types"
import { assessFromReturn } from "@/features/assessments/api/assessments-api"
import { calculateIndividual } from "@/features/tax-calculator/api/tax-calculator-api"
import {
  CREDIT_LABELS,
  DEDUCTION_LABELS,
} from "@/features/tax-calculator/lib/display"
import {
  CheckboxField,
  LineList,
  MoneyField,
  RENT_EVIDENCE,
  YearField,
} from "@/features/tax-calculator/ui/form-parts"
import { IndividualResultView } from "@/features/tax-calculator/ui/individual-tab"
import { CalculationError } from "@/features/tax-calculator/ui/result-parts"

/** A return's credits are what was paid already: PAYE and withholding tax. */
const RETURN_CREDITS = {
  PAYE: CREDIT_LABELS.PAYE,
  WITHHOLDING_TAX: CREDIT_LABELS.WITHHOLDING_TAX,
}
const FIELDS = Object.keys(emptyReturn())

/** What the person looking at a return may do with it (TASK-F1003). */
export function returnActions(
  r: Pick<TaxReturn, "status" | "createdBy" | "filedBy" | "assessmentId">,
  userId: string | undefined,
  can: { file: boolean; accept: boolean }
) {
  const isFiler = Boolean(userId && r.createdBy === userId)
  return {
    isFiler,
    edit: isFiler && can.file && r.status === "DRAFT",
    file: isFiler && can.file && r.status === "DRAFT",
    accept: can.accept && r.status === "SUBMITTED" && r.filedBy !== userId,
    cancel:
      (isFiler &&
        can.file &&
        (r.status === "DRAFT" || r.status === "SUBMITTED")) ||
      (can.accept && r.status === "FINALIZED" && !r.assessmentId),
  }
}

/** How a filed return reads: on time, or late with what it costs. */
export function filingText(
  r: Pick<TaxReturn, "late" | "dueDate" | "lateFilingPenalty">
) {
  if (r.late === null || !r.dueDate) return null
  return r.late
    ? `Late: the return was due on ${formatDay(r.dueDate)}. The late filing penalty of ${formatNaira(r.lateFilingPenalty)} is carried by an assessment made from this return.`
    : `Filed on time (due ${formatDay(r.dueDate)}).`
}

/** A return (TASK-F1002, F1003): a new one or a draft in the form; a filed one to accept. */
export function ReturnPage({ id }: { id: string }) {
  const isNew = id === "new"
  const data = useQuery({
    queryKey: queryKeys.returns.one(id),
    queryFn: () => fetchReturn(id),
    enabled: !isNew,
    retry: false,
  })
  if (isNew) return <ReturnEditor />
  if (data.isError) {
    const api = normaliseError(data.error)
    return (
      <div className="flex flex-col gap-4">
        <BackLink href="/assessment/returns">Returns</BackLink>
        {api.status === 404 ? (
          <p className="text-sm text-muted-foreground">
            This return was not found, or it isn&apos;t in your offices.
          </p>
        ) : (
          <LoadError
            error={data.error}
            what="the return"
            onRetry={() => data.refetch()}
          />
        )}
      </div>
    )
  }
  if (data.isPending) return <Skeleton className="h-96 w-full" />
  return <ReturnEditor saved={data.data} />
}

function ReturnEditor({ saved }: { saved?: TaxReturn }) {
  const router = useRouter()
  const client = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id)
  const canFile = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.returnFile)
  )
  const canAccept = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.returnFinalize)
  )
  const canCalculate = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.taxCalculate)
  )
  const [filing, setFiling] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [topError, setTopError] = useState<string | null>(null)

  const allowed = saved
    ? returnActions(saved, userId, { file: canFile, accept: canAccept })
    : {
        isFiler: true,
        edit: canFile,
        file: false,
        accept: false,
        cancel: false,
      }
  const form = useForm<ReturnForm>({
    resolver: zodResolver(returnSchema),
    defaultValues: saved ? returnToForm(saved) : emptyReturn(),
  })
  const values = useWatch({ control: form.control })
  // Debounce the text, not the object: a new object each render would restart the timer for ever.
  const typed = useDebounce(JSON.stringify(values), 600)
  const parsed = useMemo(
    () => returnSchema.safeParse(JSON.parse(typed)),
    [typed]
  )
  const preview = useQuery({
    queryKey: [
      "returns",
      "preview",
      parsed.success ? toPreviewRequest(parsed.data) : null,
    ],
    queryFn: () => calculateIndividual(toPreviewRequest(parsed.data!)),
    enabled: canCalculate && parsed.success,
    retry: false,
  })

  const refresh = (updated: TaxReturn) => {
    client.setQueryData(queryKeys.returns.one(updated.id), updated)
    void client.invalidateQueries({ queryKey: queryKeys.returns.all })
  }
  const save = useMutation({
    mutationFn: (v: ReturnForm) =>
      saved
        ? updateReturn(saved.id, toReturnRequest(v))
        : createReturn(toReturnRequest(v)),
    onMutate: () => setTopError(null),
    onSuccess: (updated) => {
      notify.success(
        saved
          ? "Return saved."
          : `Return ${updated.returnNumber} saved as a draft.`
      )
      refresh(updated)
      if (!saved) router.replace(`/assessment/returns/${updated.id}`)
      else form.reset(returnToForm(updated))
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
      filedOn,
    }: {
      action: "submit" | "finalize" | "cancel"
      filedOn?: string
    }) => actOnReturn(saved!.id, action, filedOn),
    onSuccess: (updated) => {
      notify.success(
        updated.status === "SUBMITTED"
          ? "Return filed. Another officer accepts it."
          : updated.status === "FINALIZED"
            ? "Return accepted."
            : "Return cancelled."
      )
      setFiling(false)
      setCancelling(false)
      refresh(updated)
    },
    onError: (error) => {
      setCancelling(false)
      notify.error(errorText(error))
    },
  })

  const look = saved ? statusLook(RETURN_STATUS, saved.status) : null
  const filed = saved ? filingText(saved) : null

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/assessment/returns">Returns</BackLink>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {saved ? `Return ${saved.returnNumber}` : "Capture a return"}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {look ? <Badge variant={look.variant}>{look.label}</Badge> : null}
            <span>Personal Income Tax, from the taxpayer&apos;s own form.</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {allowed.cancel && saved ? (
            <Button variant="ghost" onClick={() => setCancelling(true)}>
              Cancel return
            </Button>
          ) : null}
          {allowed.edit ? (
            <Button
              variant={saved ? "outline" : "default"}
              disabled={save.isPending}
              onClick={form.handleSubmit((v) => save.mutate(v))}
            >
              {save.isPending ? <Spinner data-icon="inline-start" /> : null}
              {saved ? "Save" : "Save draft"}
            </Button>
          ) : null}
          {allowed.file && saved ? (
            <Button
              disabled={form.formState.isDirty}
              onClick={() => setFiling(true)}
            >
              <SendIcon data-icon="inline-start" />
              File it…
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
      {filed ? (
        <Alert variant={saved?.late ? "warning" : "success"}>
          {saved?.late ? (
            <TriangleAlertIcon aria-hidden />
          ) : (
            <CheckIcon aria-hidden />
          )}
          <AlertDescription>
            Lodged on {formatDay(saved!.filedOn!)}. {filed}
          </AlertDescription>
        </Alert>
      ) : null}
      {allowed.file && form.formState.isDirty ? (
        <p className="text-sm text-muted-foreground">
          Save your changes before filing it.
        </p>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardContent>
              <form noValidate onSubmit={(e) => e.preventDefault()}>
                {/* A filed return, or someone else's draft, reads but can't be changed. */}
                <fieldset
                  disabled={!allowed.edit}
                  className="m-0 min-w-0 border-0 p-0"
                >
                  <FieldGroup className="gap-5">
                    <Controller
                      control={form.control}
                      name="taxpayerId"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="return-taxpayer">
                            Taxpayer
                          </FieldLabel>
                          <TaxpayerPicker
                            id="return-taxpayer"
                            value={field.value}
                            onValueChange={field.onChange}
                            displayLabel={
                              saved
                                ? `${saved.taxpayerName}${saved.taxId ? ` · ${saved.taxId}` : ""}`
                                : undefined
                            }
                            invalid={fieldState.invalid}
                            disabled={Boolean(saved) || !allowed.edit}
                          />
                          <FieldError
                            errors={
                              fieldState.error ? [fieldState.error] : undefined
                            }
                          />
                        </Field>
                      )}
                    />
                    <YearField control={form.control} name="taxYear" />
                    <LineList
                      control={form.control}
                      name="income"
                      legend="Income"
                      addLabel="Add income"
                      max={50}
                    />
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
                    <LineList
                      control={form.control}
                      name="credits"
                      legend="Credits"
                      addLabel="Add credit"
                      max={20}
                      options={RETURN_CREDITS}
                    />
                  </FieldGroup>
                </fieldset>
              </form>
            </CardContent>
          </Card>
          {saved ? (
            <FilesCard
              ownerType="TAX_RETURN"
              ownerId={saved.id}
              documentType="RETURN"
              title="The return itself"
              description="The form the taxpayer handed in, and its schedules."
              canAttach={
                canFile &&
                (saved.status === "DRAFT" || saved.status === "SUBMITTED")
              }
            />
          ) : null}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>As declared</CardTitle>
            <CardDescription>
              Worked out as the calculator does. Nothing is saved by it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!canCalculate ? (
              <p className="text-sm text-muted-foreground">
                Working it out needs the tax calculator permission.
              </p>
            ) : preview.isError ? (
              <CalculationError error={preview.error} />
            ) : preview.data ? (
              <IndividualResultView result={preview.data} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Complete the income to see the tax.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {saved && saved.status === "SUBMITTED" ? (
        allowed.accept ? (
          <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-4">
            <span className="mr-auto text-sm text-muted-foreground">
              Accepting lets an assessment adopt it.
            </span>
            <Button
              disabled={act.isPending}
              onClick={() => act.mutate({ action: "finalize" })}
            >
              {act.isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Accept
            </Button>
          </div>
        ) : (
          <Alert>
            <InfoIcon aria-hidden />
            <AlertDescription>
              {saved.filedBy === userId
                ? "You filed this return. Another officer has to accept it."
                : "Accepting it needs return:finalize in this taxpayer's office."}
            </AlertDescription>
          </Alert>
        )
      ) : null}

      {saved && saved.status === "FINALIZED" ? (
        <AdoptBar taxReturn={saved} />
      ) : null}

      {saved ? (
        <FileReturnDialog
          key={filing ? "open" : "closed"}
          open={filing}
          taxReturn={saved}
          pending={act.isPending}
          onOpenChange={setFiling}
          onFile={(filedOn) => act.mutate({ action: "submit", filedOn })}
          error={act.error}
        />
      ) : null}
      <ConfirmActionAlert
        open={cancelling}
        onOpenChange={setCancelling}
        title="Cancel this return?"
        description="A cancelled return stays on record. The taxpayer's next return for the year can then be captured."
        confirmLabel="Cancel return"
        cancelLabel="Keep it"
        confirmVariant="destructive"
        isPending={act.isPending}
        onConfirm={() => act.mutate({ action: "cancel" })}
      />
    </div>
  )
}

/**
 * After acceptance (TASK-F1003, F1005): the assessment that adopted the return, or, for someone who
 * may draft one, a button that makes it from the return.
 */
function AdoptBar({ taxReturn }: { taxReturn: TaxReturn }) {
  const router = useRouter()
  const canCreate = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.assessmentCreate)
  )
  const adopt = useMutation({
    mutationFn: () => assessFromReturn(taxReturn.id),
    onSuccess: (a) =>
      router.push(`/assessment/assessments/${encodeURIComponent(a.id)}`),
    onError: (error) => notify.error(errorText(error)),
  })
  if (taxReturn.assessmentId)
    return (
      <Alert variant="success">
        <CheckIcon aria-hidden />
        <AlertDescription>
          An assessment adopted this return.{" "}
          <Link
            href={`/assessment/assessments/${encodeURIComponent(taxReturn.assessmentId)}`}
            className="font-medium underline underline-offset-4"
          >
            Open the assessment
          </Link>
        </AlertDescription>
      </Alert>
    )
  if (!canCreate) return null
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-4">
      <span className="mr-auto text-sm text-muted-foreground">
        The assessment takes the return&apos;s figures, its credits and any late
        filing penalty.
      </span>
      <Button disabled={adopt.isPending} onClick={() => adopt.mutate()}>
        {adopt.isPending ? <Spinner data-icon="inline-start" /> : null}
        Draft an assessment from it
      </Button>
    </div>
  )
}

/** Filing (TASK-F1003): the day it was lodged. The backend works out the rest when it is filed. */
function FileReturnDialog({
  open,
  taxReturn,
  pending,
  onOpenChange,
  onFile,
  error,
}: {
  open: boolean
  taxReturn: TaxReturn
  pending: boolean
  onOpenChange: (open: boolean) => void
  onFile: (filedOn: string) => void
  error: unknown
}) {
  const [filedOn, setFiledOn] = useState<string | undefined>(undefined)
  const api = error ? normaliseError(error) : null
  const dateError =
    api && api.messageKey === "return.filed-on.invalid" ? api.message : null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>File the return</DialogTitle>
          <DialogDescription>
            {taxReturn.taxpayerName} · {taxReturn.taxYear}. It goes to another
            officer to accept.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field data-invalid={Boolean(dateError)}>
            <FieldLabel htmlFor="return-filed-on">Lodged on</FieldLabel>
            <IsoDatePicker
              id="return-filed-on"
              value={filedOn}
              onChange={setFiledOn}
              invalid={Boolean(dateError)}
              disableFuture
              placeholder="Choose the day"
            />
            <FieldDescription>
              The day the taxpayer handed it in, from 1 January after the tax
              year to today.
            </FieldDescription>
            {dateError ? <FieldError>{dateError}</FieldError> : null}
          </Field>
        </FieldGroup>
        <Alert>
          <InfoIcon aria-hidden />
          <AlertDescription>
            Atlas works out the due date, whether it is late and any late filing
            penalty when you file it, and shows them on the return.
          </AlertDescription>
        </Alert>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!filedOn || pending}
            onClick={() => onFile(filedOn!)}
          >
            {pending ? <Spinner data-icon="inline-start" /> : null}
            File it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
