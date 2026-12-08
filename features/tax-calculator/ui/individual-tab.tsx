"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"

import { Card, CardContent } from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { FieldGroup } from "@/components/ui/field"
import { Button } from "@/components/ui/button"
import { formatAmount, formatNaira, formatRate } from "@/lib/money"
import { calculateIndividual } from "@/features/tax-calculator/api/tax-calculator-api"
import {
  CREDIT_LABELS,
  DEDUCTION_LABELS,
} from "@/features/tax-calculator/lib/display"
import {
  emptyIndividual,
  individualSchema,
  toIndividualRequest,
  type IndividualForm,
} from "@/features/tax-calculator/schemas"
import type { IndividualResult } from "@/features/tax-calculator/types"
import {
  CalculateActions,
  CheckboxField,
  LineList,
  RENT_EVIDENCE,
  MoneyField,
  useCalculation,
  YearField,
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
import { CalculatorLayout } from "@/features/tax-calculator/ui/calculator-layout"

const FIELDS = Object.keys(emptyIndividual())

/** Individual tab (TASK-F901): an annual personal income tax computation, PRD Appendix A.2. */
export function IndividualTab() {
  const form = useForm<IndividualForm>({
    resolver: zodResolver(individualSchema),
    defaultValues: emptyIndividual(),
  })
  const calc = useCalculation(calculateIndividual, form.setError, FIELDS)
  const levies = useWatch({ control: form.control, name: "levies" })
  const [penalties, interest, arrears] = useWatch({
    control: form.control,
    name: ["penalties", "interest", "arrears"],
  })
  const extrasInUse =
    levies.length > 0 || Boolean(penalties || interest || arrears)

  return (
    <CalculatorLayout
      form={
        <Card>
          <CardContent>
            <form
              noValidate
              onSubmit={form.handleSubmit((values) =>
                calc.run(toIndividualRequest(values))
              )}
            >
              <FieldGroup className="gap-5">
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
                <Collapsible defaultOpen={extrasInUse}>
                  <CollapsibleTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full justify-between px-0"
                    >
                      Levies, penalties, interest and arrears
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <FieldGroup className="gap-4 pt-2">
                      <LineList
                        control={form.control}
                        name="levies"
                        legend="Levies"
                        addLabel="Add levy"
                        max={20}
                      />
                      <div className="grid gap-4 sm:grid-cols-3">
                        <MoneyField
                          control={form.control}
                          name="penalties"
                          label="Penalties"
                        />
                        <MoneyField
                          control={form.control}
                          name="interest"
                          label="Interest"
                        />
                        <MoneyField
                          control={form.control}
                          name="arrears"
                          label="Arrears"
                        />
                      </div>
                    </FieldGroup>
                  </CollapsibleContent>
                </Collapsible>
                <LineList
                  control={form.control}
                  name="credits"
                  legend="Credits"
                  addLabel="Add credit"
                  max={20}
                  options={CREDIT_LABELS}
                />
                <CalculateActions
                  pending={calc.pending}
                  onClear={() => {
                    form.reset(emptyIndividual())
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
            <IndividualResultView result={calc.result} />
          ) : !calc.error ? (
            <NoResultYet />
          ) : null}
        </>
      }
    />
  )
}

function rentReliefDetail(result: IndividualResult) {
  if (!result.rentEvidence) return "No evidence of rent: no relief"
  const rate = result.parameters.find((p) => p.code === "RENT_RELIEF_RATE")
  const cap = result.parameters.find((p) => p.code === "RENT_RELIEF_CAP")
  if (!result.annualRent || !rate || typeof rate.value !== "string")
    return undefined
  const capText =
    cap && typeof cap.value === "string"
      ? `, at most ${formatNaira({ amount: cap.value, currency: "NGN" })}`
      : ""
  return `${formatRate(rate.value)} of ${formatNaira(result.annualRent)} rent${capText}`
}

export function IndividualResultView({ result }: { result: IndividualResult }) {
  const lines = (items: { label: string; amount: { amount: string } }[]) =>
    items.map((i) => `${i.label} ${formatAmount(i.amount.amount)}`).join(" · ")
  return (
    <ResultCard description={parametersOn(result.parametersOn)}>
      <Steps>
        <Step
          n={1}
          label="Gross income"
          value={result.grossIncome}
          detail={lines(result.income)}
        />
        <Step
          n={2}
          label="Deductions"
          value={result.totalDeductions}
          detail={lines(
            result.deductions.map((d) => ({
              label: DEDUCTION_LABELS[d.type],
              amount: d.amount,
            }))
          )}
        />
        <Step
          n={3}
          label="Rent relief"
          value={result.rentRelief}
          detail={rentReliefDetail(result)}
        />
        <Step
          n={4}
          label="Chargeable income"
          value={result.chargeableIncome}
          strong
        />
        <Step n={5} label="Tax by band">
          <BandTable bands={result.bands} total={result.taxPayable} />
        </Step>
        <Step n={6} label="Tax payable" value={result.taxPayable} strong />
        <Step
          n={7}
          label="Levies, penalties and interest"
          detail={`Levies ${formatAmount(result.totalLevies.amount)} · Penalties ${formatAmount(result.penalties.amount)} · Interest ${formatAmount(result.interest.amount)}`}
        />
        <Step
          n={8}
          label="Credits"
          value={result.totalCredits}
          detail={lines(
            result.credits.map((c) => ({
              label: CREDIT_LABELS[c.type],
              amount: c.amount,
            }))
          )}
        />
        <Step
          n={9}
          label={result.inCredit ? "Net tax due: in credit" : "Net tax due"}
          value={result.netTaxDue}
        />
      </Steps>
      <Highlight
        label="10 · Amount payable"
        value={formatNaira(result.amountPayable)}
        detail={`Net tax due, plus arrears of ${formatNaira(result.arrears)}`}
      />
      <ParametersUsed parameters={result.parameters} />
    </ResultCard>
  )
}
