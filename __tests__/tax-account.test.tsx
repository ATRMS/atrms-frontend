import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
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
  ledgerLinks,
  shortBalance,
} from "@/features/tax-accounts/lib/ledger-display"
import type {
  Arrears,
  LedgerEntry,
  StatementDocument,
} from "@/features/tax-accounts/types"
import { ArrearsView } from "@/features/tax-accounts/ui/arrears"
import { closingInWords } from "@/features/tax-accounts/ui/statements"
import { ledgerFiltersFrom } from "@/features/tax-accounts/ui/tax-account-tab"
import { detailTabFrom } from "@/features/taxpayers/ui/taxpayer-detail-tabs"

const m = (amount: string) => ({ amount, currency: "NGN" as const })

/** The arrears recorded from the backend tests (guide F906): a payment and an MPR change each start a period. */
const arrears: Arrears = {
  taxAccountId: "c608b592",
  taxpayerId: "9636d492",
  asOf: "2080-06-30",
  lines: [
    {
      entryId: "00aeaaa7",
      type: "LIABILITY",
      taxTypeId: "3b01b38f",
      taxTypeCode: "PIT",
      taxTypeName: "Personal Income Tax",
      taxYear: 2079,
      sourceType: "ASSESSMENT",
      sourceId: "f5d8191d",
      reference: "ASM-2079",
      dueDate: "2080-03-31",
      amountDue: m("1000000.00"),
      paid: m("400000.00"),
      balance: m("600000.00"),
      overdue: true,
      daysOverdue: 91,
      penaltyRate: "0.1",
      penalty: m("100000.00"),
      interestPeriods: [
        {
          from: "2080-04-01",
          to: "2080-04-30",
          days: 30,
          rate: "0.30",
          dayCount: 365,
          amount: m("24657.53"),
        },
        {
          from: "2080-05-01",
          to: "2080-05-10",
          days: 10,
          rate: "0.28",
          dayCount: 365,
          amount: m("7671.23"),
        },
        {
          from: "2080-05-11",
          to: "2080-06-30",
          days: 51,
          rate: "0.28",
          dayCount: 365,
          amount: m("23473.97"),
        },
      ],
      interest: m("55802.73"),
      total: m("755802.73"),
    },
  ],
  balance: m("600000.00"),
  overdueBalance: m("600000.00"),
  penalty: m("100000.00"),
  interest: m("55802.73"),
  total: m("755802.73"),
  chargesUnavailable: null,
  parameters: [],
}

describe("the arrears", () => {
  it("shows the line, its badge and the totals, and says the charges aren't posted", () => {
    render(<ArrearsView data={arrears} />)
    expect(screen.getByText("91 days overdue")).toBeInTheDocument()
    expect(screen.getAllByText("₦755,802.73").length).toBeGreaterThan(0)
    expect(
      screen.getByText(/they are not yet charged to the account/)
    ).toBeInTheDocument()
  })
  it("opens a row to its three interest periods", () => {
    render(<ArrearsView data={arrears} />)
    expect(screen.queryByText("23,473.97")).not.toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", {
        name: /Show the interest periods for ASM-2079/,
      })
    )
    expect(screen.getByText("24,657.53")).toBeInTheDocument()
    expect(screen.getByText("7,671.23")).toBeInTheDocument()
    expect(screen.getByText("23,473.97")).toBeInTheDocument()
  })
  it("warns when the MPR is missing and shows dashes, not zeros", () => {
    const line = {
      ...arrears.lines[0],
      penaltyRate: null,
      penalty: null,
      interestPeriods: [],
      interest: null,
      total: m("600000.00"),
    }
    render(
      <ArrearsView
        data={{
          ...arrears,
          lines: [line],
          penalty: null,
          interest: null,
          total: m("600000.00"),
          chargesUnavailable: "MPR",
        }}
      />
    )
    expect(
      screen.getByText("Penalty and interest are not shown")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Open MPR in Statutory parameters" })
    ).toHaveAttribute("href", "/admin/parameters/MPR")
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(4)
  })
  it("says a carried-over line bears no new charges", () => {
    const line = {
      ...arrears.lines[0],
      type: "OPENING_BALANCE" as const,
      penaltyRate: null,
      penalty: null,
      interestPeriods: [],
      interest: null,
    }
    render(<ArrearsView data={{ ...arrears, lines: [line] }} />)
    expect(screen.getByText("Carried over: no new charges")).toBeInTheDocument()
  })
  it("says when nothing is outstanding", () => {
    render(<ArrearsView data={{ ...arrears, lines: [] }} />)
    expect(
      screen.getByText("Nothing is outstanding on 30 Jun 2080")
    ).toBeInTheDocument()
  })
})

