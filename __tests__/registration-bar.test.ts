import { describe, expect, it } from "vitest"

import {
  latestReturnRemarks,
  registrationActionError,
  registrationActionSuccess,
  registrationBarMode,
  registrationMaker,
} from "@/features/taxpayers/lib/registration-bar"
import { duplicateFieldTitle } from "@/features/taxpayers/lib/taxpayer-errors"
import type { WorkflowHistoryItem } from "@/features/workflow/types"
import type { ApiError } from "@/types/api"

function apiError(over: Partial<ApiError>): ApiError {
  return {
    status: 403,
    error: "Forbidden",
    message: "server words",
    timestamp: "",
    path: "",
    traceId: "",
    code: null,
    messageKey: null,
    fieldErrors: [],
    ...over,
  }
}

function entry(
  actorId: string,
  action: string,
  remarks: string | null = null
): WorkflowHistoryItem {
  return {
    actorId,
    actorName: actorId,
    action,
    fromState: "",
    toState: "",
    level: action === "SUBMIT" ? 0 : 1,
    remarks,
    actedAt: "2026-12-01T09:00:00Z",
  }
}

const submitted = [entry("officer", "SUBMIT")]

describe("registrationBarMode", () => {
  it("lets a supervisor review a pending registration", () => {
    expect(
      registrationBarMode({
        registrationStatus: "PENDING",
        meId: "sup",
        history: submitted,
        canApprove: true,
      })
    ).toBe("review")
  })

  it("never lets the maker review their own registration", () => {
    expect(
      registrationBarMode({
        registrationStatus: "PENDING",
        meId: "officer",
        history: submitted,
        canApprove: true,
      })
    ).toBe("maker-waiting")
  })

  it("shows nothing to a user who can't approve", () => {
    expect(
      registrationBarMode({
        registrationStatus: "PENDING",
        meId: "clerk",
        history: submitted,
        canApprove: false,
      })
    ).toBe("none")
  })

  it("lets the maker of a returned registration fix and resubmit it, and nobody else", () => {
    const returned = [
      ...submitted,
      entry("sup", "RETURN", "Add the middle name"),
    ]
    expect(
      registrationBarMode({
        registrationStatus: "RETURNED",
        meId: "officer",
        history: returned,
        canApprove: false,
      })
    ).toBe("resubmit")
    expect(
      registrationBarMode({
        registrationStatus: "RETURNED",
        meId: "sup",
        history: returned,
        canApprove: true,
      })
    ).toBe("none")
  })

  it("lets the supervisor who returned it approve the resubmission", () => {
    const resubmitted = [
      ...submitted,
      entry("sup", "RETURN", "Fix"),
      entry("officer", "SUBMIT"),
    ]
    expect(
      registrationBarMode({
        registrationStatus: "PENDING",
        meId: "sup",
        history: resubmitted,
        canApprove: true,
      })
    ).toBe("review")
  })

  it("shows nothing once the registration is decided", () => {
    for (const status of ["APPROVED", "REJECTED", "CANCELLED"] as const) {
      expect(
        registrationBarMode({
          registrationStatus: status,
          meId: "sup",
          history: submitted,
          canApprove: true,
        })
      ).toBe("none")
    }
  })
})

describe("history helpers", () => {
  it("finds the maker and the latest return's remarks", () => {
    const h = [
      entry("officer", "SUBMIT"),
      entry("sup", "RETURN", "First"),
      entry("officer", "SUBMIT"),
      entry("sup", "RETURN", "Second"),
    ]
    expect(registrationMaker(h)).toBe("officer")
    expect(latestReturnRemarks(h)).toBe("Second")
    expect(latestReturnRemarks(submitted)).toBeNull()
  })
})

describe("registration action refusals (TASK-F807)", () => {
  it("hides the bar for a supervisor of another office", () => {
    expect(
      registrationActionError(
        apiError({ code: "WORKFLOW_PERMISSION_REQUIRED" }),
        "finalize"
      )
    ).toEqual({
      message: "You can't approve registrations for this office.",
      hideBar: true,
    })
  })

  it("tells someone other than the maker that only the maker can resubmit", () => {
    expect(
      registrationActionError(
        apiError({ code: "WORKFLOW_NOT_THE_MAKER" }),
        "submit"
      ).message
    ).toBe("Only the officer who captured this registration can do this.")
  })

  it("says a registration was already decided", () => {
    expect(
      registrationActionError(
        apiError({ status: 409, messageKey: "taxpayer.registration.not-open" }),
        "return"
      )
    ).toEqual({
      message: "This registration was already decided.",
      hideBar: false,
    })
  })

  it("explains a duplicate approved first, only on Approve", () => {
    const err = apiError({ status: 409, messageKey: "error.data.duplicate" })
    expect(registrationActionError(err, "finalize").message).toBe(
      "Another registration with the same details was approved first."
    )
    expect(registrationActionError(err, "submit").message).toBe("server words")
  })

  it("shows the server's message for segregation of duties", () => {
    expect(
      registrationActionError(
        apiError({
          code: "WORKFLOW_SEGREGATION_OF_DUTIES",
          message: "You captured this; someone else must approve it",
        }),
        "finalize"
      ).message
    ).toBe("You captured this; someone else must approve it")
  })

  it("names the issued Tax ID after an approval", () => {
    expect(registrationActionSuccess("finalize", "PU-AGY-2026-000002-83")).toBe(
      "Approved. Tax ID PU-AGY-2026-000002-83 issued."
    )
    expect(registrationActionSuccess("return", null)).toBe(
      "Returned to the officer who captured it."
    )
  })

  it("titles the matched field for the accepted matches list", () => {
    expect(duplicateFieldTitle("cacNumber")).toBe("CAC number")
    expect(duplicateFieldTitle("phone")).toBe("Phone")
  })
})
