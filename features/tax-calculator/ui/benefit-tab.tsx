"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"

import { Card, CardContent } from "@/components/ui/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatNaira } from "@/lib/money"
import { calculateBenefitInKind } from "@/features/tax-calculator/api/tax-calculator-api"
import {
  BENEFIT_LABELS,
  benefitSentence,
  EXEMPT_LABELS,
} from "@/features/tax-calculator/lib/display"
import {
  BENEFIT_FIELDS,
  benefitKinds,
  benefitSchema,
  emptyBenefit,
  toBenefitRequest,
  type BenefitForm,
} from "@/features/tax-calculator/schemas"
import type {
  BenefitInKindResult,
  BenefitKind,
} from "@/features/tax-calculator/types"
import { CalculatorLayout } from "@/features/tax-calculator/ui/calculator-layout"
import {
  CalculateActions,
  MoneyField,
  useCalculation,
  YearField,
} from "@/features/tax-calculator/ui/form-parts"
import {
  CalculationError,
  Highlight,
  NoResultYet,
  ParametersUsed,
  ResultCard,
} from "@/features/tax-calculator/ui/result-parts"

const FIELDS = Object.keys(emptyBenefit())

/** Benefit in kind tab (TASK-F903): a benefit's yearly value and the twelfth for the Nominal Roll. */
export function BenefitTab() {
  const form = useForm<BenefitForm>({
    resolver: zodResolver(benefitSchema),
    defaultValues: emptyBenefit(),
  })
  const calc = useCalculation(calculateBenefitInKind, form.setError, FIELDS)
  const kind = useWatch({ control: form.control, name: "kind" })

  /** Switching kind clears the other kinds' fields, so nothing stale is sent or shown. */
  const changeKind = (next: BenefitKind) => {
    const blank = emptyBenefit()
    for (const k of benefitKinds) {
      if (k === next) continue
      for (const field of BENEFIT_FIELDS[k]) form.setValue(field, blank[field])
    }
    if (next !== "EXEMPT") form.setValue("exemptKind", undefined)
    form.clearErrors()
    form.setValue("kind", next)
  }

  return (
    <CalculatorLayout
      form={
        <Card>
          <CardContent>
            <form
              noValidate
              onSubmit={form.handleSubmit((v) => calc.run(toBenefitRequest(v)))}
            >
              <FieldGroup className="gap-5">
                <YearField control={form.control} name="taxYear" />
                <FieldSet>
                  <FieldLegend variant="label">The benefit</FieldLegend>
                  <RadioGroup
                    value={kind}
                    onValueChange={(v) => changeKind(v as BenefitKind)}
                  >
                    {benefitKinds.map((k) => (
                      <Field key={k} orientation="horizontal">
                        <RadioGroupItem value={k} id={`kind-${k}`} />
                        <FieldLabel
                          htmlFor={`kind-${k}`}
                          className="font-normal"
                        >
                          {BENEFIT_LABELS[k]}
                        </FieldLabel>
                      </Field>
                    ))}
                  </RadioGroup>
                </FieldSet>
                {kind === "EMPLOYER_ASSET" ? (
                  <>
                    <MoneyField
                      control={form.control}
                      name="cost"
                      label="The asset's cost"
                    />
                    <MoneyField
                      control={form.control}
                      name="marketValue"
                      label="Its market value"
                      description="Only if the cost isn't known."
                    />
                    <MoneyField
                      control={form.control}
                      name="employeeContribution"
                      label="The employee's contribution"
                    />
                  </>
                ) : null}
                {kind === "RENTED_ASSET" ? (
                  <MoneyField
                    control={form.control}
                    name="annualRentOrHire"
                    label="Annual rent or hire the employer pays"
                    required
                  />
                ) : null}
                {kind === "OTHER_BENEFIT" ? (
                  <MoneyField
                    control={form.control}
                    name="annualAmountSpent"
                    label="What the employer spends in the year"
                    required
                  />
                ) : null}
                {kind === "ACCOMMODATION" ? (
                  <>
                    <MoneyField
                      control={form.control}
                      name="annualRentalValue"
                      label="Annual rental value"
                      required
                    />
                    <MoneyField
                      control={form.control}
                      name="annualIncome"
                      label="The employee's annual income"
                      required
                      description="Gross income from the employment, other benefits in kind included, without the accommodation (the Nigeria Tax Act 2025)."
                    />
                    <MoneyField
                      control={form.control}
                      name="employeeRent"
                      label="Rent the employee pays"
                    />
                  </>
                ) : null}
                {kind === "EXEMPT" ? (
                  <Controller
                    control={form.control}
                    name="exemptKind"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="exemptKind">
                          The exempt benefit
                        </FieldLabel>
                        <Select
                          value={field.value ?? ""}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger
                            id="exemptKind"
                            aria-invalid={fieldState.invalid}
                          >
                            <SelectValue placeholder="Choose one" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {Object.entries(EXEMPT_LABELS).map(
                                ([value, text]) => (
                                  <SelectItem key={value} value={value}>
                                    {text}
                                  </SelectItem>
                                )
                              )}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        <FieldError
                          errors={
                            fieldState.error ? [fieldState.error] : undefined
                          }
                        />
                      </Field>
                    )}
                  />
                ) : null}
                <CalculateActions
                  pending={calc.pending}
                  onClear={() => {
                    form.reset(emptyBenefit())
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
            <BenefitResultView result={calc.result} />
          ) : !calc.error ? (
            <NoResultYet />
          ) : null}
        </>
      }
    />
  )
}

export function BenefitResultView({ result }: { result: BenefitInKindResult }) {
  return (
    <ResultCard description={`Tax year ${result.taxYear}`}>
      <p className="text-sm">{benefitSentence(result)}.</p>
      <div className="flex justify-between gap-4 text-sm">
        <span>Annual value</span>
        <span className="font-semibold tabular-nums">
          {formatNaira(result.annualValue)}
        </span>
      </div>
      <Highlight
        label="Monthly value"
        value={formatNaira(result.monthlyValue)}
        detail="For the Nominal Roll"
      />
      <ParametersUsed parameters={result.parameters} />
    </ResultCard>
  )
}