const entry = (over: Partial<LedgerEntry>): LedgerEntry => ({
  id: "a",
  taxTypeId: "t",
  taxTypeCode: "PIT",
  taxTypeName: "Personal Income Tax",
  taxYear: 2025,
  type: "LIABILITY",
  direction: "DEBIT",
  amount: m("300.00"),
  description: "Tax assessed",
  descriptionKey: "tax-account.entry-type.liability",
  descriptionArgs: [],
  appliesToEntryId: null,
  reversesEntryId: null,
  reversedByEntryId: null,
  sourceType: "ASSESSMENT",
  sourceId: null,
  reference: "ASM-1",
  effectiveDate: "2026-03-31",
  postedAt: "2026-12-05T23:24:43Z",
  runningBalance: m("-300.00"),
  ...over,
})

describe("the ledger", () => {
  it("says a ledger balance in words", () => {
    expect(shortBalance(m("-300.00"))).toBe("300.00 owed")
    expect(shortBalance(m("20.00"))).toBe("20.00 in credit")
    expect(shortBalance(m("0.00"))).toBe("0.00")
    expect(shortBalance(m("-0.00"))).toBe("0.00")
  })
  it("links a reversed line and its reversal both ways", () => {
    const liability = entry({ reversedByEntryId: "b" })
    const reversal = entry({
      id: "b",
      type: "REVERSAL",
      direction: "CREDIT",
      reversesEntryId: "a",
      reference: null,
    })
    const onPage = new Map([
      ["a", liability],
      ["b", reversal],
    ])
    expect(ledgerLinks(liability, onPage).reversedBy).toEqual({
      anchor: "#entry-b",
    })
    expect(ledgerLinks(reversal, onPage).undoes).toEqual({
      text: "Undoes ASM-1",
      anchor: "#entry-a",
    })
    expect(ledgerLinks(reversal, new Map()).undoes).toEqual({
      text: "Undoes an earlier line",
      anchor: null,
    })
  })
  it("says what a payment pays", () => {
    const payment = entry({
      id: "p",
      type: "PAYMENT",
      direction: "CREDIT",
      appliesToEntryId: "a",
    })
    expect(ledgerLinks(payment, new Map([["a", entry({})]])).pays).toBe(
      "Pays ASM-1"
    )
    expect(ledgerLinks(payment, new Map()).pays).toBe(
      "Applied to an earlier liability"
    )
  })
  it("reads its filters from the address", () => {
    expect(
      ledgerFiltersFrom(
        new URLSearchParams(
          "tab=tax-account&taxType=t1&year=2025&from=2026-01-01"
        )
      )
    ).toEqual({
      taxTypeId: "t1",
      year: 2025,
      from: "2026-01-01",
      to: undefined,
    })
    expect(
      ledgerFiltersFrom(new URLSearchParams("year=abc")).year
    ).toBeUndefined()
  })
})

describe("statements and the detail tabs", () => {
  it("puts a statement's plain closing balance in words", () => {
    const s = {
      details: { closingBalance: "-1000000.00" },
    } as StatementDocument
    expect(closingInWords(s)).toBe("₦1,000,000.00 owed")
    expect(
      closingInWords({
        details: { closingBalance: "0.00" },
      } as StatementDocument)
    ).toBe("₦0.00")
  })
  it("opens the tab named in the address", () => {
    expect(detailTabFrom("tax-account")).toBe("tax-account")
    expect(detailTabFrom("history")).toBe("history")
    expect(detailTabFrom(null)).toBe("particulars")
    expect(detailTabFrom("ledger")).toBe("particulars")
  })
})

describe("the Tax Accounts list", () => {
  it("reads its filters and page from the address", async () => {
    const { listParamsFrom } =
      await import("@/features/tax-accounts/ui/tax-accounts.page")
    expect(
      listParamsFrom(
        new URLSearchParams(
          "category=CORPORATE&taxOffice=o1&asOf=2026-12-06&page=2"
        )
      )
    ).toEqual({
      page: 2,
      size: 20,
      category: "CORPORATE",
      taxOfficeId: "o1",
      asOf: "2026-12-06",
    })
    expect(
      listParamsFrom(new URLSearchParams("category=NONSENSE&page=-1"))
    ).toMatchObject({
      page: 0,
      category: undefined,
    })
  })
  it("opens a row on the taxpayer's Tax Account tab", async () => {
    const { accountHref } =
      await import("@/features/tax-accounts/ui/tax-accounts.page")
    expect(accountHref({ taxpayerId: "f846150f" })).toBe(
      "/admin/taxpayers/open/f846150f?tab=tax-account"
    )
  })
})
