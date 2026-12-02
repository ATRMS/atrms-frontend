import { describe, expect, it } from "vitest"

import { authorityProfileToForm } from "@/features/authority-profile/schemas"
import { parameterProposalSchema } from "@/features/parameters/schemas"

const firstMessage = (
  valueType: Parameters<typeof parameterProposalSchema>[0],
  value: string
) =>
  parameterProposalSchema(valueType).safeParse({
    value,
    effectiveFrom: "2027-01-01",
    sourceReference: "",
  }).error?.issues[0]?.message

describe("a parameter proposal (S3)", () => {
  it("refuses an empty value instead of proposing 0", () => {
    expect(firstMessage("RATE", "")).toBe("Enter a value")
    expect(firstMessage("AMOUNT", "  ")).toBe("Enter a value")
  })

  it("checks the value for its kind", () => {
    expect(firstMessage("RATE", "150")).toBe("Enter a percentage from 0 to 100")
    expect(firstMessage("RATE", "20")).toBeUndefined()
    expect(firstMessage("DAYS", "2.5")).toBe("Enter a whole number of days")
    expect(firstMessage("DAY_OF_MONTH", "32")).toBe(
      "Enter a day of the month, from 1 to 31"
    )
    expect(firstMessage("DAY_OF_YEAR", "3-31")).toBe(
      "Use MM-DD, for example 03-31"
    )
    expect(firstMessage("DAY_OF_YEAR", "03-31")).toBeUndefined()
  })

  it("refuses tax bands left blank, and checks their limits", () => {
    const bands = (b: { upTo: string | null; rate: string }[]) =>
      firstMessage("BANDS", JSON.stringify(b))
    expect(bands([{ upTo: null, rate: "" }])).toBe("Enter the rate for band 1")
    expect(
      bands([
        { upTo: "800000", rate: "0" },
        { upTo: "500000", rate: "0.15" },
        { upTo: null, rate: "0.25" },
      ])
    ).toBe("Band 2: the upper limit must be above the band before")
    expect(
      bands([
        { upTo: "800000", rate: "0" },
        { upTo: null, rate: "0.15" },
      ])
    ).toBeUndefined()
  })

  it("needs the date it takes effect", () => {
    const result = parameterProposalSchema("AMOUNT").safeParse({
      value: "100",
      effectiveFrom: "",
      sourceReference: "",
    })
    expect(result.error?.issues[0]?.message).toBe(
      "Choose the date it takes effect"
    )
  })
})

describe("the authority profile form (B2)", () => {
  it("turns every empty field of a new profile into an empty string", () => {
    const values = authorityProfileToForm({
      name: null,
      shortName: null,
      authorityCode: null,
      stateCode: null,
      address: null,
      headName: null,
      headTitle: null,
      phone: null,
      email: null,
      website: null,
    })
    expect(Object.values(values).every((v) => v === "")).toBe(true)
  })
})
