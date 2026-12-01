import { describe, expect, it } from "vitest"

import { applyCorporateFormError } from "@/features/corporate-taxpayers/lib/form-errors"
import {
  buildCorporateUpdatePayload,
  corporateToFormValues,
  toRegisterCorporatePayload,
} from "@/features/corporate-taxpayers/lib/register-payload"
import {
  corporateFormSchema,
  emptyCorporateForm,
} from "@/features/corporate-taxpayers/schemas"
import type { CorporateTaxpayer } from "@/features/corporate-taxpayers/types"
import { applyIndividualFormError } from "@/features/individual-taxpayers/lib/form-errors"
import {
  buildIndividualUpdatePayload,
  individualToFormValues,
  toRegisterIndividualPayload,
} from "@/features/individual-taxpayers/lib/register-payload"
import {
  emptyIndividualForm,
  individualFormSchema,
} from "@/features/individual-taxpayers/schemas"
import type { IndividualTaxpayer } from "@/features/individual-taxpayers/types"
import { taxpayersListRequestParams } from "@/features/taxpayers/lib/list-params"
import { taxpayerHref } from "@/features/taxpayers/lib/taxpayer-display"
import {
  describeDuplicates,
  duplicateMatches,
} from "@/features/taxpayers/lib/taxpayer-errors"
import { canEditTaxpayer } from "@/features/taxpayers/lib/taxpayer-permissions"
import { statusActionsFor } from "@/features/taxpayers/lib/status-actions"
import type { ApiError } from "@/types/api"

const OFFICE = "46c38135-1111-4111-8111-111111111111"
const LGA = "670fca77-2222-4222-8222-222222222222"
const PROFESSION = "cd4e6af6-3333-4333-8333-333333333333"
const LINE = "ff240fe5-4444-4444-8444-444444444444"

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

/** The record the backend returned in the 08H guide's example, approved. */
const ada: IndividualTaxpayer = {
  id: "4b6a3dd9-0000-4000-8000-000000000000",
  taxId: "AP-IND-2026-000001-56",
  category: "INDIVIDUAL",
  taxOfficeId: OFFICE,
  lgaId: LGA,
  language: "en",
  status: "ACTIVE",
  registeredAt: "2026-12-01T08:57:41Z",
  registrationStatus: "APPROVED",
  instanceId: null,
  firstName: "Ada",
  middleName: null,
  lastName: "Obi",
  dateOfBirth: null,
  gender: null,
  maritalStatus: null,
  nationality: "Nigerian",
  nin: "51196553158",
  bvn: null,
  phone: "+2348005253321",
  email: null,
  address: "4 Audit Road",
  lgaOfOrigin: null,
  stateOfOrigin: null,
  professionId: PROFESSION,
  employer: { taxId: "AU-CRP-2026-000003-73", name: "Employer Ltd" },
  annualIncome: "3600000.00",
}

describe("individual registration", () => {
  it("sends the required fields and only the optional ones filled in, never a Tax ID", () => {
    const values = individualFormSchema.parse({
      ...emptyIndividualForm,
      taxOfficeId: OFFICE,
      lgaId: LGA,
      professionId: PROFESSION,
      firstName: "Reg",
      lastName: "Obi",
      nin: "51196553158",
      phone: "+2348005253321",
      address: "4 Audit Road",
      annualIncome: "3,600,000.00",
    })
    expect(toRegisterIndividualPayload(values)).toEqual({
      taxOfficeId: OFFICE,
      lgaId: LGA,
      professionId: PROFESSION,
      firstName: "Reg",
      lastName: "Obi",
      nin: "51196553158",
      phone: "+2348005253321",
      address: "4 Audit Road",
      nationality: "Nigerian",
      annualIncome: "3600000.00",
    })
  })

  it("requires the LGA and the profession", () => {
    const r = individualFormSchema.safeParse({
      ...emptyIndividualForm,
      firstName: "A",
      lastName: "B",
    })
    const paths = r.success ? [] : r.error.issues.map((i) => i.path.join("."))
    expect(paths).toEqual(
      expect.arrayContaining(["lgaId", "professionId", "nin", "taxOfficeId"])
    )
  })

  it("edits send only what changed, and an empty employer removes it", () => {
    const values = individualFormSchema.parse({
      ...individualToFormValues(ada),
      address: "7 Marina Road",
    })
    expect(buildIndividualUpdatePayload(ada, values)).toEqual({
      address: "7 Marina Road",
    })
    const left = individualFormSchema.parse({
      ...individualToFormValues(ada),
      employerTaxId: "",
    })
    expect(buildIndividualUpdatePayload(ada, left)).toEqual({
      employerTaxId: "",
    })
  })

  it("puts a registry refusal under NIN and a duplicate at the top", () => {
    const errors: Record<string, string> = {}
    const setError = ((field: string, e: { message?: string }) => {
      errors[field] = e.message ?? ""
    }) as never
    expect(
      applyIndividualFormError(
        apiError({
          messageKey: "taxpayer.verification.failed",
          details: {
            kind: "NIN",
            result: "MISMATCH",
            registryName: "Chinedu Okonkwo",
          },
        }),
        setError
      )
    ).toBeNull()
    expect(errors.nin).toBe(
      "The registry has this number under Chinedu Okonkwo."
    )

    const top = applyIndividualFormError(
      apiError({
        status: 409,
        messageKey: "taxpayer.duplicate",
        details: {
          matches: [
            {
              field: "phone",
              taxpayerId: "f4",
              taxId: null,
              name: "Ngozi Eze",
              registrationStatus: "PENDING",
            },
            {
              field: "email",
              taxpayerId: "f4",
              taxId: null,
              name: "Ngozi Eze",
              registrationStatus: "PENDING",
            },
          ],
        },
      }),
      setError
    )
    expect(top).toBe(
      "This registration matches Ngozi Eze, awaiting approval (phone, email)."
    )
    expect(errors.lgaId).toBeUndefined()
  })
})

