import { describe, expect, it } from "vitest"

import {
  formatAmount,
  formatBalance,
  formatNaira,
  formatRate,
  MONEY_INPUT,
  standingOf,
  toAmount,
} from "@/lib/money"

const ngn = (amount: string) => ({ amount, currency: "NGN" as const })

describe("formatNaira", () => {
  it("groups the string's digits without turning it into a number", () => {
    expect(formatNaira(ngn("8400000.00"))).toBe("₦8,400,000.00")
    expect(formatNaira(ngn("999999999999999999.99"))).toBe(
      "₦999,999,999,999,999,999.99"
    )
  })
  it("keeps the minus sign and pads the kobo", () => {
    expect(formatNaira(ngn("-0.01"))).toBe("-₦0.01")
    expect(formatNaira(ngn("0.00"))).toBe("₦0.00")
    expect(formatNaira(ngn("1500"))).toBe("₦1,500.00")
    expect(formatNaira(ngn("33333.3"))).toBe("₦33,333.30")
  })
  it("shows a missing value as a dash", () => {
    expect(formatNaira(null)).toBe("—")
    expect(formatNaira(undefined)).toBe("—")
    expect(formatAmount("")).toBe("—")
  })
})

describe("formatRate", () => {
  it("moves the decimal point two places", () => {
    expect(formatRate("0.15")).toBe("15%")
    expect(formatRate("0.075")).toBe("7.5%")
    expect(formatRate("0")).toBe("0%")
    expect(formatRate("0.30")).toBe("30%")
    expect(formatRate("1")).toBe("100%")
    expect(formatRate(null)).toBe("—")
  })
})

describe("formatBalance", () => {
  it("says the balance in words, never with a minus sign", () => {
    expect(formatBalance(ngn("-600000.00"), "OWING")).toBe("₦600,000.00 owed")
    expect(formatBalance(ngn("20000.00"), "IN_CREDIT")).toBe(
      "₦20,000.00 in credit"
    )
    expect(formatBalance(ngn("0.00"), "CLEAR")).toBe("₦0.00")
  })
  it("works out the standing of a plain decimal", () => {
    expect(standingOf("-1000000.00")).toBe("OWING")
    expect(standingOf("0.00")).toBe("CLEAR")
    expect(standingOf("5.10")).toBe("IN_CREDIT")
  })
})

describe("money input", () => {
  it("accepts commas and at most two decimals", () => {
    expect(MONEY_INPUT.test("1,500,000.00")).toBe(true)
    expect(MONEY_INPUT.test("1500000")).toBe(true)
    expect(MONEY_INPUT.test("1500000.5")).toBe(true)
    expect(MONEY_INPUT.test("1,50,0")).toBe(false)
    expect(MONEY_INPUT.test("1.234")).toBe(false)
    expect(MONEY_INPUT.test("-5")).toBe(false)
  })
  it("strips the commas before sending", () => {
    expect(toAmount("1,500,000.00")).toBe("1500000.00")
  })
})
