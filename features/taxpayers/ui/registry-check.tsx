"use client"

import { useMutation } from "@tanstack/react-query"
import { CheckIcon } from "lucide-react"
import { useState } from "react"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { verifyIdentity } from "@/features/taxpayers/api/taxpayers-api"
import { describeVerification } from "@/features/taxpayers/lib/taxpayer-errors"
import type {
  VerifyIdentityPayload,
  VerifyIdentityResult,
} from "@/features/taxpayers/types"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InputGroupButton } from "@/components/ui/input-group"
import { normaliseError } from "@/lib/api/client"

/**
 * The Check beside a NIN or CAC number (TASK-F809). `request` is null until the number and the
 * names it is checked with are filled in. A result shows only while the form still holds what was
 * checked: change the number or a name and it goes.
 */
export function useRegistryCheck(request: VerifyIdentityPayload | null) {
  const allowed = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.taxpayerCreate)
  )
  const [checked, setChecked] = useState<{
    key: string
    result: VerifyIdentityResult | null
    error: string | null
  } | null>(null)
  const mutation = useMutation({ mutationFn: verifyIdentity })
  const key = request ? JSON.stringify(request) : null

  function check() {
    if (!request || !key) return
    mutation.mutate(request, {
      onSuccess: (result) => setChecked({ key, result, error: null }),
      onError: (e) =>
        setChecked({ key, result: null, error: normaliseError(e).message }),
    })
  }

  const current = checked && checked.key === key ? checked : null
  return {
    /** Officers who can capture registrations can check numbers. */
    allowed,
    ready: request !== null,
    pending: mutation.isPending,
    check,
    result: current?.result ?? null,
    error: current?.error ?? null,
  }
}

type RegistryCheckState = ReturnType<typeof useRegistryCheck>

/** The Check button, for the end of the number's input. */
export function RegistryCheckButton({
  state,
  label,
}: {
  state: RegistryCheckState
  label: string
}) {
  if (!state.allowed) return null
  return (
    <InputGroupButton
      variant="outline"
      size="sm"
      disabled={!state.ready || state.pending}
      onClick={state.check}
      aria-label={label}
      title={state.ready ? undefined : "Fill in the number and the name first."}
    >
      {state.pending ? "Checking…" : "Check"}
    </InputGroupButton>
  )
}

/** What the registry said, under the number. */
export function RegistryCheckResult({ state }: { state: RegistryCheckState }) {
  const { result, error } = state
  if (error) {
    return (
      <p role="status" className="text-sm text-destructive">
        {error}
      </p>
    )
  }
  if (!result) return null
  return (
    <div role="status" className="flex flex-col gap-1">
      {result.result === "VERIFIED" ? (
        <Badge variant="success" className="w-fit">
          <CheckIcon data-icon="inline-start" aria-hidden="true" />
          Verified
        </Badge>
      ) : (
        <p
          className={
            result.result === "UNAVAILABLE"
              ? "text-sm"
              : "text-sm text-destructive"
          }
        >
          {describeVerification(result)}
        </p>
      )}
      {result.provider === "stub" ? (
        <p className="text-xs text-muted-foreground">
          Simulated check (QoreID not connected)
        </p>
      ) : null}
    </div>
  )
}

/**
 * A save refused because the NIN or CAC registry didn't answer: Try again sends the form again.
 * It sits inside the form, so its button submits it.
 */
export function RegistryUnavailableAlert({ pending }: { pending: boolean }) {
  return (
    <Alert>
      <AlertTitle>The registry isn&apos;t answering</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-2">
        Nothing was saved. Try again shortly.
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          {pending ? "Trying…" : "Try again"}
        </Button>
      </AlertDescription>
    </Alert>
  )
}
