import { z } from "zod"

import { MONEY_INPUT, toAmount } from "@/lib/money"
import type {
  BenefitInKindRequest,
  BenefitKind,
  CreditType,
  DeductionType,
  ExemptKind,
  IndividualRequest,
  PayeRequest,
  PenaltyKind,
  PenaltyRequest,
} from "@/features/tax-calculator/types"

const MONEY_MESSAGE = "Enter an amount like 1,500,000.00"

/** An optional money field: empty, or digits with at most two decimals (commas allowed). */
const money = z
  .string()
  .trim()
  .refine((v) => v === "" || MONEY_INPUT.test(v), MONEY_MESSAGE)

const requiredMoney = z
  .string()
  .trim()
  .min(1, "Enter an amount")
  .refine((v) => MONEY_INPUT.test(v), MONEY_MESSAGE)

const year = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "Enter a year like 2026")
  .refine((v) => Number(v) >= 2000 && Number(v) <= 2100, "From 2000 to 2100")

const labelled = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Name the line")
    .max(100, "At most 100 characters"),
  amount: requiredMoney,
})

const deductionTypes = [
  "PENSION",
  "NHF",
  "NHIS",
  "LIFE_INSURANCE_OR_ANNUITY",
  "HOME_LOAN_INTEREST",
] as const satisfies readonly DeductionType[]
const creditTypes = [
  "PAYE",
  "WITHHOLDING_TAX",
  "EARLIER_ASSESSMENT",
] as const satisfies readonly CreditType[]

const deduction = z.object({
  type: z.enum(deductionTypes),
  amount: requiredMoney,
})
const credit = z.object({ type: z.enum(creditTypes), amount: requiredMoney })

/** Leaves an empty money field out of the request instead of sending "". */
const optionalAmount = (value: string) =>
  value.trim() === "" ? undefined : toAmount(value)

const nonEmpty = <T>(list: T[]) => (list.length ? list : undefined)

// ---- Individual (TASK-F901) ----
export const individualSchema = z.object({
  taxYear: year,
  income: z.array(labelled).max(50),
  deductions: z.array(deduction).max(20),
  annualRent: money,
  rentEvidence: z.boolean(),
  levies: z.array(labelled).max(20),
  penalties: money,
  interest: money,
  arrears: money,
  credits: z.array(credit).max(20),
})
export type IndividualForm = z.infer<typeof individualSchema>

export function emptyIndividual(): IndividualForm {
  return {
    taxYear: String(new Date().getFullYear()),
    income: [{ label: "Salary", amount: "" }],
    deductions: [],
    annualRent: "",
    rentEvidence: false,
    levies: [],
    penalties: "",
    interest: "",
    arrears: "",
    credits: [],
  }
}

export function toIndividualRequest(form: IndividualForm): IndividualRequest {
  return {
    taxYear: Number(form.taxYear),
    income: nonEmpty(
      form.income.map((l) => ({ label: l.label, amount: toAmount(l.amount) }))
    ),
    deductions: nonEmpty(
      form.deductions.map((d) => ({ type: d.type, amount: toAmount(d.amount) }))
    ),
    annualRent: optionalAmount(form.annualRent),
    rentEvidence: form.rentEvidence,
    levies: nonEmpty(
      form.levies.map((l) => ({ label: l.label, amount: toAmount(l.amount) }))
    ),
    penalties: optionalAmount(form.penalties),
    interest: optionalAmount(form.interest),
    arrears: optionalAmount(form.arrears),
    credits: nonEmpty(
      form.credits.map((c) => ({ type: c.type, amount: toAmount(c.amount) }))
    ),
  }
}

// ---- PAYE (TASK-F902) ----
export const payeSchema = z.object({
  period: z.string().regex(/^\d{4}-\d{2}$/, "Choose a month"),
  stateOfResidence: z
    .string()
    .trim()
    .min(1, "Enter the state's code, like LA")
    .max(10, "At most 10 characters"),
  monthlyGross: requiredMoney,
  monthlyBenefitsInKind: money,
  monthlyDeductions: z.array(deduction).max(20),
  annualRent: money,
  rentEvidence: z.boolean(),
  bonus: money,
  compensation: money,
})
export type PayeForm = z.infer<typeof payeSchema>

export function emptyPaye(): PayeForm {
  const now = new Date()
  return {
    period: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
    stateOfResidence: "",
    monthlyGross: "",
    monthlyBenefitsInKind: "",
    monthlyDeductions: [],
    annualRent: "",
    rentEvidence: false,
    bonus: "",
    compensation: "",
  }
}

export function toPayeRequest(form: PayeForm): PayeRequest {
  return {
    period: form.period,
    stateOfResidence: form.stateOfResidence.toUpperCase(),
    monthlyGross: toAmount(form.monthlyGross),
    monthlyBenefitsInKind: optionalAmount(form.monthlyBenefitsInKind),
    monthlyDeductions: nonEmpty(
      form.monthlyDeductions.map((d) => ({
        type: d.type,
        amount: toAmount(d.amount),
      }))
    ),
    annualRent: optionalAmount(form.annualRent),
    rentEvidence: form.rentEvidence,
    bonus: optionalAmount(form.bonus),
    compensation: optionalAmount(form.compensation),
  }
}