describe("corporate registration", () => {
  const filled = {
    ...emptyCorporateForm,
    taxOfficeId: OFFICE,
    lgaId: LGA,
    businessLineId: LINE,
    companyName: "Approved Ltd",
    cacNumber: "RC-1",
    registeredAddress: "3 Audit Road",
    contactName: "Chidi Okafor",
    contactPhone: "+2348031234567",
    employeeCount: "12",
    directors: [
      {
        ...emptyCorporateForm.directors[0],
        fullName: "Ada Okeke",
        position: "Director",
      },
    ],
  }

  it("needs a director, and sends the directors without empty extras", () => {
    expect(
      corporateFormSchema.safeParse({ ...filled, directors: [] }).success
    ).toBe(false)
    const payload = toRegisterCorporatePayload(
      corporateFormSchema.parse(filled)
    )
    expect(payload.directors).toEqual([
      { fullName: "Ada Okeke", position: "Director" },
    ])
    expect(payload.employeeCount).toBe(12)
    expect(payload).not.toHaveProperty("companyType")
  })

  it("sends directors on an edit only when they changed", () => {
    const record = {
      id: "f353227a",
      taxId: null,
      category: "CORPORATE",
      taxOfficeId: OFFICE,
      lgaId: LGA,
      language: "en",
      status: null,
      registeredAt: null,
      registrationStatus: "RETURNED",
      instanceId: null,
      companyName: "Approved Ltd",
      cacNumber: "RC-1",
      businessRegistrationNumber: null,
      dateOfIncorporation: null,
      companyType: null,
      businessLineId: LINE,
      sectorId: null,
      phone: null,
      email: null,
      registeredAddress: "3 Audit Road",
      operatingAddress: null,
      contactName: "Chidi Okafor",
      contactPhone: "+2348031234567",
      contactEmail: null,
      annualTurnover: null,
      employeeCount: 12,
      directors: [
        {
          id: "d1",
          fullName: "Ada Okeke",
          position: "Director",
          nin: null,
          phone: null,
          email: null,
          appointedOn: null,
        },
      ],
    } satisfies CorporateTaxpayer
    const phoneOnly = corporateFormSchema.parse({
      ...corporateToFormValues(record),
      phone: "08031112222",
    })
    expect(buildCorporateUpdatePayload(record, phoneOnly)).toEqual({
      phone: "08031112222",
    })
    const newChair = corporateFormSchema.parse({
      ...corporateToFormValues(record),
      directors: [
        {
          ...emptyCorporateForm.directors[0],
          fullName: "Bola Ade",
          position: "Chairman",
        },
      ],
    })
    expect(buildCorporateUpdatePayload(record, newChair)).toEqual({
      directors: [{ fullName: "Bola Ade", position: "Chairman" }],
    })
  })

  it("maps a director's field error onto the form's path", () => {
    const errors: Record<string, string> = {}
    applyCorporateFormError(
      apiError({
        messageKey: "error.request.invalid",
        fieldErrors: [
          {
            field: "directors[0].position",
            messageKey: "validation.NotBlank",
            message: "must not be blank",
          },
        ],
      }),
      ((field: string, e: { message?: string }) => {
        errors[field] = e.message ?? ""
      }) as never
    )
    expect(errors["directors.0.position"]).toBe("must not be blank")
  })
})

describe("shared taxpayer rules", () => {
  it("offers only the status actions the status allows", () => {
    const labels = (s: Parameters<typeof statusActionsFor>[0]) =>
      statusActionsFor(s).map((a) => a.action)
    expect(labels("ACTIVE")).toEqual(["mark-dormant", "deregister"])
    expect(labels("DORMANT")).toEqual(["reactivate", "deregister"])
    expect(labels("DEREGISTERED")).toEqual(["reactivate"])
    expect(labels(null)).toEqual([])
  })

  it("lets an approved taxpayer be edited with update, a returned one with create, nothing else", () => {
    const only = (p: string) => (q: string) => q === p
    expect(canEditTaxpayer("APPROVED", only("taxpayer:update"))).toBe(true)
    expect(canEditTaxpayer("RETURNED", only("taxpayer:create"))).toBe(true)
    expect(canEditTaxpayer("PENDING", () => true)).toBe(false)
    expect(canEditTaxpayer("REJECTED", () => true)).toBe(false)
  })

  it("drops empty and all filters so the backend's defaults apply", () => {
    expect(
      taxpayersListRequestParams({
        page: 0,
        size: 20,
        search: " ",
        status: "__all__",
        category: "CORPORATE",
      })
    ).toEqual({ page: 0, size: 20, category: "CORPORATE" })
  })

  it("opens each category's page", () => {
    expect(taxpayerHref({ id: "x", category: "STATE_AGENCY" })).toBe(
      "/admin/taxpayers/state-agencies/x"
    )
    expect(taxpayerHref({ id: "x", category: "CORPORATE" })).toBe(
      "/admin/taxpayers/corporates/x"
    )
  })

  it("reads duplicate matches only from a duplicate refusal", () => {
    expect(
      duplicateMatches(apiError({ messageKey: "taxpayer.lga.inactive" }))
    ).toBeNull()
    expect(
      describeDuplicates([
        {
          field: "nin",
          taxpayerId: "a",
          taxId: "AU-IND-2026-000010-61",
          name: "Bisi Ade",
          registrationStatus: "APPROVED",
        },
      ])
    ).toBe("This registration matches Bisi Ade, AU-IND-2026-000010-61 (NIN).")
  })
})
