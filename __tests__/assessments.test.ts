import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/features/authentication/actions/session.actions", () => ({
  getAccessToken: vi.fn(),
  refreshAuthCookies: vi.fn(),
  logout: vi.fn(),
  getSession: vi.fn(),
}))

import {
  assessmentActions,
  levelsDone,
  levelsOf,
} from "@/features/assessments/lib/assessment-actions"
import {
  assessmentSchema,
  assessmentToForm,
  toChangesRequest,
} from "@/features/assessments/schemas"
import type { Assessment } from "@/features/assessments/types"
import { assessmentListParamsFrom } from "@/features/assessments/ui/assessments.page"
import { creditSourceText } from "@/features/assessments/ui/assessment-tabs"
import { missingForNew } from "@/features/assessments/ui/new-assessment-dialog"

const money = (amount: string) => ({ amount, currency: "NGN" as const })

/** A PIT return assessment from the A.2 return, as recorded (guide F1005, F1006). */
const fromReturn = {
  id: "a30b56ac",
  assessmentNumber: "01-2026000003",
  paymentReference: "001-000-000-003",
  taxpayerId: "baeb74fd",
  taxId: "AP-IND-2026-000003-58",
  taxpayerName: "Tunde Ade",
  taxAccountId: "274653b4",
  taxTypeId: "e7bd8a2a",
  taxYear: 2025,
  type: "PIT_RETURN",
  originalAssessmentId: null,
  returnId: "bfc01c98",
  objectionId: null,
  objectionNumber: null,
  filingDate: "2026-03-01",
  fileNumber: null,
  remarks: null,
  basis: null,
  inputs: {
    incomes: [{ label: "Salary", amount: money("8400000.00") }],
    deductions: [],
    annualRent: null,
    rentEvidence: false,
    adjustments: [
      {
        label: "Bonus counted twice",
        amount: money("-100000.00"),
        reason: "Payslips",
      },
    ],
    levies: [],
    penalties: [
      { label: "Late filing of the return", amount: money("150000.00") },
    ],
    interest: null,
    arrears: null,
    credits: [
      {
        type: "PAYE",
        amount: money("900000.00"),
        source: "RETURN",
        sourceId: "bfc01c98",
        evidenceAttachmentId: null,
      },
    ],
  },
  computation: {} as Assessment["computation"],
  amountPayable: money("402000.00"),
  status: "DRAFT",
  instanceId: null,
  finalizedAt: null,
  servedOn: null,
  dueDate: null,
  objectionDeadline: null,
  noaDocumentId: null,
  ledgerEntryId: null,
  replacedByAssessmentId: null,
  createdBy: "maker",
  makerId: "maker",
  createdAt: "2026-12-07T18:57:27Z",
  updatedAt: "2026-12-07T18:57:27Z",
} satisfies Assessment

const everyone = {
  create: true,
  review: true,
  approve: true,
  approveSpecial: true,
}

describe("the assessments list (F1004)", () => {
  it("opens the queue tab as unassigned, and ignores filters it doesn't know", () => {
    expect(
      assessmentListParamsFrom(new URLSearchParams("tab=waiting&type=REVISED"))
    ).toMatchObject({ unassigned: true, type: "REVISED", page: 0 })
    expect(
      assessmentListParamsFrom(new URLSearchParams("status=LOST&type=OTHER"))
    ).toMatchObject({
      status: undefined,
      type: undefined,
      unassigned: undefined,
    })
  })
})

describe("a new assessment (F1005)", () => {
  const base = {
    taxpayerId: "baeb74fd",
    taxYear: "2025",
    kind: "FROM_RETURN" as const,
    returnId: "",
    originalId: "",
    basis: "",
  }
  it("says what it still needs for each type", () => {
    expect(missingForNew({ ...base, taxpayerId: "" })).toBe(
      "Choose the taxpayer."
    )
    expect(missingForNew(base)).toBe("Choose the accepted return.")
    expect(missingForNew({ ...base, kind: "ADDITIONAL" })).toBe(
      "Choose the assessment it adds to."
    )
    expect(
      missingForNew({ ...base, kind: "BEST_OF_JUDGEMENT", basis: "Too short" })
    ).toBe("State the basis in at least 20 characters.")
    expect(
      missingForNew({
        ...base,
        kind: "JEOPARDY",
        basis: "The taxpayer is about to leave the state",
      })
    ).toBeNull()
  })
})

