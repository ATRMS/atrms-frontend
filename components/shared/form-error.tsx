"use client"

import { useCallback, useState } from "react"
import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form"

import { ApiErrorAlert } from "@/components/shared/api-error-alert"
import { normaliseError } from "@/lib/api/client"
import { describeError } from "@/lib/api/describe-error"
import { applyApiFieldErrors } from "@/lib/form-errors"
import type { ApiError } from "@/types/api"

/**
 * The one rule for a form's server refusal: a refusal about a field goes under that field,
 * anything else at the top of the form (FormErrorAlert). Toasts are for success only.
 */
export function useFormServerError<TFieldValues extends FieldValues>(
  form: Pick<UseFormReturn<TFieldValues>, "setError" | "getValues">,
  keyToField: Partial<Record<string, FieldPath<TFieldValues>>> = {}
) {
  const [error, setError] = useState<ApiError | null>(null)
  const { setError: setFieldError, getValues } = form

  const onError = useCallback(
    (caught: unknown) => {
      const apiError = normaliseError(caught)
      const known = Object.keys(getValues() ?? {})
      const placed = applyApiFieldErrors(
        apiError,
        setFieldError,
        keyToField,
        known
      )
      setError(placed ? null : apiError)
    },
    // keyToField is a literal at each call site; its contents don't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setFieldError, getValues]
  )
  const clear = useCallback(() => setError(null), [])

  return { error, onError, clear }
}

/** The top-of-form message for a refusal that isn't about one field. */
export function FormErrorAlert({
  error,
  title = "Not saved",
  className,
}: {
  error: ApiError | null
  title?: string
  className?: string
}) {
  if (!error) return null
  const view = describeError(error)
  return (
    <ApiErrorAlert
      error={{
        message: view.kind === "refused" ? error.message : view.message,
        traceId: error.traceId,
      }}
      title={view.kind === "refused" ? title : view.title}
      className={className}
    />
  )
}
