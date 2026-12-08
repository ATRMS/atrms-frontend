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
  it("shows a Yes/No value as Yes or No (TASK-F911)", () => {
    expect(formatParameterValue(true, "YES_NO")).toBe("Yes")
    expect(formatParameterValue(false, "YES_NO")).toBe("No")
    expect(formatParameterValue("false", "YES_NO")).toBe("No")
  })
})

describe("a Yes/No proposal", () => {
  it("takes only Yes or No", async () => {
    const { parameterProposalSchema } =
      await import("@/features/parameters/schemas")
    const schema = parameterProposalSchema("YES_NO")
    const ok = {
      effectiveFrom: "2027-01-01",
      sourceReference: "Board resolution 2026/14",
    }
    expect(schema.safeParse({ ...ok, value: "true" }).success).toBe(true)
    expect(schema.safeParse({ ...ok, value: "false" }).success).toBe(true)
    expect(
      schema.safeParse({ ...ok, value: "maybe" }).error?.issues[0].message
    ).toBe("Choose Yes or No")
  })
})

describe("the Yes/No editor", () => {
  it("is a switch labelled by its state", async () => {
    const { createElement } = await import("react")
    const { fireEvent, render, screen } = await import("@testing-library/react")
    const { ValueEditor } = await import("@/features/parameters/ui/value-editor")
    const onChange = vi.fn()
    render(createElement(ValueEditor, { valueType: "YES_NO", value: "false", onChange }))
    expect(screen.getByText("No")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("switch"))
    expect(onChange).toHaveBeenCalledWith("true")
  })
})
