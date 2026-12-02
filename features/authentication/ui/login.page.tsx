"use client"

import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlertIcon, CircleCheckIcon, LockIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"

import { login } from "@/features/authentication/actions/session.actions"
import {
  loginFormSchema,
  type LoginFormValues,
} from "@/features/authentication/schemas"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { applyApiFieldErrors } from "@/lib/form-errors"
import { FormField } from "@/components/shared/form-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { signInRefusal } from "@/features/authentication/lib/auth-errors"
import { AuthHeading } from "@/features/authentication/ui/auth-shell"
import { PasswordInput } from "@/components/shared/password-input"
import { Spinner } from "@/components/ui/spinner"

export type LoginPageProps = {
  next?: string
  /** Arrived from a successful password reset. */
  passwordChanged?: boolean
}

export function LoginPage({ next, passwordChanged }: LoginPageProps) {
  const router = useRouter()
  const setSession = useAuthStore((state) => state.setSession)
  const [isPending, startTransition] = useTransition()
  const [refusal, setRefusal] = useState<ReturnType<
    typeof signInRefusal
  > | null>(null)
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  function onSubmit(values: LoginFormValues) {
    setRefusal(null)

    startTransition(async () => {
      const result = await login(values.email, values.password)
      if (!result.ok) {
        if (!applyApiFieldErrors(result.error, form.setError)) {
          setRefusal(signInRefusal(result.error))
        }
        return
      }
      setSession(result.data)
      router.replace(
        result.data.mustChangePassword
          ? "/change-password"
          : next?.startsWith("/") && !next.startsWith("//")
            ? next
            : "/dashboard"
      )
    })
  }

  return (
    <>
      <AuthHeading
        title="Sign in"
        description="Use the email address your administrator registered."
      />
      {passwordChanged && !refusal ? (
        <Alert variant="success">
          <CircleCheckIcon aria-hidden />
          <AlertTitle>Password changed</AlertTitle>
          <AlertDescription>Sign in with your new password.</AlertDescription>
        </Alert>
      ) : null}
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
          <FormField
            control={form.control}
            name="password"
            label="Password"
            required
            render={({ field, fieldState }) => (
              <PasswordInput
                {...field}
                id={field.name}
                autoComplete="current-password"
                disabled={isPending}
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          {refusal ? (
            <Alert
              variant={refusal.tone === "warn" ? "warning" : "destructive"}
              aria-live="assertive"
            >
              {refusal.tone === "warn" ? (
                <LockIcon aria-hidden />
              ) : (
                <CircleAlertIcon aria-hidden />
              )}
              <AlertTitle>{refusal.title}</AlertTitle>
              <AlertDescription>{refusal.body}</AlertDescription>
            </Alert>
          ) : null}
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {isPending ? "Signing in…" : "Sign in"}
          </Button>
        </FieldGroup>
      </form>
      <Button asChild variant="link" className="self-start px-0">
        <Link href="/forgot-password">Forgot password?</Link>
      </Button>
    </>
  )
}
