"use client"

import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"

import { ApiErrorAlert } from "@/components/shared/api-error-alert"
import { FormField } from "@/components/shared/form-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { PasswordInput } from "@/components/shared/password-input"
import { AuthHeading } from "@/features/authentication/ui/auth-shell"
import { Spinner } from "@/components/ui/spinner"
import { changePassword } from "@/features/authentication/actions/session.actions"
import {
  changePasswordSchema,
  type ChangePasswordValues,
} from "@/features/authentication/schemas"
import { CHANGE_PASSWORD_FIELD_KEYS } from "@/features/authentication/lib/auth-errors"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { applyApiFieldErrors } from "@/lib/form-errors"
import type { ApiError } from "@/types/api"

export function ChangePasswordPage() {
  const router = useRouter()
  const setSession = useAuthStore((state) => state.setSession)
  // Required after a temporary password; otherwise the person chose to come here and may go back.
  const required = useAuthStore((state) => state.mustChangePassword) !== false
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<ApiError | null>(null)
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  })

  function onSubmit(values: ChangePasswordValues) {
    setError(null)
    startTransition(async () => {
      const result = await changePassword(
        values.currentPassword,
        values.newPassword
      )
      if (!result.ok) {
        const onField = applyApiFieldErrors(
          result.error,
          form.setError,
          CHANGE_PASSWORD_FIELD_KEYS
        )
        if (!onField) setError(result.error)
        return
      }
      setSession(result.data)
      router.replace("/dashboard")
    })
  }

  return (
    <>
      <AuthHeading
        title="Choose your own password"
        description={
          required
            ? "You signed in with a temporary password. Choose one only you know before you continue."
            : "Choose a new password only you know."
        }
      />
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup>
          <FormField
            control={form.control}
            name="currentPassword"
            label="Current password"
            required
            render={({ field, fieldState }) => (
              <PasswordInput
                {...field}
                id={field.name}
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={form.control}
            name="newPassword"
            label="New password"
            required
            render={({ field, fieldState }) => (
              <PasswordInput
                {...field}
                id={field.name}
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            label="Confirm new password"
            required
            render={({ field, fieldState }) => (
              <PasswordInput
                {...field}
                id={field.name}
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          {error ? (
            <ApiErrorAlert error={error} title="Password not changed" />
          ) : null}
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {isPending ? "Saving…" : "Save and continue"}
          </Button>
        </FieldGroup>
      </form>
      {required ? null : (
        <Button asChild variant="link" className="self-start px-0">
          <Link href="/dashboard">Back to the app</Link>
        </Button>
      )}
    </>
  )
}
