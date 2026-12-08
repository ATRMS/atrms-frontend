import { formatDay } from "@/lib/format-day"
import { formatNaira, formatRate } from "@/lib/money"
import type {
  BenefitInKindResult,
  BenefitKind,
  CreditType,
  DeductionType,
  ExemptKind,
  Obligation,
  ParameterUsed,
  PenaltyKind,
} from "@/features/tax-calculator/types"

export const DEDUCTION_LABELS: Record<DeductionType, string> = {
  PENSION: "Pension",
  NHF: "National Housing Fund",
  NHIS: "Health insurance",
  LIFE_INSURANCE_OR_ANNUITY: "Life insurance or annuity",
  HOME_LOAN_INTEREST: "Interest on a home loan",
}

export const CREDIT_LABELS: Record<CreditType, string> = {
  PAYE: "PAYE",
  WITHHOLDING_TAX: "Withholding tax",
  EARLIER_ASSESSMENT: "An earlier assessment",
}

export const BENEFIT_LABELS: Record<BenefitKind, string> = {
  EMPLOYER_ASSET: "An asset the employer owns (car, furniture…)",
  RENTED_ASSET: "An asset the employer rents or hires",
  OTHER_BENEFIT: "Another benefit the employer pays for",
  ACCOMMODATION: "Accommodation",
  EXEMPT: "An exempt benefit",
}

export const EXEMPT_LABELS: Record<ExemptKind, string> = {
  CANTEEN_MEALS_OR_VOUCHERS: "Canteen meals or meal vouchers",
  UNIFORM_OR_PROTECTIVE_CLOTHING: "Uniform or protective clothing",
  WORK_TOOLS_OR_EQUIPMENT: "Tools or equipment for the work",
  RELOCATION: "Relocation",
}

export const PENALTY_LABELS: Record<PenaltyKind, string> = {
  LATE_FILING: "Late filing of a return",
  LATE_PAYMENT: "Late payment of tax",
  FAILURE_TO_DEDUCT: "Failure to deduct tax",
  FAILURE_TO_REMIT: "Failure to remit tax deducted",
}

export const OBLIGATION_LABELS: Record<Obligation, string> = {
  PIT_RETURN: "Personal income tax return",
  ETDS_ANNUAL_RETURN: "Employer's annual E-TDS return",
  PAYE_REMITTANCE: "PAYE and the Nominal Roll",
  WHT_REMITTANCE: "Withholding tax",
  NOA_PAYMENT: "Paying a Notice of Assessment",
  OBJECTION: "Objecting to an assessment",
  DEMAND_NOTICE: "Complying with a Demand Notice",
  EMPLOYER_CHANGE: "Reporting a change of employer particulars",
}

/** What a "counted from an event" deadline counts from. */
export const OBLIGATION_FROM: Partial<Record<Obligation, string>> = {
  NOA_PAYMENT: "from service",
  OBJECTION: "from service",
  DEMAND_NOTICE: "from the notice",
  EMPLOYER_CHANGE: "from the change",
}

type ValueType =
  | "RATE"
  | "AMOUNT"
  | "DAYS"
  | "DAY_OF_MONTH"
  | "DAY_OF_YEAR"
  | "BANDS"
  | "YES_NO"

/**
 * The value type of each statutory parameter the calculator can list. The answer carries the
 * value without its type, so the screen keeps this table (from the tenant catalogue, V19 to V48).
 */
const VALUE_TYPES: Record<string, ValueType> = {
  PIT_BANDS: "BANDS",
  RENT_RELIEF_CAP: "AMOUNT",
  COMPENSATION_EXEMPTION: "AMOUNT",
  LATE_FILING_FIRST_MONTH: "AMOUNT",
  LATE_FILING_EACH_FURTHER_MONTH: "AMOUNT",
  NOA_PAYMENT_DAYS: "DAYS",
  OBJECTION_DAYS: "DAYS",
  DEMAND_NOTICE_DAYS: "DAYS",
  EMPLOYER_CHANGE_DAYS: "DAYS",
  INTEREST_DAY_COUNT: "DAYS",
  PAYE_REMITTANCE_DAY: "DAY_OF_MONTH",
  WHT_REMITTANCE_DUE: "DAY_OF_MONTH",
  PIT_RETURN_DUE: "DAY_OF_YEAR",
  ETDS_ANNUAL_DUE: "DAY_OF_YEAR",
  MPR: "RATE",
  INTEREST_MARGIN: "RATE",
  OPENING_BALANCE_CHARGES: "YES_NO",
}

function valueTypeOf(code: string): ValueType | undefined {
  return VALUE_TYPES[code] ?? (code.endsWith("_RATE") ? "RATE" : undefined)
}

/** A parameter's value as people read it: "6 bands", "20%", "₦500,000.00", "365 days", "Yes". */
export function formatParameterUsed(parameter: ParameterUsed): string {
  const { value } = parameter
  if (Array.isArray(value))
    return `${value.length} band${value.length === 1 ? "" : "s"}`
  if (typeof value === "boolean") return value ? "Yes" : "No"
  switch (valueTypeOf(parameter.code)) {
    case "RATE":
      return formatRate(value)
    case "AMOUNT":
      return formatNaira({ amount: value, currency: "NGN" })
    case "DAYS":
      return `${value} days`
    case "DAY_OF_MONTH":
      return `Day ${value} of the month`
    case "DAY_OF_YEAR": {
      const [month, day] = value.split("-")
      return formatDay(`2001-${month}-${day}`).replace(/ 2001$/, "")
    }
    case "YES_NO":
      return value === "true" ? "Yes" : "No"
    default:
      return value
  }
}

/** The one sentence that says how a benefit in kind was valued (TASK-F903). */
export function benefitSentence(result: BenefitInKindResult): string {
  const basis = formatNaira(result.basis)
  const rate = formatRate(result.rate)
  const reduction = result.reduction
    ? `, less the employee's ${result.kind === "ACCOMMODATION" ? "rent" : "contribution"} (${formatNaira(result.reduction)})`
    : ""
  switch (result.rule) {
    case "ASSET_COST":
      return `${rate} of the asset's cost (${basis})${reduction}`
    case "ASSET_MARKET_VALUE":
      return `${rate} of the asset's market value (${basis})${reduction}`
    case "RENT_OR_HIRE":
      return `The annual rent or hire the employer pays (${basis})`
    case "AMOUNT_SPENT":
      return `What the employer spends in the year (${basis})`
    case "ACCOMMODATION_RENTAL_VALUE":
      return `The annual rental value (${basis}), under the cap of ${formatNaira(result.cap)}${reduction}`
    case "ACCOMMODATION_CAPPED":
      return `The cap: ${rate} of the annual income (${formatNaira(result.cap)})${reduction}`
    case "ACCOMMODATION_FULL_RENT_PAID":
      return "The employee pays at least the rental value, so there is no benefit"
    case "EXEMPT":
      return "This benefit is exempt"
  }
}

/** "2027-01" → "Jan 2027"; a year stays as it is. */
export function formatPeriod(period: string): string {
  return /^\d{4}-\d{2}$/.test(period)
    ? formatDay(`${period}-01`).replace(/^1 /, "")
    : period
}
