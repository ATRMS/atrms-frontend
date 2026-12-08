"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { IsoDatePicker } from "@/components/shared/iso-date-picker"
import { Card, CardContent } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatDay } from "@/lib/format-day"
import { formatNaira, formatRate } from "@/lib/money"
import { calculatePenalty } from "@/features/tax-calculator/api/tax-calculator-api"
import { PENALTY_LABELS } from "@/features/tax-calculator/lib/display"
import {
  emptyPenalty,
  PENALTY_FIELDS,
  penaltyKinds,
  penaltySchema,
  toPenaltyRequest,
  type PenaltyForm,
} from "@/features/tax-calculator/schemas"
import type {
  PenaltyKind,
  PenaltyResult,
} from "@/features/tax-calculator/types"
import { CalculatorLayout } from "@/features/tax-calculator/ui/calculator-layout"
import {
  CalculateActions,
  MoneyField,
  useCalculation,
} from "@/features/tax-calculator/ui/form-parts"
import {
  CalculationError,
  Highlight,
  NoResultYet,
  ParametersUsed,
  PeriodTable,
  ResultCard,
  Step,
  Steps,
} from "@/features/tax-calculator/ui/result-parts"

const FIELDS = Object.keys(emptyPenalty())

const AMOUNT_LABEL: Record<PenaltyKind, string> = {
  LATE_FILING: "",
  LATE_PAYMENT: "Unpaid tax",
  FAILURE_TO_DEDUCT: "Tax not deducted",
  FAILURE_TO_REMIT: "Tax deducted but not remitted",
}

function DateField({
  control,
  name,
  label,
  required,
  description,
}: {
  control: ReturnType<typeof useForm<PenaltyForm>>["control"]
  name: "dueDate" | "filedOn" | "asOf"
  label: string
  required?: boolean
  description?: string
}) {
  return (
    <FormField
      control={control}
      name={name}
      label={label}
      required={required}
      description={description}
      render={({ field, fieldState }) => (
        <IsoDatePicker
          id={field.name}
          value={field.value}
          onChange={field.onChange}
          invalid={fieldState.invalid}
          placeholder="Choose a day"
        />
      )}
    />
  )
}

/** Penalty tab (TASK-F904): a penalty and its interest, PRD Appendix A.4. */
export function PenaltyTab() {
  const form = useForm<PenaltyForm>({
    resolver: zodResolver(penaltySchema),
    defaultValues: emptyPenalty(),
  })
  const calc = useCalculation(calculatePenalty, form.setError, FIELDS)
  const kind = useWatch({ control: form.control, name: "kind" })
  const fields: readonly string[] = PENALTY_FIELDS[kind]

  return (
    <CalculatorLayout
      form={
        <Card>
          <CardContent>
            <form
              noValidate
              onSubmit={form.handleSubmit((v) => calc.run(toPenaltyRequest(v)))}
            >
              <FieldGroup className="gap-5">
                <FormField
                  control={form.control}
                  name="kind"
                  label="What happened"
                  required
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => {
                        field.onChange(v)
                        form.clearErrors()
                      }}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {penaltyKinds.map((k) => (
                            <SelectItem key={k} value={k}>
                              {PENALTY_LABELS[k]}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}
                />
                {fields.includes("amount") ? (
                  <MoneyField
                    control={form.control}
                    name="amount"
                    label={AMOUNT_LABEL[kind]}
                    required
                  />
                ) : null}
                <div className="grid gap-4 sm:grid-cols-2">
                  <DateField
                    control={form.control}
                    name="dueDate"
                    label="Due date"
                    required
                  />
                  {fields.includes("filedOn") ? (
                    <DateField
                      control={form.control}
                      name="filedOn"
                      label="Filed on"
                      required
                    />
                  ) : null}
                  {fields.includes("asOf") ? (
                    <DateField
                      control={form.control}
                      name="asOf"
                      label="Work out to"
                      description="Today if left empty."
                    />
                  ) : null}
                </div>
                <CalculateActions
                  pending={calc.pending}
                  onClear={() => {
                    form.reset(emptyPenalty())
                    calc.reset()
                  }}
                />
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      }
      result={
        <>
          {calc.error ? <CalculationError error={calc.error} /> : null}
          {calc.result ? (
            <PenaltyResultView result={calc.result} />
          ) : !calc.error ? (
            <NoResultYet />
          ) : null}
        </>
      }
    />
  )
}

const isZero = (amount: string | undefined) =>
  !amount || /^0+(\.0+)?$/.test(amount)

function interestNote(dayCount: number | undefined) {
  return `Interest is the MPR plus the margin, simple and daily over ${dayCount ?? 365} days.`
}

export function PenaltyResultView({ result }: { result: PenaltyResult }) {
  if (isZero(result.total.amount))
    return (
      <ResultCard description={PENALTY_LABELS[result.kind]}>
        <p className="text-sm">Nothing is charged on or before the due date.</p>
        <ParametersUsed parameters={result.parameters} />
      </ResultCard>
    )
  const rate = result.penaltyRate ? formatRate(result.penaltyRate) : ""
  return (
    <ResultCard
      description={`${PENALTY_LABELS[result.kind]}, due ${formatDay(result.dueDate)}`}
    >
      {result.kind === "LATE_FILING" ? (
        <Steps>
          <Step
            n={1}
            label={`Filed ${result.monthsLate} month${result.monthsLate === 1 ? "" : "s"} late`}
            value={result.total}
            detail={`First month ${formatNaira(result.firstMonth)}, then ${result.furtherMonths} × ${formatNaira(result.eachFurtherMonth)}`}
          />
        </Steps>
      ) : null}
      {result.kind === "LATE_PAYMENT" || result.kind === "FAILURE_TO_DEDUCT" ? (
        <Steps>
          <Step
            n={1}
            label="Penalty"
            value={result.penalty}
            detail={`${rate} of the ${result.kind === "LATE_PAYMENT" ? "unpaid tax" : "tax not deducted"} of ${formatNaira(result.amount)}`}
          />
          {result.kind === "LATE_PAYMENT" ? (
            <Step
              n={2}
              label="Interest"
              detail={interestNote(result.interestPeriods[0]?.dayCount)}
            >
              <PeriodTable
                periods={result.interestPeriods}
                totalLabel="Interest"
                total={result.interestTotal}
              />
            </Step>
          ) : null}
        </Steps>
      ) : null}
      {result.kind === "FAILURE_TO_REMIT" ? (
        <Steps>
          <Step
            n={1}
            label="Charge"
            detail="At the yearly rate for failing to remit"
          >
            <PeriodTable
              periods={result.chargePeriods}
              totalLabel="Charge"
              total={result.chargeTotal}
            />
          </Step>
          <Step
            n={2}
            label="Interest"
            detail={interestNote(result.interestPeriods[0]?.dayCount)}
          >
            <PeriodTable
              periods={result.interestPeriods}
              totalLabel="Interest"
              total={result.interestTotal}
            />
          </Step>
        </Steps>
      ) : null}
      <Highlight
        label={
          result.kind === "LATE_PAYMENT"
            ? "Total: penalty and interest"
            : "Total"
        }
        value={formatNaira(result.total)}
        detail={
          result.kind === "FAILURE_TO_REMIT"
            ? `Includes the unremitted tax of ${formatNaira(result.amount)}`
            : undefined
        }
      />
      <ParametersUsed parameters={result.parameters} />
    </ResultCard>
  )
}
