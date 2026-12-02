import { describe, expect, it, vi } from "vitest"

import { formatParameterValue } from "@/features/parameters/ui/parameters.page"

vi.mock("@/features/authentication/actions/session.actions", () => ({
  getAccessToken: vi.fn(),
  refreshAuthCookies: vi.fn(),
  logout: vi.fn(),
  getSession: vi.fn(),
}))

describe("a parameter's value, as people read it", () => {
  it("words each kind of value", () => {
    expect(formatParameterValue("0.2", "RATE")).toBe("20%")
    expect(formatParameterValue("0.075", "RATE")).toBe("7.5%")
    expect(formatParameterValue("500000.00", "AMOUNT")).toMatch(/500,000\.00/)
    expect(formatParameterValue(30, "DAYS")).toBe("30 days")
    expect(formatParameterValue(10, "DAY_OF_MONTH")).toBe("Day 10 of the month")
    expect(formatParameterValue("03-31", "DAY_OF_YEAR")).toBe("31 Mar")
    expect(formatParameterValue([{ upTo: null, rate: "0.25" }], "BANDS")).toBe(
      "1 band"
    )
    expect(formatParameterValue(undefined, "RATE")).toBe("Not set")
  })
})
