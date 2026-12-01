import type { UseFormSetError } from "react-hook-form"

import type { StateAgencyFormInput } from "@/features/state-agency-taxpayers/schemas"
import { applyApiFieldErrors } from "@/lib/form-errors"
import type { ApiError } from "@/types/api"

export const STATE_AGENCY_ERROR_FIELDS = {
  "taxpayer.state-agency.inactive": "stateAgencyId",
  "taxpayer.state-agency.registered": "stateAgencyId",
  "taxpayer.state-agency.not-found": "stateAgencyId",
  "taxpayer.lga.inactive": "lgaId",
  "taxpayer.tax-office.inactive": "taxOfficeId",
  "taxpayer.language.unsupported": "language",
} as const

/** The guide's wording for the two refusals about the agency itself (TASK-F806). */
const AGENCY_MESSAGES: Record<string, string> = {
  "taxpayer.state-agency.inactive": "This agency is inactive in the directory.",
  "taxpayer.state-agency.registered":
    "This agency is already registered as a taxpayer.",
}

/** Puts a refused save's error under its field; returns what to show at the top of the form, if anything. */
export function applyStateAgencyFormError(
  err: ApiError,
  setError: UseFormSetError<StateAgencyFormInput>
): string | null {
  const known = err.messageKey ? AGENCY_MESSAGES[err.messageKey] : undefined
  const shown = known ? { ...err, message: known } : err
  return applyApiFieldErrors(shown, setError, STATE_AGENCY_ERROR_FIELDS)
    ? null
    : err.message
}
