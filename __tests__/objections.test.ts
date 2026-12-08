import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/features/authentication/actions/session.actions", () => ({
  getAccessToken: vi.fn(),
  refreshAuthCookies: vi.fn(),
  logout: vi.fn(),
  getSession: vi.fn(),
}))

import {
  decisionEffect,
  objectionActions,
} from "@/features/objections/lib/objection-actions"
import { missingForIntake } from "@/features/objections/ui/objection-intake-dialog"
import { objectionListParamsFrom } from "@/features/objections/ui/objections.page"

const all = { create: true, review: true, decide: true }
const received = {
  status: "RECEIVED" as const,
  intakeBy: "intake",
  reviewOfficerId: null,
}

describe("taking an objection in (F1009)", () => {
  it("says what it still needs", () => {
    const ready = {
      grounds: "My income for 2025 was ₦4,200,000",
      submittedOn: "2026-12-07",
      files: 1,
      uploading: false,
    }
    expect(missingForIntake(ready)).toBeNull()
    expect(missingForIntake({ ...ready, grounds: "Too short" })).toBe(
      "State the grounds in at least 20 characters."
    )
    expect(missingForIntake({ ...ready, files: 0 })).toBe(
      "Attach the letter and its evidence."
    )
    expect(missingForIntake({ ...ready, uploading: true })).toBe(
      "Wait for the upload to finish."
    )
  })
})

describe("the objections list (F1010)", () => {
  it("reads its status filter and ignores one it doesn't know", () => {
    expect(
      objectionListParamsFrom(new URLSearchParams("status=UNDER_REVIEW"))
    ).toMatchObject({
      status: "UNDER_REVIEW",
      page: 0,
    })
    expect(
      objectionListParamsFrom(new URLSearchParams("status=LOST")).status
    ).toBeUndefined()
  })
})

describe("who may act on an objection (F1010 to F1012)", () => {
  it("never lets the intake officer review it, but lets them withdraw or resubmit it", () => {
    expect(objectionActions(received, "intake", all)).toMatchObject({
      recommend: false,
      pickUp: false,
      withdraw: true,
      resubmit: false,
    })
    expect(
      objectionActions({ ...received, status: "RETURNED" }, "intake", all)
    ).toMatchObject({ resubmit: true, attach: true, withdraw: true })
  })

  it("lets one Review Officer pick it up, and keeps the others off it", () => {
    expect(objectionActions(received, "reviewer", all)).toMatchObject({
      pickUp: true,
      recommend: true,
    })
    const taken = {
      ...received,
      status: "UNDER_REVIEW" as const,
      reviewOfficerId: "reviewer",
    }
    expect(objectionActions(taken, "reviewer", all)).toMatchObject({
      pickUp: false,
      recommend: true,
    })
    expect(objectionActions(taken, "other", all)).toMatchObject({
      takenByOther: true,
      recommend: false,
    })
    expect(objectionActions(taken, "intake", all).withdraw).toBe(false)
  })

  it("lets an Approving Officer decide once it is recommended", () => {
    const recommended = {
      ...received,
      status: "RECOMMENDED" as const,
      reviewOfficerId: "reviewer",
    }
    expect(objectionActions(recommended, "approver", all).decide).toBe(true)
    expect(
      objectionActions(recommended, "approver", { ...all, decide: false })
        .decide
    ).toBe(false)
    expect(objectionActions(received, "approver", all).decide).toBe(false)
  })

  it("says what each decision will do", () => {
    const a = {
      number: "01-2026000014",
      amount: "₦350,040.00",
      dueDate: "6 Jan 2027",
    }
    expect(decisionEffect("UPHOLD", a)).toBe(
      "Deciding withdraws assessment 01-2026000014 and reverses its ₦350,040.00 charge. The taxpayer gets the decision letter."
    )
    expect(decisionEffect("DISMISS", a)).toContain("stays due by 6 Jan 2027")
    expect(decisionEffect("REVISE", a)).toContain(
      "drafts a revised assessment for the office's queue"
    )
  })
})
