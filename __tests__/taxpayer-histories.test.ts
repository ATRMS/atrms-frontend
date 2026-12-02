import { describe, expect, it } from "vitest"

import {
  changeInfoProblems,
  changeInfoServerError,
  editRefusal,
  emptyChangeInfo,
  toChangeInfoPayload,
} from "@/features/taxpayers/lib/change-info"
import {
  changedFieldsText,
  directorText,
  particularFields,
  particularText,
  versionSourceLabel,
} from "@/features/taxpayers/lib/particulars"
import {
  statusActionError,
  statusActionsFor,
} from "@/features/taxpayers/lib/status-actions"
import type { ApiError } from "@/types/api"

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

const TODAY = "2026-12-01"

describe("status actions and status history (TASK-F810)", () => {
  it("offers only the actions the status allows", () => {
    const labels = (s: Parameters<typeof statusActionsFor>[0]) =>
      statusActionsFor(s).map((a) => a.label)
    expect(labels("ACTIVE")).toEqual(["Mark dormant", "Deregister"])
    expect(labels("DORMANT")).toEqual(["Reactivate", "Deregister"])
    expect(labels("DEREGISTERED")).toEqual(["Reactivate"])
    expect(labels(null)).toEqual([])
  })

  it("puts each refusal where the guide says", () => {
    expect(
      statusActionError(
        apiError({
          status: 409,
          messageKey: "taxpayer.status.transition-invalid",
        })
      )
    ).toEqual({
      at: "stale",
      message: "Someone else changed the status. Reloading.",
    })
    expect(
      statusActionError(
        apiError({ messageKey: "taxpayer.status.effective-date-future" })
      ).at
    ).toBe("effectiveDate")
    expect(
      statusActionError(
        apiError({
          fieldErrors: [
            { field: "reason", messageKey: "x", message: "Too long" },
          ],
        })
      )
    ).toEqual({ at: "reason", message: "Too long" })
    expect(
      statusActionError(
        apiError({
          status: 409,
          messageKey: "taxpayer.registration.not-approved",
          message: "Not approved yet",
        })
      )
    ).toEqual({ at: "dialog", message: "Not approved yet" })
  })
})

describe("About this change (TASK-F811)", () => {
  it("starts today, by an officer, and sends only what is filled in", () => {
    const info = emptyChangeInfo(TODAY)
    expect(changeInfoProblems(info, TODAY)).toEqual({})
    expect(toChangeInfoPayload(info)).toEqual({
      source: "OFFICER",
      effectiveFrom: TODAY,
    })
  })

  it("needs the report date of an employer notice, on or after the change, not in the future", () => {
    const notice = {
      ...emptyChangeInfo(TODAY),
      source: "EMPLOYER_NOTICE" as const,
      effectiveFrom: "2026-11-19",
    }
    expect(changeInfoProblems(notice, TODAY).reportedOn).toBe(
      "Give the date the employer reported it."
    )
    expect(
      changeInfoProblems({ ...notice, reportedOn: "2026-11-18" }, TODAY)
        .reportedOn
    ).toBe("It can't be reported before it took effect.")
    expect(
      changeInfoProblems({ ...notice, reportedOn: "2026-12-02" }, TODAY)
        .reportedOn
    ).toBe("The report date can't be in the future.")
    expect(
      toChangeInfoPayload({
        ...notice,
        reportedOn: "2026-12-01",
        remarks: "  From the HR letter ",
      })
    ).toEqual({
      source: "EMPLOYER_NOTICE",
      effectiveFrom: "2026-11-19",
      reportedOn: "2026-12-01",
      remarks: "From the HR letter",
    })
  })

  it("refuses a change that takes effect in the future", () => {
    expect(
      changeInfoProblems(
        { ...emptyChangeInfo(TODAY), effectiveFrom: "2026-12-05" },
        TODAY
      ).effectiveFrom
    ).toBe("The change can't take effect in the future.")
  })

  it("puts the server's refusals under the change's fields or at the top", () => {
    expect(
      changeInfoServerError(
        apiError({
          messageKey: "taxpayer.version.reported-on-invalid",
          message: "Reported before it took effect",
        })
      )
    ).toEqual({ reportedOn: "Reported before it took effect" })
    expect(
      changeInfoServerError(apiError({ messageKey: "taxpayer.lga.inactive" }))
    ).toBeNull()
    expect(
      editRefusal(apiError({ messageKey: "taxpayer.update.no-change" }))
    ).toBe("Nothing changed.")
    expect(
      editRefusal(
        apiError({
          status: 403,
          messageKey: "taxpayer.update.identity-permission",
          message: "Needs taxpayer:change-identity",
        })
      )
    ).toBe("Needs taxpayer:change-identity")
  })
})

describe("Particulars history (TASK-F811)", () => {
  it("names what changed with the form's labels, and version 1 Registered", () => {
    expect(changedFieldsText(1, [])).toBe("Registered")
    expect(changedFieldsText(2, ["address", "email"])).toBe("Address, Email")
    expect(changedFieldsText(3, ["employerTaxId"])).toBe("Employer")
    expect(versionSourceLabel("EMPLOYER_NOTICE")).toBe("Employer notice")
  })

  it("shows reference IDs by name and empty values as a dash", () => {
    const lookups = {
      lgas: [{ id: "l1", code: "ILW", name: "Ilorin West", parentId: null }],
    }
    expect(particularText("lgaId", "l1", lookups)).toBe("Ilorin West")
    expect(particularText("lgaId", "gone", lookups)).toBe("gone")
    expect(particularText("middleName", null)).toBe("—")
    expect(particularText("employeeCount", 12)).toBe("12")
  })

  it("lists the particulars in the form's order", () => {
    expect(
      particularFields({ phone: "1", firstName: "Ada", extra: "x" })
    ).toEqual(["firstName", "phone", "extra"])
    expect(
      directorText({ fullName: "Ada Obi", position: "Director", nin: "1" })
    ).toBe("Ada Obi, Director (NIN 1)")
  })
})
