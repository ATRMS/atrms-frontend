import { describe, expect, it } from "vitest"

import { compactPhone, formatPhone, limitPhone } from "@/lib/phone"

describe("phone numbers", () => {
  it("groups a local mobile number 4-3-4", () => {
    expect(formatPhone("08031234567")).toBe("0803 123 4567")
    expect(formatPhone("0803")).toBe("0803")
    expect(formatPhone("080312")).toBe("0803 12")
  })

  it("groups an international Nigerian number after +234", () => {
    expect(formatPhone("+2348031234567")).toBe("+234 803 123 4567")
    expect(formatPhone("+234")).toBe("+234")
  })

  it("keeps only digits and a leading plus", () => {
    expect(compactPhone(" (0803) 123-4567 ")).toBe("08031234567")
    expect(compactPhone("+234 803 123 4567")).toBe("+2348031234567")
  })

  it("stops at the longest number of each kind", () => {
    expect(limitPhone("080312345678")).toBe("08031234567")
    expect(limitPhone("+23480312345678")).toBe("+2348031234567")
  })
})
