import { describe, expect, it } from "vitest"

import {
  cacCheckRequest,
  ninCheckRequest,
} from "@/features/taxpayers/lib/registry-check"
import {
  blockingMatch,
  describeVerification,
  duplicateMatches,
  duplicateReasonRefusal,
  registryUnavailable,
  type DuplicateMatch,
} from "@/features/taxpayers/lib/taxpayer-errors"
import type { ApiError } from "@/types/api"

function apiError(over: Partial<ApiError>): ApiError {
  return {
    status: 400,
    error: "Bad Request",
    message: "refused",
    timestamp: "",
    path: "",
    traceId: "",
    code: null,
    messageKey: null,
    fieldErrors: [],
    ...over,
  }
}

function match(field: DuplicateMatch["field"]): DuplicateMatch {
  return {
    field,
    taxpayerId: "f4",
    taxId: null,
    name: "Ngozi Eze",
    registrationStatus: "PENDING",
  }
}

describe("the duplicate dialog (TASK-F808)", () => {
  it("reads the matches of a 409 taxpayer.duplicate", () => {
    const err = apiError({
      status: 409,
      messageKey: "taxpayer.duplicate",
      details: { matches: [match("phone"), match("email")] },
    })
    expect(duplicateMatches(err)).toHaveLength(2)
    expect(duplicateMatches(apiError({ messageKey: "other" }))).toBeNull()
  })

  it("can't accept a NIN or CAC number match, only a phone or email one", () => {
    expect(blockingMatch([match("phone"), match("email")])).toBeNull()
    expect(blockingMatch([match("phone"), match("nin")])).toBe("nin")
    expect(blockingMatch([match("cacNumber")])).toBe("cacNumber")
  })

  it("puts the server's refusal of a short reason under the reason", () => {
    expect(
      duplicateReasonRefusal(
        apiError({
          messageKey: "taxpayer.duplicate.override-reason",
          message: "Give a reason of at least 10 characters",
        })
      )
    ).toBe("Give a reason of at least 10 characters")
    expect(duplicateReasonRefusal(apiError({}))).toBeNull()
  })
})

describe("the NIN and CAC checks (TASK-F809)", () => {
  it("asks for a NIN check once the NIN has 11 digits and both names are in", () => {
    const filled = {
      nin: " 99999999991 ",
      firstName: "Ada",
      lastName: "Obi",
      dateOfBirth: "",
    }
    expect(ninCheckRequest(filled)).toEqual({
      kind: "NIN",
      number: "99999999991",
      firstName: "Ada",
      lastName: "Obi",
    })
    expect(
      ninCheckRequest({ ...filled, dateOfBirth: "1990-04-12" })
    ).toMatchObject({ dateOfBirth: "1990-04-12" })
    expect(ninCheckRequest({ ...filled, nin: "1234" })).toBeNull()
    expect(ninCheckRequest({ ...filled, lastName: " " })).toBeNull()
  })

  it("asks for a CAC check once the number and the company name are in", () => {
    expect(
      cacCheckRequest({ cacNumber: "RC9999991", companyName: "Zenith Ltd" })
    ).toEqual({ kind: "CAC", number: "RC9999991", companyName: "Zenith Ltd" })
    expect(
      cacCheckRequest({ cacNumber: "RC9999991", companyName: "" })
    ).toBeNull()
  })

  it("words each registry answer as the guide does", () => {
    expect(
      describeVerification({
        result: "MISMATCH",
        registryName: "Chinedu Okonkwo",
      })
    ).toBe("The registry has this number under Chinedu Okonkwo.")
    expect(
      describeVerification({ result: "NOT_FOUND", registryName: null })
    ).toBe("The registry has no such number.")
    expect(
      describeVerification({ result: "UNAVAILABLE", registryName: null })
    ).toBe("The registry isn't answering. Try again shortly.")
  })

  it("offers Try again only when the registry didn't answer", () => {
    const down = apiError({
      status: 503,
      messageKey: "taxpayer.verification.unavailable",
      details: { kind: "NIN", result: "UNAVAILABLE", registryName: null },
    })
    const mismatch = apiError({
      messageKey: "taxpayer.verification.failed",
      details: { kind: "NIN", result: "MISMATCH", registryName: "X" },
    })
    expect(registryUnavailable(down)).toBe(true)
    expect(registryUnavailable(mismatch)).toBe(false)
  })
})
