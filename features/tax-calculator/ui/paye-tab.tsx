"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { Card, CardContent } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { formatAmount, formatNaira } from "@/lib/money"
import { calculatePaye } from "@/features/tax-calculator/api/tax-calculator-api"
import {
  DEDUCTION_LABELS,
  formatPeriod,
} from "@/features/tax-calculator/lib/display"
import {
  emptyPaye,
  payeSchema,
  toPayeRequest,
  type PayeForm,
} from "@/features/tax-calculator/schemas"
import type { PayeResult } from "@/features/tax-calculator/types"
import { CalculatorLayout } from "@/features/tax-calculator/ui/calculator-layout"
import {
  CalculateActions,
  CheckboxField,
  LineList,
  MoneyField,
  RENT_EVIDENCE,
  useCalculation,
} from "@/features/tax-calculator/ui/form-parts"
import {
  BandTable,
  CalculationError,
  Highlight,
  NoResultYet,
  parametersOn,
  ParametersUsed,
  ResultCard,
  Step,
  Steps,
} from "@/features/tax-calculator/ui/result-parts"

const FIELDS = Object.keys(emptyPaye())
const isZero = (amount: string) => /^0+(\.0+)?$/.test(amount)

/** PAYE tab (TASK-F902): one employee's PAYE for a month, PRD Appendix A.3. */
export function PayeTab() {
  const form = useForm<PayeForm>({
    resolver: zodResolver(payeSchema),
    defaultValues: emptyPaye(),
  })
  const calc = useCalculation(calculatePaye, form.setError, FIELDS)

  return (
    <CalculatorLayout
      form={
        <Card>
          <CardContent>
            <form
              noValidate
              onSubmit={form.handleSubmit((v) => calc.run(toPayeRequest(v)))}
            >
              <FieldGroup className="gap-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="period"
                    label="Month"
                    required
                    render={({ field, fieldState }) => (
                      <Input
                        {...field}
                        id={field.name}
                        type="month"
                        aria-invalid={fieldState.invalid}
                      />
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="stateOfResidence"
                    label="State of residence"
                    required
                    description="The state's code, like LA. PAYE is due to the state the employee lives in."
                    render={({ field, fieldState }) => (
                      <Input
                        {...field}
                        id={field.name}
                        maxLength={10}
                        className="uppercase"
                        aria-invalid={fieldState.invalid}
                      />
                    )}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <MoneyField
                    control={form.control}
                    name="monthlyGross"
                    label="Monthly gross pay"
                    required
                  />
                  <MoneyField
                    control={form.control}
                    name="monthlyBenefitsInKind"
                    label="Benefits in kind a month"
                    description="The monthly value from the Benefit in kind tab."
                  />
                </div>
                <LineList
                  control={form.control}
                  name="monthlyDeductions"
                  legend="Monthly deductions"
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
                <div className="grid gap-4 sm:grid-cols-2">
                  <MoneyField
                    control={form.control}
                    name="bonus"
                    label="Bonus paid this month"
                  />
                  <MoneyField
                    control={form.control}
                    name="compensation"
                    label="Compensation for loss of office"
                    description="Paid this month."
                  />
                </div>
                <CalculateActions
                  pending={calc.pending}
                  onClear={() => {
                    form.reset(emptyPaye())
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
            <PayeResultView result={calc.result} />
          ) : !calc.error ? (
            <NoResultYet />
          ) : null}
        </>
      }
    />
  )
}

export function PayeResultView({ result }: { result: PayeResult }) {
  const hasBonus = !isZero(result.bonus.amount)
  const hasCompensation = !isZero(result.compensation.amount)
  return (
    <ResultCard description={parametersOn(result.parametersOn)}>
      <Steps>
        <Step
          n={1}
          label="Annual gross"
          value={result.annualGross}
          detail="12 × the month's gross pay and benefits"
        />
        <Step n={2} label="Annual deductions" value={result.annualDeductions} />
        <Step n={3} label="Rent relief" value={result.rentRelief} />
        <Step
          n={4}
          label="Chargeable income"
          value={result.chargeableIncome}
          strong
        />
        <Step n={5} label="Tax by band">
          <BandTable bands={result.bands} total={result.annualTax} />
        </Step>
        <Step n={6} label="Annual tax" value={result.annualTax} />
      </Steps>
      <Highlight
        label="7 · Monthly PAYE"
        value={formatNaira(result.monthlyPaye)}
        detail="Annual tax ÷ 12"
      />
      {hasBonus || hasCompensation ? (
        <Steps start={8}>
          {hasBonus ? (
            <Step
              n={8}
              label="PAYE on the bonus"
              value={result.bonusPaye}
              detail={`Bonus ${formatAmount(result.bonus.amount)}`}
            />
          ) : null}
          {hasCompensation ? (
            <Step
              n={hasBonus ? 9 : 8}
              label="Withholding tax on compensation for loss of office"
              value={result.compensationTax}
              detail={`Paid ${formatAmount(result.compensation.amount)} · exempt ${formatAmount(result.compensationExempt.amount)} · taxable ${formatAmount(result.compensationTaxable.amount)}`}
            />
          ) : null}
        </Steps>
      ) : null}
      <Highlight
        label={`Total due to ${result.stateOfResidence} for ${formatPeriod(result.period)}`}
        value={formatNaira(result.totalDue)}
      />
      <ParametersUsed parameters={result.parameters} />
    </ResultCard>
  )
}
