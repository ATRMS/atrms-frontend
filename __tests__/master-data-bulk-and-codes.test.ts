import { describe, expect, it } from "vitest"

import { uploadRowProblems } from "@/features/sectors/lib/sector-upload"
import { stateAgencySchema } from "@/features/state-agencies/schemas"
import { toTaxOfficeWritePayload } from "@/features/tax-offices/lib/tax-office-payload"
import type { ApiError } from "@/types/api"

function refusal(details?: Record<string, unknown>): ApiError {
  return {
    status: 400,
    error: "Bad Request",
    message: "Nothing was imported: 2 rows need fixing",
    timestamp: "",
    path: "/api/v1/master-data/sectors/import",
    traceId: "t",
    code: null,
    messageKey: "master-data.import.rows-invalid",
    fieldErrors: [],
    details,
  }
}

describe("sector upload problems", () => {
  it("lists each line the server names", () => {
    expect(
      uploadRowProblems(
        refusal({
          rows: [
            { line: 3, messageKey: "x", message: "Line 3: the name is empty" },
            {
              line: 5,
              messageKey: "y",
              message: "Line 5: Oil is already on line 2",
            },
          ],
        })
      )
    ).toEqual([
      { line: 3, message: "Line 3: the name is empty" },
      { line: 5, message: "Line 5: Oil is already on line 2" },
    ])
  })

  it("is empty for a refusal without rows", () => {
    expect(uploadRowProblems(refusal())).toEqual([])
    expect(uploadRowProblems(refusal({ rows: "bad" }))).toEqual([])
  })
})

describe("generated codes", () => {
  it("sends no code when a tax office is added", () => {
    const payload = toTaxOfficeWritePayload({
      code: "",
      name: "Uyo Office",
      regionId: "00000000-0000-4000-8000-000000000001",
      address: "1 Wellington Bassey Way",
      phone: "08031234567",
      email: "uyo@irs.test",
    })
    expect(payload.code).toBeUndefined()
  })
})

describe("State Agency initials", () => {
  const base = {
    code: "MOF",
    name: "Ministry of Finance",
    accountingOfficer: "",
    address: "",
    phone: "",
    email: "",
  }

  it("are kept in capitals", () => {
    expect(stateAgencySchema.parse({ ...base, initials: "mof" }).initials).toBe(
      "MOF"
    )
  })

  it("are optional", () => {
    expect(
      stateAgencySchema.parse({ ...base, initials: "" }).initials
    ).toBeNull()
  })

  it("refuse spaces", () => {
    expect(
      stateAgencySchema.safeParse({ ...base, initials: "M O F" }).success
    ).toBe(false)
  })
})
