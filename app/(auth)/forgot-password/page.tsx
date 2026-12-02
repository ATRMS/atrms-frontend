"use client"

import Link from "next/link"
import { CircleCheckIcon } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { ApiErrorAlert } from "@/components/shared/api-error-alert"
import { requestPasswordReset } from "@/features/authentication/actions/session.actions"
import { forgotPasswordProblem } from "@/features/authentication/lib/auth-errors"
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from "@/features/authentication/schemas"
import { AuthHeading } from "@/features/authentication/ui/auth-shell"

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [sentTo, setSentTo] = useState("")
  const [problem, setProblem] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  })

  function onSubmit(values: ForgotPasswordValues) {
    setProblem(null)
    startTransition(async () => {
      const result = await requestPasswordReset(values.email)
      const message = result.ok ? null : forgotPasswordProblem(result.error)
      if (message) setProblem(message)
      else {
        setSentTo(values.email.trim())
        setSent(true)
      }
    })
  }

  return (
    <>
      <AuthHeading
        title="Reset your password"
        description="We'll email you a link to choose a new one."
      />
      {sent ? (
        <Alert variant="success">
          <CircleCheckIcon aria-hidden />
          <AlertTitle>Check your inbox</AlertTitle>
          <AlertDescription>
            If {sentTo} is registered, a reset link is on its way. It works once
            and for 30 minutes.
          </AlertDescription>
        </Alert>
      ) : (
        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <FormField
              control={form.control}
              name="email"
              label="Email address"
              required
              render={({ field, fieldState }) => (
                <Input
                  {...field}
                  id={field.name}
                  type="email"
                  autoComplete="email"
                  disabled={isPending}
                  aria-invalid={fieldState.invalid}
                />
              )}
            />
            {problem ? (
              <ApiErrorAlert
                error={{ message: problem, traceId: "" }}
                title="Reset link not sent"
              />
            ) : null}
            <Button type="submit" size="lg" disabled={isPending}>
              {isPending ? <Spinner data-icon="inline-start" /> : null}
              {isPending ? "Sending…" : "Send reset link"}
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