describe("the assessment's form (F1006)", () => {
  it("keeps the sign of an adjustment and the source of each credit", () => {
    const form = assessmentToForm(fromReturn)
    expect(form.adjustments[0].amount).toBe("-100,000.00")
    expect(form.penalties[0]).toEqual({
      label: "Late filing of the return",
      amount: "150,000.00",
    })
    expect(assessmentSchema.safeParse(form).success).toBe(true)

    const sent = toChangesRequest(form)
    expect(sent.filingDate).toBe("2026-03-01")
    expect(sent.fileNumber).toBeUndefined()
    expect(sent.inputs.adjustments).toEqual([
      {
        label: "Bonus counted twice",
        amount: "-100000.00",
        reason: "Payslips",
      },
    ])
    expect(sent.inputs.credits).toEqual([
      {
        type: "PAYE",
        amount: "900000.00",
        source: "RETURN",
        sourceId: "bfc01c98",
        evidenceAttachmentId: undefined,
      },
    ])
  })

  it("refuses an adjustment without its reason", () => {
    const form = assessmentToForm(fromReturn)
    form.adjustments[0].reason = ""
    expect(assessmentSchema.safeParse(form).success).toBe(false)
  })

  it("names where each credit came from", () => {
    expect(creditSourceText("RETURN", "RET-2026000031")).toBe(
      "From return RET-2026000031"
    )
    expect(creditSourceText("ASSESSMENT")).toBe(
      "Tax already assessed for the year"
    )
    expect(creditSourceText("MANUAL")).toBe(
      "Entered by hand, with its evidence"
    )
  })
})

describe("who may do what (F1007)", () => {
  it("lets the maker work on a draft and never approve it", () => {
    const mine = assessmentActions(fromReturn, "maker", everyone)
    expect(mine).toMatchObject({
      edit: true,
      submit: true,
      cancel: true,
      checker: null,
    })
    const submitted = { ...fromReturn, status: "SUBMITTED" as const }
    expect(assessmentActions(submitted, "maker", everyone).checker).toBeNull()
    expect(assessmentActions(submitted, "reviewer", everyone).checker).toEqual({
      action: "approve",
      label: "Approve",
    })
  })

  it("finalizes at level 2, or approves it when a third level follows", () => {
    const l1 = { ...fromReturn, status: "APPROVED_L1" as const }
    expect(assessmentActions(l1, "approver", everyone).checker?.action).toBe(
      "finalize"
    )
    const judged = { ...l1, type: "BEST_OF_JUDGEMENT" as const }
    expect(
      assessmentActions(judged, "approver", everyone).checker?.action
    ).toBe("approve")
    const l2 = { ...judged, status: "APPROVED_L2" as const }
    expect(
      assessmentActions(l2, "senior", { ...everyone, approveSpecial: false })
        .checker
    ).toBeNull()
    expect(assessmentActions(l2, "senior", everyone).checker?.action).toBe(
      "finalize"
    )
  })

  it("offers a revised draft in the queue to any officer, without cancel or reject", () => {
    const queued = { ...fromReturn, type: "REVISED" as const, makerId: null }
    expect(assessmentActions(queued, "someone", everyone)).toMatchObject({
      unassigned: true,
      edit: true,
      submit: true,
      cancel: false,
    })
    const submitted = {
      ...queued,
      status: "SUBMITTED" as const,
      makerId: "maker",
    }
    expect(assessmentActions(submitted, "reviewer", everyone)).toMatchObject({
      reject: false,
      returnOrReject: true,
    })
  })

  it("shows two levels, or three for Best of judgement and Jeopardy", () => {
    expect(levelsOf("PIT_RETURN")).toEqual(["Reviewed", "Approve and finalize"])
    expect(levelsOf("JEOPARDY")).toHaveLength(3)
    expect(levelsDone("SUBMITTED")).toBe(0)
    expect(levelsDone("APPROVED_L2")).toBe(2)
  })
})
