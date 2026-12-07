import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/features/authentication/actions/session.actions", () => ({
  getAccessToken: vi.fn(),
  refreshAuthCookies: vi.fn(),
  logout: vi.fn(),
  getSession: vi.fn(),
}))

import { breadcrumbsFor } from "@/lib/breadcrumbs"
import {
  ASSESSMENT_STATUS,
  RETURN_STATUS,
  statusLook,
} from "@/features/assessment/lib/status-display"
import { sizeText } from "@/features/assessment/api/files"
import {
  emptyReturn,
  returnSchema,
  returnToForm,
  toReturnRequest,
} from "@/features/returns/schemas"
import type { TaxReturn } from "@/features/returns/types"
import { filingText, returnActions } from "@/features/returns/ui/return.page"
import {
  filingLabel,
  returnListParamsFrom,
} from "@/features/returns/ui/returns.page"
import { inboxHref } from "@/features/workflow/ui/approvals.page"

const money = (amount: string) => ({ amount, currency: "NGN" as const })

/** The A.2 return, filed late, as the backend recorded it (guide F1001). */
const late: TaxReturn = {
  id: "d3927e63",
  returnNumber: "RET-2026000017",
  taxpayerId: "3e4a8131",
  taxId: "AP-IND-2026-000032-60",
  taxpayerName: "Bisi Adeyemi",
  taxYear: 2025,
  status: "SUBMITTED",
  channel: "OFFICER",
  particulars: {
    income: [{ label: "Salary", amount: money("8400000.00") }],
    deductions: [
      { type: "PENSION", amount: money("672000") },
      { type: "NHIS", amount: money("50000") },
    ],
    annualRent: money("1500000.00"),
    rentEvidence: true,
    credits: [{ type: "PAYE", amount: money("900000.00") }],
  },
  filedOn: "2026-05-01",
  dueDate: "2026-03-31",
  late: true,
  lateFilingPenalty: money("150000.00"),
  filedBy: "filer",
  finalizedBy: null,
  finalizedAt: null,
  assessmentId: null,
  createdBy: "filer",
  createdAt: "2026-12-07T18:57:47.204525Z",
  updatedAt: "2026-12-07T18:57:47.32247Z",
}

describe("the returns list (F1001)", () => {
  it("reads its filters from the address and ignores ones it doesn't know", () => {
    expect(
      returnListParamsFrom(
        new URLSearchParams("status=SUBMITTED&taxYear=2025&late=true&page=2")
      )
    ).toEqual({
      page: 2,
      size: 20,
      status: "SUBMITTED",
      taxYear: 2025,
      late: true,
      taxpayerId: undefined,
    })
    expect(
      returnListParamsFrom(
        new URLSearchParams("status=LOST&taxYear=abc&page=-1")
      )
    ).toMatchObject({ page: 0, status: undefined, taxYear: undefined })
  })

  it("says how a return was filed only once it has been", () => {
    expect(filingLabel(true)).toBe("Late")
    expect(filingLabel(false)).toBe("On time")
    expect(filingLabel(null)).toBeNull()
  })
})

describe("a return's form (F1002)", () => {
  it("sends the declared figures without separators", () => {
    const form = {
      ...emptyReturn("3e4a8131"),
      taxYear: "2025",
      income: [{ label: "Salary", amount: "8,400,000.00" }],
      annualRent: "1,500,000",
      rentEvidence: true,
      credits: [{ type: "PAYE" as const, amount: "900,000.00" }],
    }
    expect(returnSchema.safeParse(form).success).toBe(true)
    expect(toReturnRequest(form)).toEqual({
      taxpayerId: "3e4a8131",
      taxYear: 2025,
      particulars: {
        income: [{ label: "Salary", amount: "8400000.00" }],
        deductions: undefined,
        annualRent: "1500000",
        rentEvidence: true,
        credits: [{ type: "PAYE", amount: "900000.00" }],
      },
    })
  })

  it("needs the taxpayer", () => {
    expect(returnSchema.safeParse(emptyReturn()).success).toBe(false)
  })

  it("loads a saved return back into the form with readable amounts", () => {
    const form = returnToForm(late)
    expect(form.income).toEqual([{ label: "Salary", amount: "8,400,000.00" }])
    expect(form.annualRent).toBe("1,500,000.00")
    expect(form.deductions[0]).toEqual({
      type: "PENSION",
      amount: "672,000.00",
    })
  })
})

describe("filing, accepting and cancelling (F1003)", () => {
  const can = { file: true, accept: true }

  it("lets the filer change and file a draft, never accept their own", () => {
    const draft = { ...late, status: "DRAFT" as const, filedBy: null }
    expect(returnActions(draft, "filer", can)).toMatchObject({
      edit: true,
      file: true,
      cancel: true,
      accept: false,
    })
    expect(returnActions(late, "filer", can).accept).toBe(false)
    expect(returnActions(late, "other", can)).toMatchObject({
      accept: true,
      edit: false,
    })
  })

  it("lets an accepted return be cancelled only before an assessment adopts it", () => {
    const accepted = { ...late, status: "FINALIZED" as const }
    expect(returnActions(accepted, "other", can).cancel).toBe(true)
    expect(
      returnActions({ ...accepted, assessmentId: "a30b56ac" }, "other", can)
        .cancel
    ).toBe(false)
  })

  it("says what a late filing costs", () => {
    expect(filingText(late)).toBe(
      "Late: the return was due on 31 Mar 2026. The late filing penalty of ₦150,000.00 is carried by an assessment made from this return."
    )
    expect(
      filingText({ ...late, late: false, lateFilingPenalty: money("0.00") })
    ).toBe("Filed on time (due 31 Mar 2026).")
    expect(filingText({ ...late, late: null, dueDate: null })).toBeNull()
  })
})

describe("shared pieces (F1000)", () => {
  it("names every status, and still shows one it doesn't know", () => {
    expect(statusLook(RETURN_STATUS, "SUBMITTED").label).toBe(
      "Waiting to be accepted"
    )
    expect(statusLook(ASSESSMENT_STATUS, "APPROVED_L1").label).toBe("Reviewed")
    expect(statusLook(ASSESSMENT_STATUS, "SOMETHING_NEW")).toEqual({
      label: "SOMETHING_NEW",
      variant: "outline",
    })
  })

  it("opens assessments and objections from Approvals", () => {
    const item = (entityType: string) =>
      ({
        entityType,
        entityId: "8769ef83",
        entityReference: "x",
      }) as Parameters<typeof inboxHref>[0]
    expect(inboxHref(item("ASSESSMENT"))).toBe(
      "/assessment/assessments/8769ef83"
    )
    expect(inboxHref(item("OBJECTION"))).toBe("/assessment/objections/8769ef83")
  })

  it("hides the Assessment group in the breadcrumb", () => {
    expect(breadcrumbsFor("/assessment/returns/new")).toEqual([
      { href: "/assessment/returns", label: "Returns" },
      { href: "/assessment/returns/new", label: "New" },
    ])
  })

  it("writes file sizes for people", () => {
    expect(sizeText(512)).toBe("512 B")
    expect(sizeText(412 * 1024)).toBe("412 KB")
    expect(sizeText(1.2 * 1024 * 1024)).toBe("1.2 MB")
  })
})
