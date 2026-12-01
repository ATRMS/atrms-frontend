import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form"

import type { ApiError } from "@/types/api"

export function applyApiFieldErrors<TFieldValues extends FieldValues>(
  error: ApiError,
  setError: UseFormSetError<TFieldValues>,
  keyToField: Partial<Record<string, FieldPath<TFieldValues>>> = {}
): boolean {
  let applied = false

  for (const fieldError of error.fieldErrors ?? []) {
    // The server names list items `roles[0].scopeId`; react-hook-form calls them `roles.0.scopeId`.
    const path = fieldError.field.replace(/\[(\d+)\]/g, ".$1")
    setError(path as FieldPath<TFieldValues>, {
      message: fieldError.message,
      type: "server",
    })
    applied = true
  }

  const field = error.messageKey ? keyToField[error.messageKey] : undefined

  if (field) {
    setError(field, { message: error.message, type: "server" })
    applied = true
  }

  return applied
}
