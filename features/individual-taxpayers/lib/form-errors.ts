import type { UseFormSetError } from "react-hook-form"

import type { IndividualFormInput } from "@/features/individual-taxpayers/schemas"
import {
  describeDuplicates,
  describeVerification,
  duplicateMatches,
  verificationRefusal,
} from "@/features/taxpayers/lib/taxpayer-errors"
import { applyApiFieldErrors } from "@/lib/form-errors"
import type { ApiError } from "@/types/api"

/** Refusals that belong under one field of the individual form. */
export const INDIVIDUAL_ERROR_FIELDS = {
  "taxpayer.lga.inactive": "lgaId",
  "taxpayer.tax-office.inactive": "taxOfficeId",
  "taxpayer.language.unsupported": "language",
  "taxpayer.employer.invalid": "employerTaxId",
} as const

/**
 * Puts a refused save's error where it belongs; returns the message to show at the top of the
 * form, or null when every part of it went under a field.
 */
export function applyIndividualFormError(
  err: ApiError,
  setError: UseFormSetError<IndividualFormInput>
): string | null {
  const matches = duplicateMatches(err)
  if (matches) return describeDuplicates(matches)
  const check = verificationRefusal(err)
  if (check) {
    setError("nin", { type: "server", message: describeVerification(check) })
    return null
  }
  return applyApiFieldErrors(err, setError, INDIVIDUAL_ERROR_FIELDS)
    ? null
    : err.message
}