// ---- Benefit in kind (TASK-F903) ----
export const benefitKinds = [
  "EMPLOYER_ASSET",
  "RENTED_ASSET",
  "OTHER_BENEFIT",
  "ACCOMMODATION",
  "EXEMPT",
] as const satisfies readonly BenefitKind[]
export const exemptKinds = [
  "CANTEEN_MEALS_OR_VOUCHERS",
  "UNIFORM_OR_PROTECTIVE_CLOTHING",
  "WORK_TOOLS_OR_EQUIPMENT",
  "RELOCATION",
] as const satisfies readonly ExemptKind[]

/** The fields each kind of benefit uses; switching kind clears the others. */
export const BENEFIT_FIELDS = {
  EMPLOYER_ASSET: ["cost", "marketValue", "employeeContribution"],
  RENTED_ASSET: ["annualRentOrHire"],
  OTHER_BENEFIT: ["annualAmountSpent"],
  ACCOMMODATION: ["annualRentalValue", "annualIncome", "employeeRent"],
  EXEMPT: [],
} as const satisfies Record<BenefitKind, readonly string[]>

type BenefitMoneyField =
  (typeof BENEFIT_FIELDS)[keyof typeof BENEFIT_FIELDS][number]

export const benefitSchema = z
  .object({
    taxYear: year,
    kind: z.enum(benefitKinds),
    cost: money,
    marketValue: money,
    employeeContribution: money,
    annualRentOrHire: money,
    annualAmountSpent: money,
    annualRentalValue: money,
    annualIncome: money,
    employeeRent: money,
    exemptKind: z.enum(exemptKinds).optional(),
  })
  .superRefine((form, ctx) => {
    const need = (field: BenefitMoneyField | "exemptKind", message: string) =>
      ctx.addIssue({ code: "custom", path: [field], message })
    switch (form.kind) {
      case "EMPLOYER_ASSET":
        if (!form.cost && !form.marketValue)
          need("cost", "Enter the asset's cost or its market value")
        break
      case "RENTED_ASSET":
        if (!form.annualRentOrHire)
          need("annualRentOrHire", "Enter the annual rent or hire")
        break
      case "OTHER_BENEFIT":
        if (!form.annualAmountSpent)
          need("annualAmountSpent", "Enter what the employer spends")
        break
      case "ACCOMMODATION":
        if (!form.annualRentalValue)
          need("annualRentalValue", "Enter the annual rental value")
        if (!form.annualIncome)
          need("annualIncome", "Enter the employee's annual income")
        break
      case "EXEMPT":
        if (!form.exemptKind) need("exemptKind", "Choose the exempt benefit")
        break
    }
  })
export type BenefitForm = z.infer<typeof benefitSchema>

export function emptyBenefit(): BenefitForm {
  return {
    taxYear: String(new Date().getFullYear()),
    kind: "EMPLOYER_ASSET",
    cost: "",
    marketValue: "",
    employeeContribution: "",
    annualRentOrHire: "",
    annualAmountSpent: "",
    annualRentalValue: "",
    annualIncome: "",
    employeeRent: "",
    exemptKind: undefined,
  }
}

export function toBenefitRequest(form: BenefitForm): BenefitInKindRequest {
  const request: BenefitInKindRequest = {
    taxYear: Number(form.taxYear),
    kind: form.kind,
  }
  for (const field of BENEFIT_FIELDS[
    form.kind
  ] as readonly BenefitMoneyField[]) {
    const amount = optionalAmount(form[field])
    if (amount !== undefined) request[field] = amount
  }
  if (form.kind === "EXEMPT") request.exemptKind = form.exemptKind
  return request
}

// ---- Penalty (TASK-F904) ----
export const penaltyKinds = [
  "LATE_FILING",
  "LATE_PAYMENT",
  "FAILURE_TO_DEDUCT",
  "FAILURE_TO_REMIT",
] as const satisfies readonly PenaltyKind[]

/** The fields each kind of penalty uses besides its due date. */
export const PENALTY_FIELDS = {
  LATE_FILING: ["filedOn"],
  LATE_PAYMENT: ["amount", "asOf"],
  FAILURE_TO_DEDUCT: ["amount"],
  FAILURE_TO_REMIT: ["amount", "asOf"],
} as const satisfies Record<PenaltyKind, readonly string[]>

export const penaltySchema = z
  .object({
    kind: z.enum(penaltyKinds),
    amount: money,
    dueDate: z.string().min(1, "Choose the due date"),
    filedOn: z.string(),
    asOf: z.string(),
  })
  .superRefine((form, ctx) => {
    if (form.kind === "LATE_FILING" && !form.filedOn)
      ctx.addIssue({
        code: "custom",
        path: ["filedOn"],
        message: "Choose the day it was filed",
      })
    if (form.kind !== "LATE_FILING" && !form.amount)
      ctx.addIssue({
        code: "custom",
        path: ["amount"],
        message: "Enter the amount of tax",
      })
  })
export type PenaltyForm = z.infer<typeof penaltySchema>

export function emptyPenalty(): PenaltyForm {
  return {
    kind: "LATE_PAYMENT",
    amount: "",
    dueDate: "",
    filedOn: "",
    asOf: "",
  }
}

export function toPenaltyRequest(form: PenaltyForm): PenaltyRequest {
  const fields: readonly string[] = PENALTY_FIELDS[form.kind]
  return {
    kind: form.kind,
    dueDate: form.dueDate,
    amount: fields.includes("amount") ? optionalAmount(form.amount) : undefined,
    filedOn:
      fields.includes("filedOn") && form.filedOn ? form.filedOn : undefined,
    asOf: fields.includes("asOf") && form.asOf ? form.asOf : undefined,
  }
}
