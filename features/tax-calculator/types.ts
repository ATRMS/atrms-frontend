import type { Money } from "@/lib/money"

/** A statutory parameter version a calculation used (every answer lists them; TASK-F901). */
export interface ParameterUsed {
  code: string
  version: number
  value: string | boolean | { rate: string; upTo: string | null }[]
  effectiveFrom: string
  effectiveTo: string | null
  sourceReference: string | null
}

export interface BandRow {
  from: Money
  upTo: Money | null
  rate: string
  income: Money
  tax: Money
}

export type DeductionType =
  | "PENSION"
  | "NHF"
  | "NHIS"
  | "LIFE_INSURANCE_OR_ANNUITY"
  | "HOME_LOAN_INTEREST"

export type CreditType = "PAYE" | "WITHHOLDING_TAX" | "EARLIER_ASSESSMENT"

/** `POST /tax/calculations/individual` (PRD Appendix A.2). */
export interface IndividualRequest {
  taxYear: number
  income?: { label: string; amount: string }[]
  deductions?: { type: DeductionType; amount: string }[]
  annualRent?: string
  rentEvidence?: boolean
  levies?: { label: string; amount: string }[]
  penalties?: string
  interest?: string
  arrears?: string
  credits?: { type: CreditType; amount: string }[]
}

export interface IndividualResult {
  taxYear: number
  parametersOn: string
  income: { label: string; amount: Money }[]
  grossIncome: Money
  deductions: { type: DeductionType; amount: Money }[]
  totalDeductions: Money
  annualRent: Money | null
  rentEvidence: boolean
  rentRelief: Money
  chargeableIncome: Money
  bands: BandRow[]
  taxPayable: Money
  levies: { label: string; amount: Money }[]
  totalLevies: Money
  penalties: Money
  interest: Money
  credits: { type: CreditType; amount: Money }[]
  totalCredits: Money
  netTaxDue: Money
  inCredit: boolean
  arrears: Money
  amountPayable: Money
  parameters: ParameterUsed[]
}

/** `POST /tax/calculations/paye` (PRD Appendix A.3). */
export interface PayeRequest {
  period: string
  stateOfResidence: string
  monthlyGross: string
  monthlyBenefitsInKind?: string
  monthlyDeductions?: { type: DeductionType; amount: string }[]
  annualRent?: string
  rentEvidence?: boolean
  bonus?: string
  compensation?: string
}

export interface PayeResult {
  period: string
  parametersOn: string
  stateOfResidence: string
  annualGross: Money
  annualDeductions: Money
  rentRelief: Money
  chargeableIncome: Money
  bands: BandRow[]
  annualTax: Money
  monthlyPaye: Money
  bonus: Money
  bonusPaye: Money
  compensation: Money
  compensationExempt: Money
  compensationTaxable: Money
  compensationTax: Money
  totalDue: Money
  parameters: ParameterUsed[]
}

export type BenefitKind =
  | "EMPLOYER_ASSET"
  | "RENTED_ASSET"
  | "OTHER_BENEFIT"
  | "ACCOMMODATION"
  | "EXEMPT"

export type ExemptKind =
  | "CANTEEN_MEALS_OR_VOUCHERS"
  | "UNIFORM_OR_PROTECTIVE_CLOTHING"
  | "WORK_TOOLS_OR_EQUIPMENT"
  | "RELOCATION"

/** `POST /tax/calculations/benefit-in-kind`: only the chosen kind's fields are sent. */
export interface BenefitInKindRequest {
  taxYear: number
  kind: BenefitKind
  cost?: string
  marketValue?: string
  employeeContribution?: string
  annualRentOrHire?: string
  annualAmountSpent?: string
  annualRentalValue?: string
  annualIncome?: string
  employeeRent?: string
  exemptKind?: ExemptKind
}

export type BenefitRule =
  | "ASSET_COST"
  | "ASSET_MARKET_VALUE"
  | "RENT_OR_HIRE"
  | "AMOUNT_SPENT"
  | "ACCOMMODATION_RENTAL_VALUE"
  | "ACCOMMODATION_CAPPED"
  | "ACCOMMODATION_FULL_RENT_PAID"
  | "EXEMPT"

export interface BenefitInKindResult {
  taxYear: number
  kind: BenefitKind
  rule: BenefitRule
  basis: Money | null
  rate: string | null
  cap: Money | null
  reduction: Money | null
  annualValue: Money
  monthlyValue: Money
  parameters: ParameterUsed[]
}

export type PenaltyKind =
  | "LATE_FILING"
  | "LATE_PAYMENT"
  | "FAILURE_TO_DEDUCT"
  | "FAILURE_TO_REMIT"

/** `POST /tax/calculations/penalty` (PRD Appendix A.4). */
export interface PenaltyRequest {
  kind: PenaltyKind
  amount?: string
  dueDate: string
  filedOn?: string
  asOf?: string
}

/** One stretch of days at one yearly rate; also used by the arrears (TASK-F906). */
export interface ChargePeriod {
  from: string
  to: string
  days: number
  rate: string
  dayCount: number
  amount: Money
}

export interface PenaltyResult {
  kind: PenaltyKind
  amount: Money | null
  dueDate: string
  asOf: string | null
  filedOn: string | null
  monthsLate: number | null
  firstMonth: Money | null
  furtherMonths: number | null
  eachFurtherMonth: Money | null
  penaltyRate: string | null
  penalty: Money | null
  chargePeriods: ChargePeriod[]
  chargeTotal: Money | null
  interestPeriods: ChargePeriod[]
  interestTotal: Money | null
  total: Money
  parameters: ParameterUsed[]
}

export type Obligation =
  | "PIT_RETURN"
  | "ETDS_ANNUAL_RETURN"
  | "PAYE_REMITTANCE"
  | "WHT_REMITTANCE"
  | "NOA_PAYMENT"
  | "OBJECTION"
  | "DEMAND_NOTICE"
  | "EMPLOYER_CHANGE"

/** `GET /tax/due-dates?year=` (PRD Appendix A.5). */
export interface DueDatesResult {
  year: number
  dueDates: { obligation: Obligation; period: string; dueDate: string }[]
  fromEvents: { obligation: Obligation; days: number }[]
  parameters: ParameterUsed[]
}
