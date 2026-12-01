"use client"

import { format, isValid, parseISO } from "date-fns"
import { useState } from "react"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import {
  statusActionError,
  statusActionsFor,
  type StatusActionError,
  type StatusActionOption,
} from "@/features/taxpayers/lib/status-actions"
import type { TaxpayerStatus } from "@/features/taxpayers/types"
import { useStatusActionMutation } from "@/features/taxpayers/usecases/taxpayer-actions.usecase"
import { IsoDatePicker } from "@/components/shared/iso-date-picker"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { normaliseError } from "@/lib/api/client"
import { notify } from "@/lib/notify"

function dayText(raw: string): string {
  const d = parseISO(raw)
  return isValid(d) ? format(d, "MMM d, yyyy") : "the date below"
}

/** Mark dormant, reactivate and deregister, each with a reason and an effective date. */
export function StatusActions({
  taxpayerId,
  name,
  status,
}: {
  taxpayerId: string
  name: string
  status: TaxpayerStatus | null
}) {
  const canChange = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.taxpayerChangeStatus)
  )
  const [chosen, setChosen] = useState<StatusActionOption | null>(null)
  const [reason, setReason] = useState("")
  const [effectiveDate, setEffectiveDate] = useState("")
  const [error, setError] = useState<StatusActionError | null>(null)
  const mutation = useStatusActionMutation(taxpayerId)

  const available = statusActionsFor(status)
  if (!canChange || available.length === 0) return null

  function open(a: StatusActionOption) {
    setChosen(a)
    setReason("")
    setEffectiveDate(format(new Date(), "yyyy-MM-dd"))
    setError(null)
  }

  const reasonMissing = reason.trim().length === 0
  function submit() {
    if (!chosen || reasonMissing || !effectiveDate) return
    mutation.mutate(
      { action: chosen.action, reason: reason.trim(), effectiveDate },
      {
        onSuccess: () => {
          notify.success(`${chosen.label}: done.`)
          setChosen(null)
        },
        onError: (e) => {
          const shown = statusActionError(normaliseError(e))
          if (shown.at === "stale") {
            // The mutation refetches the taxpayer when it settles.
            notify.error(shown.message)
            setChosen(null)
            return
          }
          setError(shown)
        },
      }
    )
  }

  return (
    <>
      {available.map((a) => (
        <Button
          key={a.action}
          type="button"
          variant={a.destructive ? "destructive" : "outline"}
          onClick={() => open(a)}
        >
          {a.label}…
        </Button>
      ))}
      <Dialog
        open={chosen !== null}
        onOpenChange={(next) => !next && setChosen(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{chosen?.label}</DialogTitle>
            <DialogDescription>
              {chosen?.action === "deregister"
                ? `Deregister ${name}? They stop being an active taxpayer from ${dayText(effectiveDate)}.`
                : "The reason and the date are kept in the taxpayer's status history."}
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field data-invalid={reasonMissing}>
              <FieldLabel htmlFor="status-reason">Reason</FieldLabel>
              <Textarea
                id="status-reason"
                value={reason}
                maxLength={500}
                rows={3}
                onChange={(e) => setReason(e.target.value)}
                aria-invalid={reasonMissing}
              />
              {reasonMissing ? (
                <FieldError>A reason is required.</FieldError>
              ) : error?.at === "reason" ? (
                <FieldError>{error.message}</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="status-effective-date">
                Effective date
              </FieldLabel>
              <IsoDatePicker
                id="status-effective-date"
                value={effectiveDate}
                onChange={setEffectiveDate}
                invalid={!effectiveDate || error?.at === "effectiveDate"}
                placeholder="Pick a date"
                disableFuture
              />
              {error?.at === "effectiveDate" ? (
                <FieldError>{error.message}</FieldError>
              ) : null}
            </Field>
            {error?.at === "dialog" ? (
              <FieldError>{error.message}</FieldError>
            ) : null}
          </FieldGroup>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setChosen(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={chosen?.destructive ? "destructive" : "default"}
              disabled={reasonMissing || !effectiveDate || mutation.isPending}
              onClick={submit}
            >
              {chosen?.label}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
