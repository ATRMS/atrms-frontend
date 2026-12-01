import type { ChangeInfoPayload } from "@/features/taxpayers/types"
import type { ApiError } from "@/types/api"

/**
 * "About this change": how an edit of an approved taxpayer is versioned (TASK-F811). Dates are
 * `yyyy-MM-dd`; an empty effective date means today, on the server.
 */
export interface ChangeInfo {
  effectiveFrom: string
  source: "OFFICER" | "EMPLOYER_NOTICE"
  reportedOn: string
  remarks: string
}

export type ChangeInfoField = keyof ChangeInfo
export type ChangeInfoErrors = Partial<Record<ChangeInfoField, string>>

export const CHANGE_REMARKS_MAX = 1000

export function emptyChangeInfo(today: string): ChangeInfo {
  return {
    effectiveFrom: today,
    source: "OFFICER",
    reportedOn: "",
    remarks: "",
  }
}

/** What the form refuses before sending; the dates compare as `yyyy-MM-dd` strings. */
export function changeInfoProblems(
  info: ChangeInfo,
  today: string
): ChangeInfoErrors {
  const errors: ChangeInfoErrors = {}
  if (info.effectiveFrom && info.effectiveFrom > today) {
    errors.effectiveFrom = "The change can't take effect in the future."
  }
  if (info.source === "EMPLOYER_NOTICE") {
    if (!info.reportedOn) {
      errors.reportedOn = "Give the date the employer reported it."
    } else if (info.reportedOn > today) {
      errors.reportedOn = "The report date can't be in the future."
    } else if (info.effectiveFrom && info.reportedOn < info.effectiveFrom) {
      errors.reportedOn = "It can't be reported before it took effect."
    }
  }
  if (info.remarks.length > CHANGE_REMARKS_MAX) {
    errors.remarks = `At most ${CHANGE_REMARKS_MAX} characters.`
  }
  return errors
}

/** The fields sent with the edit; empty ones are left out. */
export function toChangeInfoPayload(info: ChangeInfo): ChangeInfoPayload {
  const out: ChangeInfoPayload = { source: info.source }
  if (info.effectiveFrom) out.effectiveFrom = info.effectiveFrom
  if (info.source === "EMPLOYER_NOTICE" && info.reportedOn) {
    out.reportedOn = info.reportedOn
  }
  if (info.remarks.trim()) out.remarks = info.remarks.trim()
  return out
}

const CHANGE_INFO_KEYS: Record<string, ChangeInfoField> = {
  "taxpayer.version.effective-future": "effectiveFrom",
  "taxpayer.version.reported-on-required": "reportedOn",
  "taxpayer.version.reported-on-invalid": "reportedOn",
  "taxpayer.version.source-unknown": "source",
}

/** A refused edit's error that belongs under one of the change's fields; else null. */
export function changeInfoServerError(err: ApiError): ChangeInfoErrors | null {
  const key = err.messageKey ?? ""
  const field = CHANGE_INFO_KEYS[key]
  if (field) return { [field]: err.message }
  if (key === "taxpayer.field.invalid-date") {
    const named = err.fieldErrors?.[0]?.field
    if (named === "effectiveFrom" || named === "reportedOn") {
      return { [named]: err.message }
    }
  }
  const fromFields: ChangeInfoErrors = {}
  for (const f of err.fieldErrors ?? []) {
    if (f.field in emptyChangeInfo("")) {
      fromFields[f.field as ChangeInfoField] = f.message
    }
  }
  return Object.keys(fromFields).length > 0 ? fromFields : null
}

/** Refusals of an edit that go at the top of the form; null for any other. */
export function editRefusal(err: ApiError): string | null {
  if (err.messageKey === "taxpayer.update.no-change") return "Nothing changed."
  if (err.messageKey === "taxpayer.update.identity-permission") {
    return err.message
  }
  return null
}

/** Name, NIN and CAC number: changing them on an approved taxpayer needs taxpayer:change-identity. */
export const IDENTITY_FIELDS = [
  "firstName",
  "middleName",
  "lastName",
  "nin",
  "companyName",
  "cacNumber",
] as const
