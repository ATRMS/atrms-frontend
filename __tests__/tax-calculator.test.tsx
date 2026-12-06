import { render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

// The result views share a module with the calculator's API client, which reaches server-only code.
vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  usePathname: () => "/tax/calculator",
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string
    children: React.ReactNode
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

import {
  benefitSentence,
  formatParameterUsed,
  formatPeriod,
} from "@/features/tax-calculator/lib/display"
import {
  benefitSchema,
  emptyBenefit,
  emptyIndividual,
  emptyPenalty,
  penaltySchema,
  toBenefitRequest,
  toIndividualRequest,
  toPenaltyRequest,
} from "@/features/tax-calculator/schemas"
import type {
  BenefitInKindResult,
  IndividualResult,
  PayeResult,
  PenaltyResult,
} from "@/features/tax-calculator/types"
import { IndividualResultView } from "@/features/tax-calculator/ui/individual-tab"
import { PayeResultView } from "@/features/tax-calculator/ui/paye-tab"
import { PenaltyResultView } from "@/features/tax-calculator/ui/penalty-tab"
import { tabFromQuery } from "@/features/tax-calculator/ui/tax-calculator.page"

const m = (amount: string) => ({ amount, currency: "NGN" as const })
const A2 = "Nigeria Tax Act 2025 / PRD Appendix A"
const band = (
  from: string,
  upTo: string | null,
  rate: string,
  income: string,
  tax: string
) => ({
  from: m(from),
  upTo: upTo ? m(upTo) : null,
  rate,
  income: m(income),
  tax: m(tax),
})
const BANDS = [
  band("0.00", "800000.00", "0", "800000.00", "0.00"),
  band("800000.00", "3000000.00", "0.15", "2200000.00", "330000.00"),
  band("3000000.00", "12000000.00", "0.18", "4278000.00", "770040.00"),
  band("12000000.00", "25000000.00", "0.21", "0.00", "0.00"),
  band("25000000.00", "50000000.00", "0.23", "0.00", "0.00"),
  band("50000000.00", null, "0.25", "0.00", "0.00"),
]

/** The A.2 answer recorded from the backend tests (docs/frontend/epic-09-frontend-tax.md, F901). */
const individual: IndividualResult = {
  taxYear: 2026,
  parametersOn: "2026-12-31",
  income: [{ label: "Salary", amount: m("8400000.00") }],
  grossIncome: m("8400000.00"),
  deductions: [
    { type: "PENSION", amount: m("672000.00") },
    { type: "NHIS", amount: m("50000.00") },
    { type: "LIFE_INSURANCE_OR_ANNUITY", amount: m("100000.00") },
  ],
  totalDeductions: m("822000.00"),
  annualRent: m("1500000.00"),
  rentEvidence: true,
  rentRelief: m("300000.00"),
  chargeableIncome: m("7278000.00"),
  bands: BANDS,
  taxPayable: m("1100040.00"),
  levies: [],
  totalLevies: m("0.00"),
  penalties: m("0.00"),
  interest: m("0.00"),
  credits: [{ type: "PAYE", amount: m("900000.00") }],
  totalCredits: m("900000.00"),
  netTaxDue: m("200040.00"),
  inCredit: false,
  arrears: m("0.00"),
  amountPayable: m("200040.00"),
  parameters: [
    {
      code: "PIT_BANDS",
      version: 1,
      value: [
        { rate: "0", upTo: "800000.00" },
        { rate: "0.15", upTo: "3000000.00" },
        { rate: "0.18", upTo: "12000000.00" },
        { rate: "0.21", upTo: "25000000.00" },
        { rate: "0.23", upTo: "50000000.00" },
        { rate: "0.25", upTo: null },
      ],
      effectiveFrom: "2026-01-01",
      effectiveTo: null,
      sourceReference: A2,
    },
    {
      code: "RENT_RELIEF_CAP",
      version: 1,
      value: "500000.00",
      effectiveFrom: "2026-01-01",
      effectiveTo: null,
      sourceReference: A2,
    },
    {
      code: "RENT_RELIEF_RATE",
      version: 1,
      value: "0.20",
      effectiveFrom: "2026-01-01",
      effectiveTo: null,
      sourceReference: A2,
    },
  ],
}

describe("the Individual result (A.2)", () => {
  it("shows every step and ends at ₦200,040.00", () => {
    render(<IndividualResultView result={individual} />)
    expect(
      screen.getByText("Parameters in force on 31 Dec 2026")
    ).toBeInTheDocument()
    for (const label of [
      "Gross income",
      "Deductions",
      "Rent relief",
      "Chargeable income",
      "Tax by band",
      "Tax payable",
      "Credits",
      "Net tax due",
    ])
      expect(screen.getByText(label)).toBeInTheDocument()
    expect(screen.getByText("₦200,040.00")).toBeInTheDocument()
    expect(
      screen.getByText("20% of ₦1,500,000.00 rent, at most ₦500,000.00")
    ).toBeInTheDocument()
    expect(screen.getByText("7,278,000.00")).toBeInTheDocument()
  })
  it("keeps the bands with no income, in grey, and says 'and above' for the last", () => {
    render(<IndividualResultView result={individual} />)
    const bandTable = screen.getAllByRole("table")[0]
    const rows = within(bandTable)
      .getAllByRole("row")
      .filter((r) => within(r).queryByText(/%$/))
    expect(rows).toHaveLength(6)
    expect(rows[3].className).toContain("text-muted-foreground")
    expect(rows[2].className).not.toContain("text-muted-foreground")
    expect(screen.getByText("and above")).toBeInTheDocument()
  })
  it("lists the parameters used, linked to their versions", () => {
    render(<IndividualResultView result={individual} />)
    expect(screen.getByRole("link", { name: "PIT_BANDS" })).toHaveAttribute(
      "href",
      "/admin/parameters/PIT_BANDS?version=1"
    )
    expect(screen.getByText("6 bands")).toBeInTheDocument()
    expect(screen.getByText("₦500,000.00")).toBeInTheDocument()
  })
  it("says why there is no rent relief without evidence", () => {
    render(
      <IndividualResultView
        result={{ ...individual, rentEvidence: false, rentRelief: m("0.00") }}
      />
    )
    expect(
      screen.getByText("No evidence of rent: no relief")
    ).toBeInTheDocument()
  })
})

describe("the PAYE result (A.3)", () => {
  const paye: PayeResult = {
    period: "2027-01",
    parametersOn: "2027-01-31",
    stateOfResidence: "LA",
    annualGross: m("6900000.00"),
    annualDeductions: m("738000.00"),
    rentRelief: m("300000.00"),
    chargeableIncome: m("5862000.00"),
    bands: BANDS,
    annualTax: m("845160.00"),
    monthlyPaye: m("70430.00"),
    bonus: m("200000.00"),
    bonusPaye: m("36000.00"),
    compensation: m("60000000.00"),
    compensationExempt: m("50000000.00"),
    compensationTaxable: m("10000000.00"),
    compensationTax: m("1000000.00"),
    totalDue: m("1106430.00"),
    parameters: [],
  }
  it("gives the monthly PAYE, the bonus, the compensation and the total", () => {
    render(<PayeResultView result={paye} />)
    expect(screen.getByText("₦70,430.00")).toBeInTheDocument()
    expect(screen.getByText("36,000.00")).toBeInTheDocument()
    expect(screen.getByText("1,000,000.00")).toBeInTheDocument()
    expect(screen.getByText("₦1,106,430.00")).toBeInTheDocument()
    expect(screen.getByText("Total due to LA for Jan 2027")).toBeInTheDocument()
  })
  it("hides the bonus and compensation rows when they are zero", () => {
    render(
      <PayeResultView
        result={{ ...paye, bonus: m("0.00"), compensation: m("0.00") }}
      />
    )
    expect(screen.queryByText("PAYE on the bonus")).not.toBeInTheDocument()
    expect(
      screen.queryByText(/compensation for loss of office/)
    ).not.toBeInTheDocument()
  })
})

describe("the Penalty result (A.4)", () => {
  const latePayment: PenaltyResult = {
    kind: "LATE_PAYMENT",
    amount: m("1000000.00"),
    dueDate: "2070-03-15",
    asOf: "2070-04-14",
    filedOn: null,
    monthsLate: null,
    firstMonth: null,
    furtherMonths: null,
    eachFurtherMonth: null,
    penaltyRate: "0.1",
    penalty: m("100000.00"),
    chargePeriods: [],
    chargeTotal: null,
    interestPeriods: [
      {
        from: "2070-03-16",
        to: "2070-03-31",
        days: 16,
        rate: "0.30",
        dayCount: 365,
        amount: m("13150.68"),
      },
      {
        from: "2070-04-01",
        to: "2070-04-14",
        days: 14,
        rate: "0.28",
        dayCount: 365,
        amount: m("10739.73"),
      },
    ],
    interestTotal: m("23890.41"),
    total: m("123890.41"),
    parameters: [],
  }
  it("shows one interest row per rate, and the total", () => {
    render(<PenaltyResultView result={latePayment} />)
    expect(screen.getByText("30%")).toBeInTheDocument()
    expect(screen.getByText("28%")).toBeInTheDocument()
    expect(screen.getByText("23,890.41")).toBeInTheDocument()
    expect(screen.getByText("₦123,890.41")).toBeInTheDocument()
    expect(
      screen.getByText("10% of the unpaid tax of ₦1,000,000.00")
    ).toBeInTheDocument()
  })
  it("explains a late filing", () => {
    render(
      <PenaltyResultView
        result={{
          ...latePayment,
          kind: "LATE_FILING",
          amount: null,
          monthsLate: 2,
          firstMonth: m("100000.00"),
          furtherMonths: 1,
          eachFurtherMonth: m("50000.00"),
          penaltyRate: null,
          penalty: null,
          interestPeriods: [],
          interestTotal: null,
          total: m("150000.00"),
        }}
      />
    )
    expect(screen.getByText("Filed 2 months late")).toBeInTheDocument()
    expect(
      screen.getByText("First month ₦100,000.00, then 1 × ₦50,000.00")
    ).toBeInTheDocument()
  })
  it("says nothing is charged on or before the due date", () => {
    render(
      <PenaltyResultView
        result={{
          ...latePayment,
          penalty: m("0.00"),
          interestPeriods: [],
          total: m("0.00"),
        }}
      />
    )
    expect(
      screen.getByText("Nothing is charged on or before the due date.")
    ).toBeInTheDocument()
  })
})

describe("requests", () => {
  it("strips commas and leaves empty lines and fields out", () => {
    const request = toIndividualRequest({
      ...emptyIndividual(),
      taxYear: "2026",
      income: [{ label: "Salary", amount: "8,400,000.00" }],
      annualRent: "1,500,000",
      rentEvidence: true,
    })
    expect(request).toMatchObject({
      taxYear: 2026,
      income: [{ label: "Salary", amount: "8400000.00" }],
      annualRent: "1500000",
      rentEvidence: true,
    })
    expect(request.deductions).toBeUndefined()
    expect(request.penalties).toBeUndefined()
  })
  it("sends only the chosen benefit's fields", () => {
    const request = toBenefitRequest({
      ...emptyBenefit(),
      taxYear: "2026",
      kind: "EMPLOYER_ASSET",
      cost: "10,000,000.00",
      employeeContribution: "100000",
      annualRentalValue: "999",
    })
    expect(request).toEqual({
      taxYear: 2026,
      kind: "EMPLOYER_ASSET",
      cost: "10000000.00",
      employeeContribution: "100000",
    })
  })
  it("needs a cost or a market value for an employer's asset", () => {
    const result = benefitSchema.safeParse({
      ...emptyBenefit(),
      kind: "EMPLOYER_ASSET",
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].path).toEqual(["cost"])
  })
  it("needs the filing day for a late filing, and an amount otherwise", () => {
    expect(
      penaltySchema.safeParse({
        ...emptyPenalty(),
        kind: "LATE_FILING",
        dueDate: "2027-03-31",
      }).error?.issues[0].path
    ).toEqual(["filedOn"])
    expect(
      penaltySchema.safeParse({
        ...emptyPenalty(),
        kind: "LATE_PAYMENT",
        dueDate: "2027-03-31",
      }).error?.issues[0].path
    ).toEqual(["amount"])
    expect(
      toPenaltyRequest({
        kind: "LATE_FILING",
        amount: "5",
        dueDate: "2027-03-31",
        filedOn: "2027-05-01",
        asOf: "2027-06-01",
      })
    ).toEqual({
      kind: "LATE_FILING",
      dueDate: "2027-03-31",
      filedOn: "2027-05-01",
      amount: undefined,
      asOf: undefined,
    })
  })
})

describe("display", () => {
  it("shows each parameter's value by its type", () => {
    const p = (code: string, value: string | boolean) => ({
      code,
      version: 1,
      value,
      effectiveFrom: "2026-01-01",
      effectiveTo: null,
      sourceReference: null,
    })
    expect(formatParameterUsed(p("MPR", "0.27"))).toBe("27%")
    expect(formatParameterUsed(p("BIK_ASSET_RATE", "0.05"))).toBe("5%")
    expect(
      formatParameterUsed(p("COMPENSATION_EXEMPTION", "50000000.00"))
    ).toBe("₦50,000,000.00")
    expect(formatParameterUsed(p("INTEREST_DAY_COUNT", "365"))).toBe("365 days")
    expect(formatParameterUsed(p("PAYE_REMITTANCE_DAY", "10"))).toBe(
      "Day 10 of the month"
    )
    expect(formatParameterUsed(p("PIT_RETURN_DUE", "03-31"))).toBe("31 Mar")
    expect(formatParameterUsed(p("OPENING_BALANCE_CHARGES", false))).toBe("No")
  })
  it("says how a benefit was valued", () => {
    const bik: BenefitInKindResult = {
      taxYear: 2026,
      kind: "EMPLOYER_ASSET",
      rule: "ASSET_COST",
      basis: m("10000000.00"),
      rate: "0.05",
      cap: null,
      reduction: m("100000.00"),
      annualValue: m("400000.00"),
      monthlyValue: m("33333.33"),
      parameters: [],
    }
    expect(benefitSentence(bik)).toBe(
      "5% of the asset's cost (₦10,000,000.00), less the employee's contribution (₦100,000.00)"
    )
    expect(benefitSentence({ ...bik, rule: "EXEMPT" })).toBe(
      "This benefit is exempt"
    )
  })
  it("reads months and tabs", () => {
    expect(formatPeriod("2027-01")).toBe("Jan 2027")
    expect(formatPeriod("2026")).toBe("2026")
    expect(tabFromQuery("paye")).toBe("paye")
    expect(tabFromQuery("nonsense")).toBe("individual")
    expect(tabFromQuery(null)).toBe("individual")
  })
})
