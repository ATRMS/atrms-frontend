"use client"

import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"

import { ApiErrorAlert } from "@/components/shared/api-error-alert"
import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
import { PreLoginLanguageSelect } from "@/features/authentication/ui/pre-login-language-select"
import { applyApiFieldErrors } from "@/lib/form-errors"
import type { ApiError } from "@/types/api"

function DeadLink({ reason }: { reason: string }) {
  return (
    <div className="flex flex-col gap-4">
      <Alert variant="destructive">
        <AlertTitle>This reset link can&apos;t be used</AlertTitle>
        <AlertDescription>{reason}</AlertDescription>
      </Alert>
      <Button asChild>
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
    <main className="flex min-h-svh items-center justify-center p-6">
      <section className="w-full max-w-sm rounded-lg border bg-card p-6 text-card-foreground">
        <div className="mb-6 flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Choose a new password
          </h1>
          <p className="text-sm text-muted-foreground">
            Your reset link can be used once and expires after 30 minutes.
          </p>
        </div>
        <div className="mb-4">
          <PreLoginLanguageSelect />
        </div>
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
                  <Input
                    {...field}
                    id={field.name}
                    type="password"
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
                  <Input
                    {...field}
                    id={field.name}
                    type="password"
                    autoComplete="new-password"
                    aria-invalid={fieldState.invalid}
                  />
                )}
              />
              {error ? (
                <ApiErrorAlert error={error} title="Password not changed" />
              ) : null}
              <Button type="submit" disabled={isPending}>
                {isPending ? <Spinner data-icon="inline-start" /> : null}
                Change password
              </Button>
            </FieldGroup>
          </form>
        )}
        <Button asChild variant="link" className="mt-4 px-0">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </section>
    </main>
  )
}
