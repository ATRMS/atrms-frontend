import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form"

import type { ApiError } from "@/types/api"

/**
 * The field a refusal belongs under when the form doesn't say otherwise: a taken code under
 * Code, a taken email under Email, and so on. Forms add their own with `keyToField`.
 */
export function defaultFieldForKey(
  messageKey: string | null
): string | undefined {
  if (!messageKey) return undefined
  if (
    /\.code-taken$/.test(messageKey) ||
    messageKey === "role.code.taken" ||
    messageKey === "master-data.code.invalid" ||
    messageKey === "master-data.code.immutable"
  )
    return "code"
  if (messageKey === "user.email.taken") return "email"
  if (messageKey === "user.staff-id.taken") return "staffId"
  if (messageKey === "master-data.bank-account.number-taken")
    return "accountNumber"
  return undefined
}

/**
 * Puts a server refusal under the fields it is about. Returns true when every part of it found
 * a field; false means something is left to show at the top of the form.
 *
 * `knownFields` lists the form's top-level fields: a field error naming anything else (an
 * internal name the form doesn't show) is left for the top instead of being lost.
 */
export function applyApiFieldErrors<TFieldValues extends FieldValues>(
  error: ApiError,
  setError: UseFormSetError<TFieldValues>,
  keyToField: Partial<Record<string, FieldPath<TFieldValues>>> = {},
  knownFields?: readonly string[]
): boolean {
  const known = (path: string) =>
    !knownFields || knownFields.includes(path.split(".")[0])
  let applied = false
  let leftOver = false

  for (const fieldError of error.fieldErrors ?? []) {
    // The server names list items `roles[0].scopeId`; react-hook-form calls them `roles.0.scopeId`.
    const path = fieldError.field.replace(/\[(\d+)\]/g, ".$1")
    if (!known(path)) {
      leftOver = true
      continue
    }
    setError(path as FieldPath<TFieldValues>, {
      message: fieldError.message,
      type: "server",
    })
    applied = true
  }

  const field = error.messageKey
    ? (keyToField[error.messageKey] ?? defaultFieldForKey(error.messageKey))
    : undefined

  if (field && known(field)) {
    setError(field as FieldPath<TFieldValues>, {
      message: error.message,
      type: "server",
    })
    applied = true
  }

  return applied && !leftOver
}
