import type { FieldPath, UseFormSetError } from "react-hook-form"

import type { CorporateFormInput } from "@/features/corporate-taxpayers/schemas"
import {
  describeDuplicates,
  describeVerification,
  duplicateMatches,
  verificationRefusal,
} from "@/features/taxpayers/lib/taxpayer-errors"
import { applyApiFieldErrors } from "@/lib/form-errors"
import type { ApiError } from "@/types/api"

export const CORPORATE_ERROR_FIELDS = {
  "taxpayer.lga.inactive": "lgaId",
  "taxpayer.tax-office.inactive": "taxOfficeId",
  "taxpayer.business-line.inactive": "businessLineId",
  "taxpayer.language.unsupported": "language",
} as const

/** The server names a director's field `directors[0].position`; the form calls it `directors.0.position`. */
function withFormPaths(err: ApiError): ApiError {
  return {
    ...err,
    fieldErrors: (err.fieldErrors ?? []).map((f) => ({
      ...f,
      field: f.field.replace(/\[(\d+)\]/g, ".$1"),
    })),
  }
}

/** Puts a refused save's error under its field; returns what to show at the top of the form, if anything. */
export function applyCorporateFormError(
  err: ApiError,
  setError: UseFormSetError<CorporateFormInput>
): string | null {
  const matches = duplicateMatches(err)
  if (matches) return describeDuplicates(matches)
  const check = verificationRefusal(err)
  if (check) {
    setError("cacNumber" as FieldPath<CorporateFormInput>, {
      type: "server",
      message: describeVerification(check),
    })
    return null
  }
  return applyApiFieldErrors(
    withFormPaths(err),
    setError,
    CORPORATE_ERROR_FIELDS
  )
    ? null
    : err.message
}
