"use client"

import { useMutation } from "@tanstack/react-query"
import { FileTextIcon, PlusIcon, UploadIcon, XIcon } from "lucide-react"
import { useRef, useState } from "react"
import { useFieldArray, type Control } from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { errorText } from "@/lib/api/describe-error"
import { formatAmount, MONEY_INPUT } from "@/lib/money"
import { notify } from "@/lib/notify"
import { uploadFile } from "@/features/assessment/api/files"
import type { AssessmentForm } from "@/features/assessments/schemas"
import { CREDIT_LABELS } from "@/features/tax-calculator/lib/display"
import type { CreditType } from "@/features/tax-calculator/types"

/** Signed corrections to the income, each with its reason (TASK-F1006, Q12). */
export function AdjustmentList({
  control,
}: {
  control: Control<AssessmentForm>
}) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "adjustments",
  })
  return (
    <FieldSet className="gap-3">
      <FieldLegend variant="label">Adjustments</FieldLegend>
      <FieldDescription>
        Corrections to the income declared, added or taken off before
        deductions. A minus sign takes income off. Each needs a reason.
      </FieldDescription>
      {fields.map((row, index) => (
        <div
          key={row.id}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,10rem)_auto] items-start gap-2 rounded-lg border p-3"
        >
          <FormField
            control={control}
            name={`adjustments.${index}.label`}
            label="Label"
            render={({ field, fieldState }) => (
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={control}
            name={`adjustments.${index}.amount`}
            label="Amount"
            render={({ field, fieldState }) => (
              <InputGroup>
                <InputGroupAddon>
                  <InputGroupText>₦</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id={field.name}
                  inputMode="decimal"
                  className="text-right tabular-nums"
                  aria-invalid={fieldState.invalid}
                />
              </InputGroup>
            )}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mt-6"
            aria-label={`Remove adjustment ${index + 1}`}
            onClick={() => remove(index)}
          >
            <XIcon />
          </Button>
          <div className="col-span-3">
            <FormField
              control={control}
              name={`adjustments.${index}.reason`}
              label="Reason"
              render={({ field, fieldState }) => (
                <Input
                  {...field}
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                />
              )}
            />
          </div>
        </div>
      ))}
      {fields.length < 20 ? (
        <Button
          type="button"
          variant="ghost"
          className="self-start"
          onClick={() => append({ label: "", amount: "", reason: "" })}
        >
          <PlusIcon data-icon="inline-start" />
          Add adjustment
        </Button>
      ) : null}
    </FieldSet>
  )
}

/** Where a credit came from, in words. */
export function creditSourceText(
  source: string,
  returnNumber?: string
): string {
  if (source === "MANUAL") return "Entered by hand, with its evidence"
  if (source === "RETURN")
    return returnNumber ? `From return ${returnNumber}` : "From the return"
  if (source === "ASSESSMENT") return "Tax already assessed for the year"
  return `From ${source.toLowerCase().replaceAll("_", " ")}`
}

const HAND_CREDITS: CreditType[] = ["PAYE", "WITHHOLDING_TAX"]

/**
 * The credits (TASK-F1006, AS-07). Credits from the return or an earlier assessment are listed and
 * can't be removed; one entered by hand needs its evidence on the taxpayer's Tax Account (Q8).
 */
export function CreditsTab({
  control,
  taxAccountId,
  editable,
}: {
  control: Control<AssessmentForm>
  taxAccountId: string
  editable: boolean
}) {
  const { fields, append, remove } = useFieldArray({ control, name: "credits" })
  const [type, setType] = useState<CreditType>("WITHHOLDING_TAX")
  const [amount, setAmount] = useState("")
  const [evidence, setEvidence] = useState<{ id: string; name: string } | null>(
    null
  )
  const input = useRef<HTMLInputElement>(null)
  const upload = useMutation({
    mutationFn: (file: File) =>
      uploadFile("TAX_ACCOUNT", taxAccountId, "CREDIT_EVIDENCE", file),
    onSuccess: (file) => setEvidence({ id: file.id, name: file.fileName }),
    onError: (error) => notify.error(errorText(error)),
  })
  const amountOk = MONEY_INPUT.test(amount.trim())
  return (
    <div className="flex flex-col gap-4">
      {fields.length === 0 ? (
        <p className="text-sm text-muted-foreground">No credits.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {fields.map((c, index) => (
            <li
              key={c.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{CREDIT_LABELS[c.type]}</p>
                <p className="text-xs text-muted-foreground">
                  {creditSourceText(c.source)}
                </p>
              </div>
              <span className="font-medium tabular-nums">₦{c.amount}</span>
              {editable && c.source === "MANUAL" ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove the ${CREDIT_LABELS[c.type]} credit`}
                  onClick={() => remove(index)}
                >
                  <XIcon />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {editable ? (
        <FieldSet className="gap-3 rounded-lg border p-4">
          <FieldLegend variant="label">Add a credit by hand</FieldLegend>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="hand-credit-type">Type</FieldLabel>
              <Select
                value={type}
                onValueChange={(v) => setType(v as CreditType)}
              >
                <SelectTrigger id="hand-credit-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {HAND_CREDITS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {CREDIT_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field data-invalid={amount !== "" && !amountOk}>
              <FieldLabel htmlFor="hand-credit-amount">Amount</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <InputGroupText>₦</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="hand-credit-amount"
                  inputMode="decimal"
                  className="text-right tabular-nums"
                  value={amount}
                  aria-invalid={amount !== "" && !amountOk}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </InputGroup>
              {amount !== "" && !amountOk ? (
                <FieldError>Enter an amount like 50,000.00</FieldError>
              ) : null}
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="hand-credit-evidence">Evidence</FieldLabel>
            <input
              ref={input}
              id="hand-credit-evidence"
              type="file"
              accept="application/pdf,image/*"
              className="sr-only"
              onChange={(e) => {
                const chosen = e.target.files?.[0]
                if (chosen) upload.mutate(chosen)
                e.target.value = ""
              }}
            />
            {evidence ? (
              <div className="flex items-center gap-3 rounded-lg border px-3 py-2">
                <FileTextIcon
                  aria-hidden
                  className="size-5 shrink-0 text-primary"
                />
                <span className="min-w-0 flex-1 truncate text-sm">
                  {evidence.name}
                </span>
                <Badge variant="secondary">Being checked for viruses</Badge>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="self-start"
                disabled={upload.isPending}
                onClick={() => input.current?.click()}
              >
                {upload.isPending ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <UploadIcon data-icon="inline-start" />
                )}
                Attach the evidence
              </Button>
            )}
            <FieldDescription>
              The credit note or receipt, kept on the taxpayer&apos;s Tax
              Account. A credit by hand can&apos;t be saved without it.
            </FieldDescription>
          </Field>
          <Button
            type="button"
            className="self-start"
            disabled={!amountOk || !evidence}
            onClick={() => {
              append({
                type,
                amount: formatAmount(amount.replaceAll(",", "").trim()),
                source: "MANUAL",
                sourceId: null,
                evidenceAttachmentId: evidence!.id,
              })
              setAmount("")
              setEvidence(null)
            }}
          >
            Add credit
          </Button>
        </FieldSet>
      ) : null}
    </div>
  )
}
