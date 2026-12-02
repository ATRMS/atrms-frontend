import { describe, expect, it } from "vitest"

import { applyStateAgencyFormError } from "@/features/state-agency-taxpayers/lib/form-errors"
import {
  agencyLabel,
  buildStateAgencyUpdatePayload,
  stateAgencyToFormValues,
  toRegisterStateAgencyPayload,
} from "@/features/state-agency-taxpayers/lib/payload"
import {
  emptyStateAgencyForm,
  stateAgencyFormSchema,
} from "@/features/state-agency-taxpayers/schemas"
import type { StateAgencyTaxpayer } from "@/features/state-agency-taxpayers/types"
import { taxpayerHref } from "@/features/taxpayers/lib/taxpayer-display"
import type { ApiError } from "@/types/api"

const AGENCY = "1a606980-5555-4555-8555-555555555555"
const OFFICE = "46c38135-1111-4111-8111-111111111111"
const OTHER_OFFICE = "46c38135-9999-4999-8999-999999999999"
const LGA = "670fca77-2222-4222-8222-222222222222"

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

/** The record from the 08H guide's register example (TASK-F806). */
const ministry: StateAgencyTaxpayer = {
  id: "3cfb8485-0000-4000-8000-000000000000",
  taxId: null,
  category: "STATE_AGENCY",
  taxOfficeId: OFFICE,
  lgaId: LGA,
  language: "en",
  status: null,
  registeredAt: null,
  registrationStatus: "PENDING",
  instanceId: "56f97bad-0000-4000-8000-000000000000",
  stateAgencyId: AGENCY,
  agencyCode: "IT-TP-MDA2",
  agencyName: "Approved Ministry",
  accountingOfficer: null,
  agencyAddress: null,
}

describe("State Agency registration form", () => {
  it("needs the agency, the LGA and the tax office", () => {
    const result = stateAgencyFormSchema.safeParse(emptyStateAgencyForm)
    expect(result.success).toBe(false)
    const fields = result.error?.issues.map((i) => i.path[0])
    expect(fields).toEqual(
      expect.arrayContaining(["stateAgencyId", "lgaId", "taxOfficeId"])
    )
    expect(fields).not.toContain("language")
  })

  it("sends the guide's request, leaving the language out for the state's default", () => {
    const values = stateAgencyFormSchema.parse({
      stateAgencyId: AGENCY,
      taxOfficeId: OFFICE,
      lgaId: LGA,
      language: "",
    })
    expect(toRegisterStateAgencyPayload(values)).toEqual({
      stateAgencyId: AGENCY,
      lgaId: LGA,
      taxOfficeId: OFFICE,
    })
    expect(
      toRegisterStateAgencyPayload({ ...values, language: "yo" }).language
    ).toBe("yo")
  })
})

describe("State Agency edit", () => {
  it("sends only the field that changed, never the agency", () => {
    const values = {
      ...stateAgencyToFormValues(ministry),
      stateAgencyId: "something-else",
      taxOfficeId: OTHER_OFFICE,
    }
    expect(buildStateAgencyUpdatePayload(ministry, values)).toEqual({
      taxOfficeId: OTHER_OFFICE,
    })
  })

  it("sends nothing when nothing changed", () => {
    expect(
      buildStateAgencyUpdatePayload(ministry, stateAgencyToFormValues(ministry))
    ).toEqual({})
  })
})

describe("State Agency refusals", () => {
  it("shows an already registered agency under State Agency, in the guide's words", () => {
    const set: Array<[string, string | undefined]> = []
    const top = applyStateAgencyFormError(
      apiError({
        status: 409,
        messageKey: "taxpayer.state-agency.registered",
        message: "State agency already registered",
      }),
      (field, e) => set.push([field, e.message])
    )
    expect(top).toBeNull()
    expect(set).toEqual([
      ["stateAgencyId", "This agency is already registered as a taxpayer."],
    ])
  })

  it("shows an inactive agency under State Agency", () => {
    const set: Array<[string, string | undefined]> = []
    applyStateAgencyFormError(
      apiError({ messageKey: "taxpayer.state-agency.inactive" }),
      (field, e) => set.push([field, e.message])
    )
    expect(set).toEqual([
      ["stateAgencyId", "This agency is inactive in the directory."],
    ])
  })

  it("shows an inactive tax office under Tax office, with the server's words", () => {
    const set: Array<[string, string | undefined]> = []
    applyStateAgencyFormError(
      apiError({
        messageKey: "taxpayer.tax-office.inactive",
        message: "Tax office is inactive",
      }),
      (field, e) => set.push([field, e.message])
    )
    expect(set).toEqual([["taxOfficeId", "Tax office is inactive"]])
  })

  it("shows anything else at the top of the form", () => {
    expect(
      applyStateAgencyFormError(apiError({ message: "Server down" }), () => {})
    ).toBe("Server down")
  })
})

describe("State Agency display", () => {
  it("labels the agency by code and name, and opens its own detail page", () => {
    expect(agencyLabel(ministry)).toBe("IT-TP-MDA2 — Approved Ministry")
    expect(taxpayerHref(ministry)).toBe(
      `/admin/taxpayers/state-agencies/${ministry.id}`
    )
  })
})
