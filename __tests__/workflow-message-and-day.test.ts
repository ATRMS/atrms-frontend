import { describe, expect, it } from "vitest"

import {
  proposalSavedMessage,
  workflowActionMessage,
} from "@/features/workflow/lib/action-message"
import { formatDay } from "@/lib/format-day"

describe("workflowActionMessage", () => {
  it("says what happened for each approval step", () => {
    expect(workflowActionMessage("finalize")).toMatch(/^Approved/)
    expect(workflowActionMessage("return")).toMatch(/^Returned/)
    expect(workflowActionMessage("reject")).toBe("Rejected.")
    expect(workflowActionMessage("submit")).toMatch(/^Submitted/)
  })
})

describe("proposalSavedMessage", () => {
  it("says a new proposal is submitted, and an edited returned one only saved", () => {
    expect(proposalSavedMessage("Rate", false)).toBe("Rate proposal submitted.")
    expect(proposalSavedMessage("Rate", true)).toMatch(/Press Submit again/)
  })
})

describe("formatDay", () => {
  it("shows a calendar date as 25 Nov 2026", () => {
    expect(formatDay("2026-11-25")).toBe("25 Nov 2026")
  })

  it("keeps an unreadable value and shows a dash for none", () => {
    expect(formatDay("soon")).toBe("soon")
    expect(formatDay(null)).toBe("—")
  })
})

describe("formatPermissionModuleLabel", () => {
  it("writes module names in sentence case, keeping abbreviations", async () => {
    const { formatPermissionModuleLabel } =
      await import("@/features/roles/lib/group-permissions-by-module")
    expect(formatPermissionModuleLabel("MASTER_DATA")).toBe("Master data")
    expect(formatPermissionModuleLabel("USER")).toBe("User")
    expect(formatPermissionModuleLabel("ETDS")).toBe("ETDS")
  })
})
