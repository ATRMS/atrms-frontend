import { describe, expect, it } from "vitest"

import {
  latestReturnRemarks,
  registrationBarMode,
  registrationMaker,
} from "@/features/taxpayers/lib/registration-bar"
import type { WorkflowHistoryItem } from "@/features/workflow/types"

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
