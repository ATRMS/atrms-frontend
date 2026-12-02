"use client"

import Link from "next/link"
import { CircleAlertIcon } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"

import { ApiErrorAlert } from "@/components/shared/api-error-alert"
import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { AuthHeading } from "@/features/authentication/ui/auth-shell"
import { PasswordInput } from "@/components/shared/password-input"
import { Spinner } from "@/components/ui/spinner"
import { resetPassword } from "@/features/authentication/actions/session.actions"
import {
  isDeadResetLink,
  RESET_PASSWORD_FIELD_KEYS,
} from "@/features/authentication/lib/auth-errors"
import {
  resetPasswordSchema,
  type ResetPasswordValues,
} from "@/features/authentication/schemas"
import { applyApiFieldErrors } from "@/lib/form-errors"
import type { ApiError } from "@/types/api"

function DeadLink({ reason }: { reason: string }) {
  return (
    <div className="flex flex-col gap-4">
      <Alert variant="destructive">
        <CircleAlertIcon aria-hidden />
        <AlertTitle>This reset link can&apos;t be used</AlertTitle>
        <AlertDescription>{reason}</AlertDescription>
      </Alert>
      <Button asChild size="lg">
        <Link href="/forgot-password">Request another link</Link>
      </Button>
    </div>
  )
}

export function ResetPasswordPage({
  userId,
  token,
}: {
  userId?: string
  token?: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<ApiError | null>(null)
  const [dead, setDead] = useState(false)
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  })
  const incomplete = !userId || !token

  function onSubmit(values: ResetPasswordValues) {
    if (!userId || !token) return
    setError(null)
    startTransition(async () => {
      const result = await resetPassword({
        userId,
        token,
        newPassword: values.newPassword,
      })
      if (result.ok) {
        router.replace("/login?passwordChanged=1")
        return
      }
      if (isDeadResetLink(result.error)) {
        setDead(true)
        return
      }
      const onField = applyApiFieldErrors(
        result.error,
        form.setError,
        RESET_PASSWORD_FIELD_KEYS
      )
      if (!onField) setError(result.error)
    })
  }

  return (
    <>
      <AuthHeading
        title="Choose a new password"
        description="Your reset link works once and for 30 minutes."
      />
      {incomplete ? (
        <DeadLink reason="The link is incomplete. Open it straight from the email, or request a new one." />
      ) : dead ? (
        <DeadLink reason="It has expired or was already used." />
      ) : (
        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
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
              label="Confirm password"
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
              Change password
            </Button>
          </FieldGroup>
        </form>
      )}
      <Button asChild variant="link" className="self-start px-0">
        <Link href="/login">Back to sign in</Link>
      </Button>
    </>
  )
}
