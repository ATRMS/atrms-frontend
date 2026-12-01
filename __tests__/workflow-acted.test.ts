import { describe, expect, it } from "vitest"

import { hasActedOn } from "@/features/workflow/lib/acted"
import type { WorkflowHistoryItem } from "@/features/workflow/types"

const h = (actorId: string, action: string): WorkflowHistoryItem => ({
  actorId,
  actorName: actorId,
  action,
  fromState: "",
  toState: "",
  level: 1,
  remarks: null,
  actedAt: "2026-12-01T09:00:00Z",
})

describe("hasActedOn", () => {
  it("counts an approval but not a return", () => {
    expect(hasActedOn([h("a", "SUBMIT"), h("b", "APPROVE")], "b")).toBe(true)
    expect(
      hasActedOn([h("a", "SUBMIT"), h("b", "RETURN"), h("a", "SUBMIT")], "b")
    ).toBe(false)
  })

  it("is false without a user", () => {
    expect(hasActedOn([h("b", "APPROVE")], null)).toBe(false)
  })
})
