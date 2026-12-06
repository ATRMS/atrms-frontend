import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import {
  openingBalanceActions,
  openingBalanceTitle,
} from "@/features/tax-accounts/lib/opening-balance-display"
import {
  openingBalanceDefaults,
  openingBalanceSchema,
  toOpeningBalanceRequest,
} from "@/features/tax-accounts/schemas"
import type { OpeningBalance } from "@/features/tax-accounts/types"

/** The one recorded from the backend tests (guide F910). */
const submitted: OpeningBalance = {
  id: "a8f352a7",
  taxAccountId: "e7215b92",
  taxTypeId: "cc99ca96",
  taxTypeCode: "PIT",
  taxYear: 2023,
  amount: { amount: "250000.00", currency: "NGN" },
  effectiveDate: "2025-03-31",
  legacyReference: "LEG/2023",
  evidenceAttachmentId: "7de330fa",
  status: "SUBMITTED",
  instanceId: "7146ace6",
  ledgerEntryId: null,
  createdBy: "maker",
  createdAt: "2026-12-05T23:24:35.003053Z",
  updatedAt: "2026-12-05T23:24:35.105633Z",
}
const both = { enter: true, approve: true }

describe("who may do what with an opening balance", () => {
  it("lets another officer with tax-account:approve decide a submitted one, never its maker", () => {
    expect(openingBalanceActions(submitted, "approver", both).decide).toBe(true)
    expect(openingBalanceActions(submitted, "maker", both).decide).toBe(false)
    expect(
      openingBalanceActions(submitted, "approver", {
        enter: true,
        approve: false,
      }).decide
    ).toBe(false)
  })
  it("lets only the maker change, submit or cancel a draft or a returned one", () => {
    for (const status of ["DRAFT", "RETURNED"] as const) {
      expect(
        openingBalanceActions({ ...submitted, status }, "maker", both)
      ).toMatchObject({
        isMaker: true,
        edit: true,
        submit: true,
        cancel: true,
      })
      expect(
        openingBalanceActions({ ...submitted, status }, "someone else", both)
          .edit
      ).toBe(false)
    }
    expect(
      openingBalanceActions({ ...submitted, status: "APPROVED" }, "maker", both)
        .edit
    ).toBe(false)
  })
  it("names it as the Approvals inbox does", () => {
    expect(openingBalanceTitle(submitted)).toBe(
      "Opening balance PIT 2023 LEG/2023"
    )
  })
})

describe("the opening balance form", () => {
  const valid = {
    taxTypeId: "cc99ca96",
    taxYear: "2023",
    amount: "250,000.00",
    effectiveDate: "2025-03-31",
    legacyReference: "LEG/2023",
    evidenceAttachmentId: "",
  }
  it("accepts a draft without evidence and sends the amount without commas", () => {
    expect(openingBalanceSchema.safeParse(valid).success).toBe(true)
    expect(toOpeningBalanceRequest(valid)).toEqual({
      taxTypeId: "cc99ca96",
      taxYear: 2023,
      amount: "250000.00",
      effectiveDate: "2025-03-31",
      legacyReference: "LEG/2023",
      evidenceAttachmentId: undefined,
    })
  })
  it("refuses a zero amount, a year out of range and a long reference", () => {
    const issue = (over: Partial<typeof valid>) =>
      openingBalanceSchema.safeParse({ ...valid, ...over }).error?.issues[0]
    expect(issue({ amount: "0.00" })?.message).toBe("Enter at least 0.01")
    expect(issue({ taxYear: "1899" })?.message).toBe("From 1900 to 2200")
    expect(issue({ legacyReference: "x".repeat(41) })?.message).toBe(
      "At most 40 characters"
    )
    expect(issue({ taxTypeId: "" })?.path).toEqual(["taxTypeId"])
  })
  it("starts from the record when changing one", () => {
    expect(
      openingBalanceDefaults({ ...submitted, status: "RETURNED" })
    ).toEqual({
      taxTypeId: "cc99ca96",
      taxYear: "2023",
      amount: "250000.00",
      effectiveDate: "2025-03-31",
      legacyReference: "LEG/2023",
      evidenceAttachmentId: "7de330fa",
    })
  })
})

describe("Approvals and the evidence", () => {
  it("opens an opening balance from the inbox by its own id", async () => {
    vi.mock("@/features/authentication/actions/session.actions", () => ({
      getAccessToken: vi.fn(),
      refreshAuthCookies: vi.fn(),
      logout: vi.fn(),
      getSession: vi.fn(),
    }))
    const { inboxHref } = await import("@/features/workflow/ui/approvals.page")
    expect(
      inboxHref({
        entityType: "OPENING_BALANCE",
        entityId: "a8f352a7",
        entityReference: "Opening balance PIT 2023 LEG/2023",
      } as Parameters<typeof inboxHref>[0])
    ).toBe("/tax/opening-balances/a8f352a7")
  })
  it("says the file is still being checked while the scan runs", async () => {
    const { evidenceErrorText } =
      await import("@/features/tax-accounts/ui/opening-balance-review.page")
    const pending = {
      status: 409,
      error: "Conflict",
      message: "The file is still being scanned",
      timestamp: "",
      path: "",
      traceId: "",
      code: "ATTACHMENT_SCAN_PENDING",
      messageKey: "attachment.scan.pending",
      fieldErrors: [],
    }
    expect(evidenceErrorText(pending)).toBe(
      "The file is still being checked; try again in a minute."
    )
  })
})
